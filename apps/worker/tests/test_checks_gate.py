"""Bramka "sprawdzone" nowych branż (logo/zdjęcie i oceny Google) oraz kontakty i oceny liczone osobno dla branży.

Bez sieci: fetcher i klient Map są atrapami, płatnych zapytań nie ma.
"""

import pytest
from test_multi_vertical import enable_publish, make_ready_listing, mark_checked, ra_ctx, re_ctx  # noqa: F401 (fixtury)

from katalog_worker.pipeline import (
    publish_requires_checks,
    stage_contacts,
    stage_google_reviews,
    stage_publish_ready,
)


class _Page:
    def __init__(self, url, ok=True):
        self.ok, self.final_url = ok, url
        self.text = (
            f'<html><head><title>x</title><meta property="og:image" content="{url}logo.png"></head>'
            '<body><a href="tel:+48715554433">tel</a>Kontakt</body></html>'
        )


class _Fetcher:
    """Zapisuje pobrane adresy. Adresy zawierające tekst z failing zwracają błąd."""

    def __init__(self, failing=()):
        self.urls: list[str] = []
        self.failing = set(failing)

    def fetch(self, url):
        self.urls.append(url)
        return _Page(url, ok=not any(h in url for h in self.failing))


class _Client:
    available = True
    disabled = None
    total = 0


class _Config:
    use_maps = True
    reviews_per_place = 5


def _set_status(ctx, listing_id, status):
    ctx.repo.conn.execute("update listings set status = %s where id = %s", (status, listing_id))
    ctx.repo.conn.commit()


def _checked_at(ctx, listing_id):
    return ctx.repo.conn.execute(
        "select b.image_checked_at from brands b join listings l on l.brand_id = b.id where l.id = %s", (listing_id,)
    ).fetchone()["image_checked_at"]


def _status(ctx, listing_id):
    return ctx.repo.conn.execute("select status from listings where id = %s", (listing_id,)).fetchone()["status"]


def _fake_maps(monkeypatch, status="not_found"):
    from katalog_worker.google_maps import PlaceResult

    asked: list[str] = []

    def fake(client, name, city, website, name_ok, per_place, label):
        asked.append(name)
        return PlaceResult(status=status)

    monkeypatch.setattr("katalog_worker.google_maps.fetch_place", fake)
    return asked


# ------------------------------------------------------------------ bramka publikacji


def test_gate_blocks_unchecked_brand_in_new_vertical(ra_ctx):
    enable_publish(ra_ctx.repo.conn, "auto_publish_rachunkowe")
    listing = make_ready_listing(ra_ctx, "ra-niesprawdzone.pl", "526025110")
    # sam opis i fakty bez bramki wystarczają, z bramką firma czeka
    assert ra_ctx.repo.listings_ready_to_publish(6, 50, ra_ctx.vertical_id, require_checks=False)
    assert ra_ctx.repo.listings_ready_to_publish(6, 50, ra_ctx.vertical_id, require_checks=True) == []
    assert stage_publish_ready(ra_ctx) == {}
    assert _status(ra_ctx, listing) == "verified"


@pytest.mark.parametrize("image,google", [(True, None), (False, "ok"), (False, "not_found"), (True, "error")])
def test_gate_needs_both_checks_and_a_finished_google_attempt(ra_ctx, image, google):
    enable_publish(ra_ctx.repo.conn, "auto_publish_rachunkowe")
    listing = make_ready_listing(ra_ctx, "ra-polowa.pl", "526025111")
    mark_checked(ra_ctx, listing, google=google, image=image)
    assert stage_publish_ready(ra_ctx) == {}  # brak jednego sprawdzenia albo błąd zapytania do Map: ponowna próba
    assert _status(ra_ctx, listing) == "verified"


@pytest.mark.parametrize("google", ["ok", "not_found"])
def test_gate_allows_checked_brand_without_logo_or_google_profile(ra_ctx, google):
    enable_publish(ra_ctx.repo.conn, "auto_publish_rachunkowe")
    listing = make_ready_listing(ra_ctx, "ra-bez-logo.pl", "526025112")
    brand = mark_checked(ra_ctx, listing, google=google)
    row = ra_ctx.repo.conn.execute("select logo_url, image_url, cover_url from brands where id = %s", (brand,)).fetchone()
    assert row == {"logo_url": None, "image_url": None, "cover_url": None}
    assert stage_publish_ready(ra_ctx) == {"published": 1}
    assert _status(ra_ctx, listing) == "published"


def test_gate_holds_listing_with_bad_name(ra_ctx):
    """Wpis firmy z nazwą z szablonu strony nie trafia na portal, nawet gdy reszta bramki jest spełniona."""
    enable_publish(ra_ctx.repo.conn, "auto_publish_rachunkowe")
    bad = make_ready_listing(ra_ctx, "ra-szablon.pl", "526025113")
    mark_checked(ra_ctx, bad)
    ra_ctx.repo.conn.execute(
        "update brands set name = 'small business' where id = (select brand_id from listings where id = %s)", (bad,))
    good = make_ready_listing(ra_ctx, "ra-dobra.pl", "526025114")
    mark_checked(ra_ctx, good)
    assert stage_publish_ready(ra_ctx) == {"bad_name": 1, "published": 1}
    assert _status(ra_ctx, bad) == "verified" and _status(ra_ctx, good) == "published"


def test_gate_real_estate_unchanged_and_configurable(re_ctx, ra_ctx):
    enable_publish(re_ctx.repo.conn, "auto_publish", "auto_publish_rachunkowe")
    assert publish_requires_checks(ra_ctx) is True and publish_requires_checks(re_ctx) is False
    re_listing = make_ready_listing(re_ctx, "re-bez-sprawdzen.pl", "526025113")
    assert stage_publish_ready(re_ctx) == {"published": 1}  # nieruchomości: bez sprawdzenia logo i ocen, jak dotąd
    assert _status(re_ctx, re_listing) == "published"
    # Przełącznik per branża w ustawieniach: nowa branża może publikować bez sprawdzenia, nieruchomości mogą je włączyć.
    conn = ra_ctx.repo.conn
    conn.execute("insert into settings (key, value) values ('publish_require_checks_rachunkowe', 'false')")
    conn.execute("insert into settings (key, value) values ('publish_require_checks_nieruchomosci', 'true')")
    conn.commit()
    assert publish_requires_checks(ra_ctx) is False and publish_requires_checks(re_ctx) is True
    make_ready_listing(ra_ctx, "ra-wylaczona-bramka.pl", "526025114")
    assert stage_publish_ready(ra_ctx) == {"published": 1}


# ------------------------------------------------------------------ kontakty per branża


def test_contacts_touch_only_the_selected_vertical(re_ctx, ra_ctx):
    re_listing = make_ready_listing(re_ctx, "re-kontakty.pl", "526025115")
    ra_listing = make_ready_listing(ra_ctx, "ra-kontakty.pl", "526025116")
    fetcher = _Fetcher()
    out = stage_contacts(ra_ctx, fetcher)
    assert out["domains"] == 1 and fetcher.urls and all("ra-kontakty.pl" in u for u in fetcher.urls)
    assert _checked_at(ra_ctx, ra_listing) is not None and _checked_at(ra_ctx, re_listing) is None
    # --only-new: marka już sprawdzona nie kosztuje drugiego pobrania
    again = _Fetcher()
    assert stage_contacts(ra_ctx, again, only_new=True) == {}
    assert again.urls == []


def test_contacts_ready_only_and_published_only(ra_ctx):
    published = make_ready_listing(ra_ctx, "ra-opublikowana.pl", "526025117")
    _set_status(ra_ctx, published, "published")
    make_ready_listing(ra_ctx, "ra-gotowa.pl", "526025118")
    make_ready_listing(ra_ctx, "ra-bez-opisu2.pl", "526025119", status="draft")

    def hosts(**kw):
        return sorted(r["host"] for r in ra_ctx.repo.domains_for_contacts(50, vertical_id=ra_ctx.vertical_id, **kw))

    assert hosts() == ["ra-bez-opisu2.pl", "ra-gotowa.pl", "ra-opublikowana.pl"]
    assert hosts(ready_only=True) == ["ra-gotowa.pl", "ra-opublikowana.pl"]
    assert hosts(published_only=True) == ["ra-opublikowana.pl"]


def test_contacts_failed_home_counts_as_checked_in_new_vertical_only(re_ctx, ra_ctx):
    re_listing = make_ready_listing(re_ctx, "re-padla.pl", "526025120")
    ra_listing = make_ready_listing(ra_ctx, "ra-padla.pl", "526025121")
    assert stage_contacts(ra_ctx, _Fetcher(failing=["padla"]))["home_failed"] == 1
    assert stage_contacts(re_ctx, _Fetcher(failing=["padla"]))["home_failed"] == 1
    assert _checked_at(ra_ctx, ra_listing) is not None  # nie blokuje bramki i nie wraca w --only-new
    assert _checked_at(re_ctx, re_listing) is None  # nieruchomości: dotychczasowe zachowanie


# ------------------------------------------------------------------ oceny Google per branża


def test_google_reviews_touch_only_the_selected_vertical_and_skip_checked(re_ctx, ra_ctx, monkeypatch):
    asked = _fake_maps(monkeypatch)
    re_listing = make_ready_listing(re_ctx, "re-mapy.pl", "526025122")
    _set_status(re_ctx, re_listing, "published")
    ra_published = make_ready_listing(ra_ctx, "ra-mapy-pub.pl", "526025123")
    _set_status(ra_ctx, ra_published, "published")
    make_ready_listing(ra_ctx, "ra-mapy-gotowa.pl", "526025124")
    make_ready_listing(ra_ctx, "ra-mapy-bez-opisu.pl", "526025125", status="draft")
    out = stage_google_reviews(ra_ctx, _Client(), _Config())
    assert sorted(asked) == ["Firma ra-mapy-gotowa.pl", "Firma ra-mapy-pub.pl"]  # też gotowe do publikacji, bez opisu nie
    assert out["not_found"] == 2 and out["firms"] == 2
    assert ra_ctx.repo.conn.execute("select count(*) as n from google_places").fetchone()["n"] == 2  # nieruchomości nietknięte
    asked.clear()
    assert stage_google_reviews(ra_ctx, _Client(), _Config())["firms"] == 0  # sprawdzone (także not_found): pomijane
    assert asked == []
    # nieruchomości: jak dotąd tylko opublikowane
    make_ready_listing(re_ctx, "re-mapy-gotowa.pl", "526025126")
    stage_google_reviews(re_ctx, _Client(), _Config())
    assert asked == ["Firma re-mapy.pl"]


def test_google_reviews_one_query_per_brand_and_error_retry(ra_ctx, monkeypatch):
    listing = make_ready_listing(ra_ctx, "ra-bledy.pl", "526025127")
    conn = ra_ctx.repo.conn
    other = conn.execute("insert into cities (name, slug) values ('Poznań', 'poznan') returning id").fetchone()["id"]
    brand = conn.execute("select brand_id from listings where id = %s", (listing,)).fetchone()["brand_id"]
    conn.execute("insert into listings (brand_id, vertical_id, city_id, status) values (%s, %s, %s, 'verified')",
                 (brand, ra_ctx.vertical_id, other))
    conn.commit()
    asked = _fake_maps(monkeypatch, status="ok")
    stage_google_reviews(ra_ctx, _Client(), _Config())
    assert asked == ["Firma ra-bledy.pl"]  # firma z dwoma wpisami: jedno zapytanie
    # błąd zapytania: ponawiany po dobie, nie po 30 dniach
    conn.execute("update google_places set status = 'error', fetched_at = now() where brand_id = %s", (brand,))
    conn.commit()
    assert ra_ctx.repo.brands_for_google_reviews(10, 30, ra_ctx.vertical_id, for_publication=True) == []
    conn.execute("update google_places set fetched_at = now() - interval '2 days' where brand_id = %s", (brand,))
    conn.commit()
    assert len(ra_ctx.repo.brands_for_google_reviews(10, 30, ra_ctx.vertical_id, for_publication=True)) == 1

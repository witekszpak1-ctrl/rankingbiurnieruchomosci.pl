"""Cennik i cechy ze strony firmy (details.py)."""

from katalog_worker.details import Page, find_features, is_price_page, price_page_urls, price_rows, read_details
from katalog_worker.verticals import load_vertical, verticals_dir

BASE = "https://firma.pl/"


def test_price_page_candidates_skip_offers_blog_and_home():
    links = [
        ("/cennik/", "Cennik"),
        ("/uslugi/stawki", "Ile to kosztuje"),
        ("/blog/cennik-remontu-2026", "Cennik remontu"),
        ("/oferty/dom-na-sprzedaz", "0% prowizji, dom z ogrodem w świetnej lokalizacji blisko centrum"),
        ("/", "Cennik"),
        ("/kontakt?tytul=0%25+prowizji", "Zapytaj"),
        ("https://inna.pl/cennik", "Cennik"),
    ]
    assert price_page_urls(links, BASE) == ["https://firma.pl/cennik/", "https://firma.pl/uslugi/stawki"]


def test_price_rows_from_table_list_and_cards():
    html = """
    <table><tr><th>Usługa</th><th>Cena</th></tr>
      <tr><td>Wymiana oleju z filtrem</td><td>od 150 zł</td></tr>
      <tr><td>Dwie usługi</td><td>38 zł 48 zł</td></tr></table>
    <ul><li>Diagnostyka komputerowa – 100 zł</li><li>Mieszkanie w centrum 450 000 zł</li></ul>
    <h3>Pakiet Standard</h3><p>499 zł / miesiąc</p>
    <p><span>Zarezerwuj</span> 200 zł</p>
    <p>Zadzwoń 600 123 456, dojazd 50 zł</p>
    """
    rows = price_rows(html)
    assert {"label": "Wymiana oleju z filtrem", "price": "od 150 zł"} in rows
    assert {"label": "Diagnostyka komputerowa", "price": "100 zł"} in rows
    assert {"label": "Pakiet Standard", "price": "499 zł / miesiąc"} in rows
    labels = " ".join(r["label"] for r in rows)
    assert "Dwie" not in labels and "Mieszkanie" not in labels and "Zarezerwuj" not in labels
    assert "600 123 456" not in labels


def test_ambiguous_and_broken_rows_are_cleaned():
    html = """<ul><li>Każda godzina pracy 160 zł</li><li>Każda godzina pracy 200 zł</li>
              <li>Relokacja w całej Polsce (2 zł/km)</li><li>Dojazd 50 zł</li></ul>"""
    assert price_rows(html) == [
        {"label": "Relokacja w całej Polsce", "price": "2 zł/km"},
        {"label": "Dojazd", "price": "50 zł"},
    ]


def test_price_page_needs_real_prices():
    assert is_price_page("https://firma.pl/cennik", "A 10 zł B 20 zł C 30 zł")
    assert not is_price_page("https://firma.pl/cennik", "Wycena indywidualna, od 100 zł")
    assert not is_price_page("https://firma.pl/blog/cennik", "A 10 zł B 20 zł C 30 zł")
    assert is_price_page("https://firma.pl/cennik", "Nasza prowizja wynosi 2,5%", percent_counts=True)
    assert not is_price_page("https://firma.pl/cennik", "Nasza prowizja wynosi 2,5%")


def test_features_need_a_real_statement():
    patterns = load_vertical("warsztaty").traits
    yes = Page(BASE, "Oferujemy samochód zastępczy. Na wykonane naprawy udzielamy gwarancji.")
    keys = {f["key"] for f in find_features([yes], patterns)}
    assert {"auto_zastepcze", "gwarancja"} <= keys
    no = Page(BASE, "Nie oferujemy auta zastępczego. Czy mogę umówić się na wizytę online? Zadzwoń. 2 lata gwarancji producenta.")
    assert find_features([no], patterns) == []


def test_quote_hides_contacts():
    found = find_features([Page(BASE, "Pomoc drogowa 600 123 456 biuro@firma.pl")], {"laweta": ["pomoc drogow"]})
    assert "600 123 456" not in found[0]["quote"] and "biuro@firma.pl" not in found[0]["quote"]


def test_night_clinic_referral_is_not_a_feature():
    patterns = {"calodobowo": load_vertical("weterynarze").traits["calodobowo"]}
    referral = Page(BASE, "W nocy prosimy zgłosić się do najbliższej lecznicy. Przychodnia całodobowa przy ul. Innej.")
    own = Page(BASE, "Dyżurujemy: czynne całodobowo przez 7 dni w tygodniu.")
    assert find_features([referral], patterns) == []
    assert [f["key"] for f in find_features([own], patterns)] == ["calodobowo"]


def test_every_vertical_has_compilable_traits():
    slugs = sorted(p.parent.name for p in verticals_dir().glob("*/vertical.yaml"))
    for slug in slugs:
        traits = load_vertical(slug).traits
        assert traits, slug
        find_features([Page(BASE, "tekst")], traits)


def test_saturday_hours_with_any_dash():
    patterns = {"soboty": load_vertical("warsztaty").traits["soboty"]}
    for text in ("sobota: 8:00", "Sobota \u2013 9-14", "sob. sobota 8 \u2013 14"):
        assert find_features([Page(BASE, text)], patterns), text


def test_read_details_takes_the_price_page_only_when_it_has_prices():
    home = Page(BASE, "Witamy")
    empty = Page("https://firma.pl/cennik", "Wycena indywidualna", "<p>Wycena indywidualna</p>")
    full = Page("https://firma.pl/stawki", "A 10 zł B 20 zł C 30 zł", "<ul><li>Mycie okna 10 zł</li></ul>")
    got = read_details([home, empty, full], [empty.url, full.url], {})
    assert got.price_url == full.url
    assert got.price_rows == [{"label": "Mycie okna", "price": "10 zł"}]


def test_fetch_parallel_does_not_start_new_items_after_interruption():
    """Limit czasu przerywa etap: czekające pozycje nie mogą się już zaczynać (ich wyników nikt by nie zapisał)."""
    import threading
    import time

    from katalog_worker.pipeline import _fetch_parallel

    class Fake:
        def clone(self):
            return Fake()

    started, lock = [], threading.Lock()

    def work(_, item):
        with lock:
            started.append(item)
        time.sleep(0.05)
        return item

    results = _fetch_parallel(Fake(), range(40), work, max_workers=2)
    next(results)
    results.close()
    assert len(started) < 10


def test_details_stage_retries_only_a_few_unopened_sites_per_run():
    from types import SimpleNamespace

    from katalog_worker.pipeline import DETAILS_RETRIES, stage_details

    rows = [{"brand_id": i, "host": f"f{i}.pl", "canonical_url": None, "retry": i >= 3} for i in range(33)]
    marked = []
    repo = SimpleNamespace(
        domains_for_details=lambda *a, **k: list(rows),
        mark_details_unreachable=lambda brand, vertical: marked.append(brand),
        conn=SimpleNamespace(commit=lambda: None),
    )

    class Down:  # bez clone: praca po kolei
        def fetch(self, url):
            return SimpleNamespace(ok=False)

    counts = stage_details(SimpleNamespace(repo=repo, vertical_id="v"), Down())
    assert counts["home_failed"] == 3 + DETAILS_RETRIES == len(marked)
    assert marked[:3] == ["0", "1", "2"]  # nowe firmy zawsze, przed ponawianymi


def test_market_statistics_are_not_a_price_list():
    url = f"{BASE.rstrip('/')}/ceny-mieszkan-warszawa/"
    assert price_page_urls([(url, "Ceny mieszkań")], BASE) == []
    assert not is_price_page(url, "Mediana 15 810 zł, Mokotów 17 200 zł, Wola 16 900 zł, Ursus 13 100 zł")
    rows = price_rows("<table><tr><td>Mediana ceny za m² w Warszawie</td><td>15 810 zł</td></tr>"
                      "<tr><td>Analiza ceny mieszkania</td><td>500 zł</td></tr></table>")
    assert [r["label"] for r in rows] == ["Analiza ceny mieszkania"]
    assert price_page_urls([(f"{BASE.rstrip('/')}/ceny/", "Ceny")], BASE)


def test_insurance_of_tenants_or_of_the_profession_is_not_a_feature():
    patterns = {"oc": load_vertical("nieruchomosci").traits["ubezpieczenie_oc"]}
    for text in ("Pośrednik musi za to mieć obowiązkowe ubezpieczenie OC", "MENU UBEZPIECZENIE OC NAJEMCY KONTAKT"):
        assert find_features([Page(BASE, text)], patterns) == [], text
    assert find_features([Page(BASE, "Nasze biuro posiada ubezpieczenie OC pośrednika")], patterns)

"""Miasto firmy z Map Google, gdy strona go nie potwierdza."""

from katalog_worker.city import SOURCE_MAPS, known_cities
from katalog_worker.pipeline import MAPS_CITY_MARK, Context, maps_city, stage_maps_city
from katalog_worker.repo import Repo
from katalog_worker.verticals import load_vertical

KNOWN = known_cities(["Gniezno", "Zabrze", "Słupsk"])


def place(title, address, website=None, closed=False):
    out = {"title": title, "address": address, "place_id": "x", "permanently_closed": closed}
    if website:
        out["website"] = website
    return out


def test_same_website_wins_even_when_city_differs_from_search():
    data = {"local_results": [place("Levito", "ul. Wolności 1, 41-800 Zabrze", "http://www.levito.com.pl/")]}
    assert maps_city(data, "levito.com.pl", "Biuro Levito", "Gniezno", KNOWN) == "Zabrze"


def test_name_only_needs_two_words_same_city_and_no_other_website():
    data = {"place_results": place("Księgowi Wielkopolskie", "Rynek 2, 62-200 Gniezno")}
    assert maps_city(data, "ksiegowi.pl", "Księgowi Wielkopolskie", "Gniezno", KNOWN) == "Gniezno"
    assert maps_city(data, "ksiegowi.pl", "Księgowi Wielkopolskie", "Słupsk", KNOWN) is None
    assert maps_city(data, "ksiegowi.pl", "Wielkopolskie", "Gniezno", KNOWN) is None
    other = {"local_results": [place("Księgowi Wielkopolskie", "Rynek 2, 62-200 Gniezno", "https://inna.pl")]}
    assert maps_city(other, "ksiegowi.pl", "Księgowi Wielkopolskie", "Gniezno", KNOWN) is None


def test_closed_place_and_place_without_postcode_are_ignored():
    data = {"local_results": [place("Auto Serwis Nowak", "Gniezno", "https://nowak.pl"),
                              place("Auto Serwis Nowak", "ul. A 1, 62-200 Gniezno", "https://nowak.pl", closed=True)]}
    assert maps_city(data, "nowak.pl", "Auto Serwis Nowak", "Gniezno", KNOWN) is None


class FakeMaps:
    available = True

    def __init__(self):
        self.queries = []

    def maps_search(self, q):
        self.queries.append(q)
        return {"local_results": [place("Levito", "ul. Wolności 1, 41-800 Zabrze", "https://levito.com.pl")]}


class Config:
    use_maps = True


def test_stage_creates_listing_once_and_pays_once(db, tmp_path):
    ctx = Context(Repo(db), load_vertical("nieruchomosci"), tmp_path / "snapshots", tmp_path / "queue")
    vertical_id = ctx.repo.ensure_vertical(ctx.vertical)
    domain_id, _ = ctx.repo.upsert_domain("levito.com.pl", "https://levito.com.pl/", "Zabrze", vertical_id)
    brand_id = ctx.repo.insert_unregistered_brand("Biuro Levito")
    db.execute("update domains set brand_id = %s, classification = 'official', verification_status = 'needs_review' where id = %s",
               (brand_id, domain_id))
    db.commit()
    client = FakeMaps()

    assert stage_maps_city(ctx, client, Config()) == {"miasto_z_map": 1}
    row = db.execute("select status, city_source from listings where brand_id = %s", (brand_id,)).fetchone()
    assert (row["status"], row["city_source"]) == ("needs_review", SOURCE_MAPS)
    reasons = db.execute("select verification_reasons from domains where id = %s", (domain_id,)).fetchone()
    assert MAPS_CITY_MARK in reasons["verification_reasons"]
    assert stage_maps_city(ctx, client, Config()) == {}
    assert client.queries == ["Biuro Levito Zabrze"]

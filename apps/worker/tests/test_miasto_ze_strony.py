"""Kliniki: miasto ze strony przed siedzibą z rejestru (publication.city_from_site)."""

from katalog_worker.city import AddressHit, decide_city, known_cities
from katalog_worker.verticals import load_vertical

KNOWN = known_cities(["Lublin", "Kraków", "Warszawa", "Łomianki"])
OFFICE = [AddressHit("20-001", "Lublin", "ul. Krańcowa 1, 20-001 Lublin")]


def test_address_on_site_beats_registry_seat_only_with_switch():
    args = ("KRAŃCOWA", "Warszawa", "", OFFICE, KNOWN)
    assert decide_city(*args, site_first=True).city == "Lublin"
    assert decide_city(*args).city == "Krańcowa"


def test_mention_of_search_city_beats_registry_seat_only_with_switch():
    args = ("ŁOMIANKI", "Kraków", "Klinika w Krakowie, zabiegi laserowe", [], KNOWN)
    assert decide_city(*args, site_first=True).city == "Kraków"
    assert decide_city(*args).city == "Łomianki"


def test_registry_still_used_when_site_says_nothing():
    r = decide_city("LUBLIN", "Kraków", "Zabiegi laserowe", [], KNOWN, site_first=True)
    assert (r.city, r.source) == ("Lublin", "rejestr")


def test_only_clinics_have_the_switch():
    assert load_vertical("estetyka").publication.city_from_site is True
    for slug in ("nieruchomosci", "rachunkowe", "weterynarze"):
        assert load_vertical(slug).publication.city_from_site is False


def test_english_city_name_in_address_is_the_polish_city():
    hits = [AddressHit("00-001", "Warsaw", "ul. Prosta 1, 00-001 Warsaw")]
    assert decide_city(None, "Warszawa", "", hits, KNOWN).city == "Warszawa"
    assert decide_city(None, None, "", hits, KNOWN).city == "Warszawa"

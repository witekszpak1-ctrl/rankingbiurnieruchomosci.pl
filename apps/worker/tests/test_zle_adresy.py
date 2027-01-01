"""Źle zapisany link na cudzej stronie jest pomijany i nie przerywa przebiegu dla pozostałych firm."""
import pytest

from katalog_worker.extract import extract_page
from katalog_worker.fetch import PoliteFetcher
from katalog_worker.pipeline import contact_page_urls, pick_images
from katalog_worker.details import price_page_urls
from katalog_worker.urls import pick_legal_pages, pick_pages

PAGE = "https://klinika-alfa.pl/"
BAD = ["http://[adres strony]/kontakt", "https://klinika-alfa.pl]/kontakt", "//[x", "https://klinika-alfa.pl:abc/kontakt"]


@pytest.mark.parametrize("bad", BAD)
def test_bad_link_is_skipped_and_good_one_stays(bad):
    html = f'<header><a href="{bad}"><img class="logo" src="{bad}"></a></header><a href="{bad}">Kontakt</a><a href="/kontakt">Kontakt</a>'
    links = extract_page(html, PAGE).links
    assert links == [(PAGE + "kontakt", "Kontakt")]
    for pick, word in ((pick_pages, "kontakt"), (pick_legal_pages, "rodo"), (contact_page_urls, "kontakt"),
                       (price_page_urls, "cennik")):
        assert pick([(bad, word), (f"/{word}", word)], PAGE) == [PAGE + word]
    assert pick_images(html, PAGE) == {"logo": None, "cover": None}


@pytest.mark.parametrize("bad", BAD[:2] + BAD[3:])
def test_fetch_of_bad_address_is_a_failed_result(bad):
    result = PoliteFetcher("test", min_delay_seconds=0).fetch(bad)
    assert not result.ok and result.error == "invalid_url"

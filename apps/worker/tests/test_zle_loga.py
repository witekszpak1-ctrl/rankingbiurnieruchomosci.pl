"""Logo obejrzane i uznane za błędne nie wraca przy kolejnym odczycie strony, także w innym rozmiarze."""
from katalog_worker import zle_loga
from katalog_worker.pipeline import pick_images
from katalog_worker.urls import registrable_domain

PAGE = "https://klinika-alfa.pl/"


def test_rejected_logo_does_not_come_back(monkeypatch):
    html = '<header><a href="/"><img src="/u/logo-storczyk-300x60.png"></a></header><footer><img src="/u/logo.svg"></footer>'
    assert pick_images(html, PAGE)["logo"] == PAGE + "u/logo-storczyk-300x60.png"
    monkeypatch.setattr(zle_loga, "BAD_LOGOS", frozenset({zle_loga.logo_key(PAGE + "u/logo-storczyk.png?v=2")}))
    assert pick_images(html, PAGE)["logo"] == PAGE + "u/logo.svg"


def test_next_image_is_recognized_by_inner_file():
    small = "https://a.pl/_next/image?url=https%3A%2F%2Fwp.a.pl%2FLogo.svg&w=48&q=75"
    assert zle_loga.logo_key(small) == zle_loga.logo_key("https://wp.a.pl/Logo.svg")
    assert zle_loga.logo_key(small) != zle_loga.logo_key(small.replace("Logo", "Znak"))


def test_hosting_subdomain_is_a_separate_firm():
    assert registrable_domain("https://klinika.tilda.ws/") == "klinika.tilda.ws"
    assert registrable_domain("https://klinika.hostingasp.pl/o-nas") == "klinika.hostingasp.pl"

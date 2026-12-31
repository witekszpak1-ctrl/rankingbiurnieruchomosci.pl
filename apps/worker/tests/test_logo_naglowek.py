"""Logo z nagłówka strony firmy: SVG, obrazki ładowane później, stare adresy http, zdjęcia i znaki producentów."""
from katalog_worker.pipeline import pick_images

PAGE = "https://klinika-alfa.pl/"


def logo(body: str, head: str = "") -> str | None:
    return pick_images(f"<html><head>{head}</head><body>{body}</body></html>", PAGE)["logo"]


def header(src: str) -> str:
    return f'<header><a href="/"><img {src}></a></header>'


def test_header_logo_beats_site_icon_from_metadata():
    head = """<script type="application/ld+json">{"@type":"Organization","logo":"https://klinika-alfa.pl/fav-180x180.png"}</script>"""
    assert logo(header('src="/img/logo.svg"'), head) == PAGE + "img/logo.svg"


def test_lazy_logo_and_old_http_address():
    body = header('src="data:image/gif;base64,R0lGOD" data-src="http://www.klinika-alfa.pl/logo.png"')
    assert logo(body) == "https://www.klinika-alfa.pl/logo.png"


def test_header_image_without_logo_in_name_counts_but_icons_do_not():
    assert logo(header('src="/img/alfa-2.png"')) == PAGE + "img/alfa-2.png"
    assert logo(header('src="/img/flag-pl.svg"')) is None


def test_photo_and_producer_mark_are_not_a_logo():
    assert logo('<div><img class="logo" src="/uploads/zespol.jpg"></div>') is None
    assert logo('<div><img src="/uploads/logos/bioline.jpg"></div>') is None
    assert logo(header('src="/uploads/logo-alfa.jpg"')) == PAGE + "uploads/logo-alfa.jpg"


def test_plugin_graphics_and_courier_marks_are_not_a_logo():
    assert logo(header('src="/wp-content/plugins/dostepnosc/Original_Logo_Icon.svg"')) is None
    assert logo('<footer><img src="/img/logo_dpd2.svg"></footer>') is None

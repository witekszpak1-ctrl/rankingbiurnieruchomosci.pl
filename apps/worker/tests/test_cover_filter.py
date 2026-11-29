from katalog_worker.pipeline import is_foreign_cover, pick_images


def test_partner_and_social_graphics_are_not_covers():
    page = "https://ekosolargliwice.pl/"
    assert is_foreign_cover("https://ekosolargliwice.pl/uploads/foxess_fp-500x500.webp", page)
    assert is_foreign_cover("https://klima.pl/uploads/mdv.png", "https://klima.pl/")
    assert is_foreign_cover("https://ksiegowe.pl/rozliczonepl_fb.jpg", "https://ksiegowe.pl/")
    # własna nazwa producenta w domenie to zdjęcie tej firmy; "fb" w środku skrótu pliku to nie Facebook
    assert not is_foreign_cover("https://salondaikin.pl/uploads/daikin-salon.webp", "https://salondaikin.pl/")
    assert not is_foreign_cover("https://static.wixstatic.com/media/95f7fb_a806~mv2.jpeg", "https://artbud.pl/")


def test_cover_skips_partner_image_and_takes_next():
    html = """<html><head><meta property="og:image" content="https://ekosolar.pl/foxess_fp.webp"></head><body>
    <img src="https://ekosolar.pl/realizacja-dach.jpg" width="900"></body></html>"""
    assert pick_images(html, "https://ekosolar.pl/")["cover"] == "https://ekosolar.pl/realizacja-dach.jpg"

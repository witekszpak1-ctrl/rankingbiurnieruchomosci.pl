#!/usr/bin/env python3
"""Buduje ręcznie dopracowaną stronę Alfy (public/demo/alfa/index.html) z szablonu.

Użycie: python3 build.py obrazy.json  (JSON z adresami zdjęć GPT: rynek, salon, dom, lokal, dzialka, kuchnia)
"""
import json, sys, pathlib, html

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT.parents[1] / "public/demo/alfa.html"
img = json.loads(pathlib.Path(sys.argv[1]).read_text()) if len(sys.argv) > 1 else {}
img = img.get("obrazy", img)
P = "/api/zdjecia/myszewska/"

def svg(d, w=2):
    return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>'

I = {
    "PHONE": svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
    "MENU": svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    "ARROW": svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 2.2).replace("<svg", '<svg class="ar"'),
    "CHECK": svg('<path d="M4 12.5l5 5L20 6.5"/>', 2.6),
    "MAIL": svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
    "PIN": svg('<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'),
    "X": svg('<path d="M6 6l12 12M18 6 6 18"/>', 2.4),
    "CLOCK": svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
}
def esc(s):
    return html.escape(s, quote=True)

USLUGI = [
    ("Sprzedaż nieruchomości", "Przygotujemy ofertę, pokażemy ją kupującym, poprowadzimy negocjacje i przypilnujemy formalności aż do aktu notarialnego."),
    ("Kupno i rynek pierwotny", "Powiedz, czego szukasz. Wyszukamy mieszkania, domy, działki i lokale, także od deweloperów, i pomożemy wynegocjować warunki."),
    ("Wynajem i dzierżawa", "Wynajmujemy mieszkania, domy, lokale, hale i magazyny. Pośredniczymy też w dzierżawie działek."),
    ("Zamiana mieszkań i domów", "Chcesz zamienić mieszkanie lub dom na inny? Szukamy dopasowanych ofert zamiany."),
    ("Pomoc w kredycie", "Doradca spotka się z Tobą w biurze albo w domu, skompletuje z Tobą dokumenty i będzie śledzić procedurę w banku."),
    ("Wycena nieruchomości", "Współpracujemy z rzeczoznawcą, którego operaty akceptują banki finansujące zakup na kredyt."),
]
uslugi = "".join(
    f'<li class="row"><span class="n">{i+1:02d}</span><div><h3>{esc(t)}</h3></div><span class="ar">{I["ARROW"].replace(' class="ar"', "")}</span><p>{esc(x)}</p></li>'
    for i, (t, x) in enumerate(USLUGI)
)

KROKI = [
    ("Rozmowa", "Dzwonisz albo wpadasz na pl. św. Małgorzaty. Ustalamy, czego szukasz albo co chcesz sprzedać."),
    ("Oferty i oglądanie", "Przygotowujemy ofertę Twojej nieruchomości albo wybieramy dla Ciebie propozycje i umawiamy oglądanie."),
    ("Negocjacje i kredyt", "Negocjujemy warunki. Jeśli potrzebujesz kredytu, pomagamy w dokumentach i wycenie dla banku."),
    ("Umowa u notariusza", "Współpracujemy z notariuszami i geodetami. Jesteśmy z Tobą aż do podpisania umowy."),
]
kroki = "".join(
    f'<li class="st"><span class="dot">{i+1}</span><h3>{esc(t)}</h3><p>{esc(x)}</p></li>'
    for i, (t, x) in enumerate(KROKI)
)

# Oferty biura (prawdziwe, z ich strony). Zdjęcie z oferty; gdy słabe, zostawiamy prawdziwe - nie udajemy innej nieruchomości.
OFERTY = [
    ("rent", "Wynajem", "Lokal biurowy w centrum", "Świdnica, centrum", "Biuro", "do uzgodnienia", "https://www.alfaswidnica.pl/_photos/LocalsRent/65522/alfaswidnica_lw_65522_1.jpg", "/s/myszewska/oferty/3a865499-4ac-lokal-wynajem-swidnicki-swidnica", "Cena"),
    ("sale", "Sprzedaż", "Dom na sprzedaż", "Świdnica", "80 m²", "do uzgodnienia", "https://www.alfaswidnica.pl/_photos/HousesSell/66492/alfaswidnica_ds_66492_1.jpg", "/s/myszewska/oferty/926c6d0f-a62-dom-sprzedaz-swidnicki-swidnica", "Cena"),
    ("rent", "Wynajem", "Lokal usługowy z witryną", "Świdnica", "67 m²", "do uzgodnienia", "https://www.alfaswidnica.pl/_photos/LocalsRent/65517/alfaswidnica_lw_65517_1.jpg", "/s/myszewska/oferty/d9f63e26-2ca-lokal-wynajem-swidnicki-swidnica", "Cena"),
    ("rent", "Wynajem", "Jasny lokal z dużymi oknami", "Świdnica", "60 m²", "do uzgodnienia", "https://www.alfaswidnica.pl/_photos/LocalsRent/78369/min_alfaswidnica_lw_78369_1.jpg", "/s/myszewska/oferty/8abd0734-473-lokal-wynajem-swidnicki-swidnica", "Cena"),
    ("rent", "Wynajem", "Duży lokal pod magazyn lub warsztat", "Świdnica", "248 m²", "do uzgodnienia", "https://www.alfaswidnica.pl/_photos/LocalsRent/65509/alfaswidnica_lw_65509_1.jpg", "/s/myszewska/oferty/47615c0b-82d-lokal-wynajem-swidnicki-swidnica", "Cena"),
    ("sale", "Sprzedaż", "Działka budowlana", "Żarów", "2600 m²", "do uzgodnienia", "https://www.alfaswidnica.pl/_photos/PlotsSell/64290/alfaswidnica_zs_64290_1.jpg", "/s/myszewska/oferty/e5d984ec-3aa-dzialka-sprzedaz-swidnicki-zarow", "Cena"),
]
oferty = "".join(
    f'<a class="offer" href="{u}"><div class="ph"><img src="{ph}" alt="{esc(t)}" loading="lazy" referrerpolicy="no-referrer" width="800" height="600"><span class="tag {k}">{tag}</span></div>'
    f'<div class="bd"><h3>{esc(t)}</h3><p class="loc">{I["PIN"]}{esc(loc)}</p></div>'
    f'<div class="bar"><div><small>{"Powierzchnia" if "m²" in area else "Rodzaj"}</small><b>{esc(area)}</b></div><div><small>{pl}</small><b>{esc(price)}</b></div></div>'
    f'<span class="go">Zobacz ofertę {I["ARROW"]}</span></a>'
    for k, tag, t, loc, area, price, ph, u, pl in OFERTY
)

FAQ = [
    ("Ile kosztuje współpraca z biurem?", "Wysokość prowizji zależy od rodzaju nieruchomości i transakcji. Szczegóły podamy w rozmowie. Przy części ofert kupujący nie płaci prowizji."),
    ("Czy pomożecie mi dostać kredyt hipoteczny?", "Tak. Doradca pomoże skompletować dokumenty, a biuro będzie śledzić procedurę bankową i umówi rzeczoznawcę. Możesz z tego skorzystać, nawet jeśli nie kupujesz przez nasze biuro."),
    ("Czy bank przyjmie wycenę od waszego rzeczoznawcy?", "Tak. Współpracujemy z rzeczoznawcą majątkowym z list bankowych, a jego operaty są akceptowane przez banki finansujące zakup na kredyt."),
    ("Jakie nieruchomości obsługujecie?", "Mieszkania, domy, działki, lokale i obiekty użytkowe oraz hale i magazyny. Sprzedaż, wynajem, dzierżawa i zamiana w Świdnicy i okolicach."),
    ("Czy mogę przyjść poza godzinami pracy?", "Tak. Biuro jest otwarte w dni robocze i w soboty przed południem, a inną godzinę spotkania ustalisz telefonicznie."),
]
faq = "".join(f'<details class="rv"{" open" if i == 0 else ""}><summary>{esc(q)}<i>+</i></summary><p>{esc(a)}</p></details>' for i, (q, a) in enumerate(FAQ))

def form(src, msg=False, mail=False, label="Proszę o telefon"):
    h = (f'<form class="f" action="/api/lead" method="post"><input type="hidden" name="slug" value="myszewska"><input type="hidden" name="back" value="/s/myszewska">'
         f'<input type="hidden" name="source" value="{src}"><input class="hp" tabindex="-1" autocomplete="off" name="website" aria-hidden="true">'
         f'<div><label for="{src}-name">Imię</label><input id="{src}-name" name="name" autocomplete="name" maxlength="120" placeholder="Jak się do Ciebie zwracać?"></div>'
         f'<div><label for="{src}-phone">Telefon</label><input id="{src}-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="40" placeholder="np. 600 100 200"></div>')
    if mail:
        h += f'<div><label for="{src}-email">E-mail</label><input id="{src}-email" name="email" type="email" autocomplete="email" maxlength="160" placeholder="adres@email.pl"></div>'
    if msg:
        h += f'<div><label for="{src}-msg">Wiadomość</label><textarea id="{src}-msg" name="message" maxlength="2000" placeholder="Napisz kilka słów o swojej sprawie"></textarea></div>'
    h += (f'<button class="b b-red b-full" type="submit"><span>{label}</span><i>{I["ARROW"]}</i></button></form>'
          '<p class="rodo">Wysyłając formularz, zgadzasz się na kontakt w sprawie zapytania. Administratorem danych jest Alfa Nieruchomości, szczegóły w <a href="/s/myszewska/polityka-prywatnosci">polityce prywatności</a>.</p>')
    return h

s = (ROOT / "szablon.html").read_text()
rep = {
    "HERO": img.get("rynek") or P + "2714c6deb1c0c20b3c3d.jpg",
    "SALON": img.get("salon") or P + "aac1d997cadba9be8ede.jpg",
    "USLUGI": uslugi, "KROKI": kroki, "OFERTY": oferty, "FAQ": faq,
    "FORM_HERO": form("hero"), "FORM_MOBILE": form("mobile"), "FORM_TALK": form("talk", label="Oddzwońcie do mnie"),
    "FORM_KONTAKT": form("kontakt", msg=True, mail=True, label="Wyślij wiadomość"),
}
rep.update({f"I_{k}": v for k, v in I.items()})
for k, v in rep.items():
    s = s.replace("{{" + k + "}}", v)
assert "{{" not in s, s[s.find("{{"):s.find("{{") + 40]
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(s)
print(OUT, len(s))

# Zakładka "Zamów tę stronę" na każdej stronie dema (stały element)
import runpy as _r; _r.run_path(str(pathlib.Path(__file__).resolve().parent.parent / "demo-wspolne/lcp.py"))
import runpy as _r; _r.run_path(str(pathlib.Path(__file__).resolve().parent.parent / "demo-wspolne/zamow.py"))

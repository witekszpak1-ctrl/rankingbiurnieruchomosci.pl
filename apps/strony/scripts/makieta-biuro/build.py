"""Składa makietę strony biura (strona główna + podstrony) z szablonu.

Uruchom: python3 scripts/makieta-biuro/build.py  (z katalogu apps/strony)
Wynik: public/makiety/biuro*.html. Każda podstrona ma te same: style, nagłówek, menu na telefonie, stopkę i skrypt.
"""
import re
from pathlib import Path

HERE = Path(__file__).parent
OUT = HERE.parent.parent / "public" / "makiety"
src = (HERE / "szablon.html").read_text()


def cut(start: str, end: str) -> str:
    i = src.index(start)
    j = src.index(end, i) + len(end)
    return src[i:j]


head = src[: src.index("<title>")]
style = cut("<link rel=\"preconnect\"", "</style>")
sprite = cut('<svg width="0" height="0"', "</svg>")
demo = cut('<div class="demo">', "</div>")
header = cut('<header id="hdr">', "</header>")
drawer = cut('<div class="drawer"', "</nav>\n</div>")
mbar = cut('<nav class="mbar"', "</nav>")
modal = cut('<div class="modal" id="modal">', '</form>\n    </div>\n  </div>\n</div>')
script = cut("<script>", "</script>")


def section(marker: str) -> str:
    i = src.index(marker)
    tag = "<section" if marker.startswith("<section") else "<div"
    close = "</section>" if tag == "<section" else "</div>\n</div>" if 'class="search' in marker else "</div>"
    if 'class="search' in marker:
        close = "</form>\n</div>"
    j = src.index(close, i) + len(close)
    return src[i:j]


S = {
    "hero": section('<section class="hero">'),
    "search": section('<div class="search wrap rv">'),
    "oferty": section('<section class="sec" id="oferty">'),
    "sprzedaj": section('<section class="sec sell" id="sprzedaj">'),
    "why": section('<section class="sec">\n  <div class="wrap">\n    <div class="sec-head"><div class="rv"><span class="eyebrow">Dlaczego'),
    "zespol": section('<section class="sec" id="zespol"'),
    "google": section('<section class="wrap rv">'),
    "faq": section('<section class="sec" id="pytania">'),
    "kontakt": section('<section class="sec" id="kontakt"'),
}

PAGES = [
    ("biuro.html", "Biuro nieruchomości w Gdańsku", None),
    ("biuro-oferty.html", "Oferty nieruchomości", ("Oferty", "Mieszkania, domy i wynajem w Trójmieście", "Mieszkania i domy na sprzedaż i wynajem w Gdańsku, Sopocie i okolicy - 12 aktualnych ofert biura Lumen. Filtruj i zapytaj o tę, która Cię interesuje.")),
    ("biuro-sprzedaj.html", "Sprzedaj mieszkanie z nami", ("Sprzedaj z nami", "Sprzedaj mieszkanie bez stresu", "Sprzedaż mieszkania w Gdańsku z biurem Lumen: wycena, zdjęcia, ogłoszenia, prezentacje i formalności. Prowizję płacisz dopiero po sprzedaży.")),
    ("biuro-o-nas.html", "O nas i zespół", ("O nas", "Biuro, które odbiera telefon", "Lumen to biuro nieruchomości w Gdańsku działające od 14 lat. Trzech licencjonowanych doradców pomaga sprzedawać, kupować i wynajmować mieszkania i domy w Trójmieście.")),
    ("biuro-kontakt.html", "Kontakt", ("Kontakt", "Zadzwoń, napisz albo wpadnij", "Biuro nieruchomości Lumen: ul. Grunwaldzka 100, Gdańsk Wrzeszcz, tel. +48 500 100 200, pon.-pt. 9-18, sob. 10-14.")),
    ("biuro-polityka.html", "Polityka prywatności", ("Polityka prywatności", "Polityka prywatności", "Jak przetwarzamy dane osób, które kontaktują się z biurem.")),
]

BODY = {
    "biuro.html": ["hero", "search", "oferty", "sprzedaj", "why", "zespol", "google", "faq", "kontakt"],
    "biuro-oferty.html": ["search", "oferty"],
    "biuro-sprzedaj.html": ["sprzedaj", "why", "faq"],
    "biuro-o-nas.html": ["why", "zespol", "google"],
    "biuro-kontakt.html": ["kontakt"],
    "biuro-polityka.html": [],
}

POLITYKA = """<section class="sec"><div class="wrap prose">
<p>To przykładowa polityka prywatności w makiecie. Na prawdziwej stronie biura treść przygotowujemy z danymi biura.</p>
<h2>Kto przetwarza dane</h2><p>Administratorem danych jest Lumen Nieruchomości, ul. Grunwaldzka 100, 80-244 Gdańsk.</p>
<h2>Jakie dane i po co</h2><ul><li>Imię i telefon z formularza - żeby oddzwonić w Twojej sprawie.</li><li>Dane nieruchomości z formularza wyceny - żeby przygotować wycenę.</li></ul>
<h2>Jak długo</h2><p>Do zakończenia sprawy, a potem tak długo, jak wymagają przepisy.</p>
<h2>Twoje prawa</h2><p>Możesz poprosić o wgląd, poprawienie albo usunięcie danych. Napisz lub zadzwoń do biura.</p>
</div></section>"""

FOOTER = """<footer>
  <div class="wrap">
    <div class="fgrid">
      <div><a class="logo" href="biuro.html"><i>L</i><span>Lumen<small>Nieruchomości</small></span></a><p style="margin-top:14px;max-width:320px">Biuro nieruchomości w Gdańsku. Sprzedaż, zakup i wynajem mieszkań i domów w Trójmieście.</p></div>
      <div><b>Oferty</b><a href="biuro-oferty.html">Wszystkie oferty</a><a href="biuro-oferty.html?typ=mieszkanie">Mieszkania</a><a href="biuro-oferty.html?typ=dom">Domy</a><a href="biuro-oferty.html?typ=wynajem">Wynajem</a></div>
      <div><b>Biuro</b><a href="biuro-sprzedaj.html">Sprzedaj z nami</a><a href="biuro-sprzedaj.html#wycena">Bezpłatna wycena</a><a href="biuro-o-nas.html">O nas i zespół</a><a href="biuro.html#pytania">Pytania</a></div>
      <div><b>Kontakt</b><a href="tel:+48500100200">+48 500 100 200</a><a href="biuro-kontakt.html">ul. Grunwaldzka 100, Gdańsk</a><a href="biuro-kontakt.html">pon.-pt. 9-18, sob. 10-14</a></div>
    </div>
    <div class="fbottom"><span>© 2026 Lumen Nieruchomości</span><span><a href="biuro-polityka.html">Polityka prywatności</a> · Strona zrobiona przez flyilo</span></div>
  </div>
</footer>"""


def page_hero(kicker: str, title: str, lead: str) -> str:
    return f"""<section class="phero"><div class="wrap">
  <p class="crumbs"><a href="biuro.html">Strona główna</a> / {kicker}</p>
  <span class="eyebrow" style="color:var(--gold)">{kicker}</span>
  <h1>{title}</h1>
  <p>{lead}</p>
</div></section>"""


for name, title, ph in PAGES:
    parts = [page_hero(*ph)] if ph else []
    for key in BODY[name]:
        html = S[key]
        if name == "biuro.html" and key == "oferty":
            html = html.replace('id="grid"', 'id="grid" data-limit="6"')
        if name == "biuro-oferty.html" and key == "oferty":
            html = re.sub(r'<div class="more rv">.*?</div>', "", html, flags=re.S)
            html = html.replace("Znajdź <em class=\"hl\">swoje miejsce</em> w Trójmieście", "<em class=\"hl\">12 ofert</em> biura")
        if name != "biuro.html" and key == "search":
            html = html.replace('class="search wrap rv"', 'class="search wrap rv" style="margin-top:-36px"')
        if name == "biuro-sprzedaj.html" and key == "sprzedaj":
            html = html.replace('id="sprzedaj"', 'id="sprzedaj" style="padding-top:70px"')
            html = html.replace('<span class="eyebrow rv">Sprzedaj z nami</span>', '<span class="eyebrow rv">Jak to działa</span>')
        parts.append(html)
    if name == "biuro-polityka.html":
        parts.append(POLITYKA)
    doc = "\n\n".join(
        [
            head + f"<title>{title} - Lumen Nieruchomości (makieta flyilo)</title>\n<meta name=\"description\" content=\"{(ph[2] if ph else 'Lumen to biuro nieruchomości w Gdańsku. Sprzedaż i wynajem mieszkań i domów w Trójmieście, bezpłatna wycena.')}\">\n" + style + "\n</head>\n<body>",
            sprite,
            demo,
            header,
            *parts,
            FOOTER,
            drawer,
            mbar,
            modal if name in ("biuro.html", "biuro-oferty.html") else "",
            script,
            "</body>\n</html>\n",
        ]
    )
    (OUT / name).write_text(doc)
    print("ok", name, len(doc))

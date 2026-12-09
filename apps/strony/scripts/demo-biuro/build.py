"""Makieta strony biura nieruchomości (flyilo) - wersja 3.

Wzory: rankingbiurnieruchomosci.pl (papier, czarny tekst, Archivo 800, ramka "W skrócie", ciemne sekcje, własne fonty)
i witekwtajlandii.pl (białe boksy z warstwowym ciepłym cieniem i cienką obwódką, pola z cieniem wewnętrznym, przyciski-pigułki).
Dane biura, oferty i ludzie są zmyślone (makieta).

Uruchom z apps/strony: python3 scripts/demo-biuro/build.py  ->  public/demo/biuro*.html
"""
from html import escape as e
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent.parent / "public" / "demo"

IMG = "https://images.unsplash.com/{id}?w={w}&q={q}&auto=format&fit=crop"


def img(i: str, w: int, q: int = 62) -> str:
    return IMG.format(id=i, w=w, q=q)


def srcset(i: str, ws=(480, 800, 1200)) -> str:
    return ", ".join(f"{img(i, w)} {w}w" for w in ws)


OFERTY = [
    dict(t="Jasne 3 pokoje z balkonem na zachód", d="Wrzeszcz", ul="ul. Kilińskiego", cena=749000, m=62, r=3, p="4 z 6", rok=2012, k="mieszkanie", tryb="sprzedaz", img=["photo-1502672260266-1c1ef2d93688", "photo-1560448204-e02f11c3d0e2", "photo-1484154218962-a197022b5858"], opis="Trzy pokoje w zadbanym budynku z windą, kilka minut od SKM Wrzeszcz. Balkon od zachodu, kuchnia otwarta na salon, piwnica w cenie."),
    dict(t="Dom z ogrodem przy lesie", d="Oliwa", ul="ul. Polanki", cena=1890000, m=184, r=5, p="2 kondygnacje", rok=2004, k="dom", tryb="sprzedaz", img=["photo-1600585154340-be6161a56a0c", "photo-1600607687939-ce8a6c25118c", "photo-1600566753190-17f0baa2a6c3"], opis="Wolnostojący dom na działce 820 m² przy Trójmiejskim Parku Krajobrazowym. Pięć pokoi, garaż na dwa auta, ogród z dojrzałymi drzewami."),
    dict(t="Apartament z widokiem na Motławę", d="Śródmieście", ul="ul. Chmielna", cena=4900, m=48, r=2, p="5 z 7", rok=2019, k="mieszkanie", tryb="wynajem", img=["photo-1522708323590-d24dbb6b0267", "photo-1493809842364-78817add7ffb", "photo-1560448204-e02f11c3d0e2"], opis="Umeblowane dwa pokoje na Wyspie Spichrzów, widok na Motławę, miejsce w garażu. Dla jednej osoby albo pary, na minimum 12 miesięcy."),
    dict(t="Nowoczesny bliźniak z tarasem", d="Osowa", ul="ul. Nagietkowa", cena=1290000, m=136, r=4, p="2 kondygnacje", rok=2021, k="dom", tryb="sprzedaz", img=["photo-1568605114967-8130f3a36994", "photo-1600210492486-724fe5c67fb0", "photo-1600566752355-35792bedcfea"], opis="Bliźniak z 2021 roku z pompą ciepła i fotowoltaiką. Cztery pokoje, taras od południa, ogród 300 m²."),
    dict(t="Kawalerka blisko SKM", d="Przymorze", ul="al. Rzeczypospolitej", cena=429000, m=29, r=1, p="3 z 10", rok=1978, k="mieszkanie", tryb="sprzedaz", img=["photo-1554995207-c18c203602cb", "photo-1502672260266-1c1ef2d93688", "photo-1586023492125-27b2c045efd7"], opis="Po remoncie w 2023 roku, 800 metrów do plaży i 5 minut do SKM Przymorze. Dobra na pierwsze mieszkanie albo pod wynajem."),
    dict(t="Rodzinny dom z garażem", d="Jasień", ul="ul. Lawendowe Wzgórze", cena=1150000, m=158, r=5, p="parter i poddasze", rok=2010, k="dom", tryb="sprzedaz", img=["photo-1570129477492-45c003edd2be", "photo-1512917774080-9991f1c4c750", "photo-1600607687939-ce8a6c25118c"], opis="Dom w spokojnej okolicy przy szkole i przedszkolu. Pięć pokoi, dwie łazienki, garaż i ogród."),
    dict(t="Loft w dawnej fabryce", d="Dolne Miasto", ul="ul. Łąkowa", cena=985000, m=78, r=2, p="3 z 4", rok=2018, k="mieszkanie", tryb="sprzedaz", img=["photo-1513694203232-719a280e022f", "photo-1484154218962-a197022b5858", "photo-1616594039964-ae9021a400a0"], opis="Loft z cegłą i sufitem 4,2 m w przebudowanej fabryce. Antresola, duże okna, blisko Motławy i Śródmieścia."),
    dict(t="Szeregówka z ogródkiem", d="Kokoszki", ul="ul. Bysewska", cena=879000, m=112, r=4, p="2 kondygnacje", rok=2016, k="dom", tryb="sprzedaz", img=["photo-1580587771525-78b9dba3b914", "photo-1570129477492-45c003edd2be", "photo-1600566753190-17f0baa2a6c3"], opis="Środkowy segment z ogródkiem i miejscem postojowym. Cztery pokoje, energooszczędny, niski czynsz."),
    dict(t="Dwa pokoje dla studenta", d="Wrzeszcz", ul="ul. Grunwaldzka", cena=2700, m=38, r=2, p="2 z 4", rok=1935, k="mieszkanie", tryb="wynajem", img=["photo-1586023492125-27b2c045efd7", "photo-1554995207-c18c203602cb", "photo-1493809842364-78817add7ffb"], opis="Dwa osobne pokoje w kamienicy, 600 metrów od Politechniki. Umeblowane, internet w cenie."),
    dict(t="Willa z basenem", d="Sopot Dolny", ul="ul. Parkowa", cena=4200000, m=290, r=6, p="3 kondygnacje", rok=2015, k="dom", tryb="sprzedaz", img=["photo-1613490493576-7fde63acd811", "photo-1600596542815-ffad4c1539a9", "photo-1600585154340-be6161a56a0c"], opis="Willa 300 metrów od plaży z basenem, sauną i ogrodem. Sześć pokoi, garaż podziemny, monitoring."),
    dict(t="Cztery pokoje z ogródkiem", d="Ujeścisko", ul="ul. Warszawska", cena=812000, m=84, r=4, p="parter z 3", rok=2017, k="mieszkanie", tryb="sprzedaz", img=["photo-1600573472550-8090b5e0745e", "photo-1502672260266-1c1ef2d93688", "photo-1560448204-e02f11c3d0e2"], opis="Mieszkanie na parterze z ogródkiem 60 m². Cztery pokoje, dwie łazienki, komórka i miejsce w garażu."),
    dict(t="Dom do wynajęcia na lata", d="Osowa", ul="ul. Barniewicka", cena=7500, m=150, r=5, p="2 kondygnacje", rok=2008, k="dom", tryb="wynajem", img=["photo-1564013799919-ab600027ffc6", "photo-1600607687939-ce8a6c25118c", "photo-1600210492486-724fe5c67fb0"], opis="Dom dla rodziny na wynajem długoterminowy. Pięć pokoi, ogród, garaż, blisko obwodnicy."),
]
for i, o in enumerate(OFERTY, 1):
    o["id"] = i
    o["slug"] = f"biuro-oferta-{i}.html"

LUDZIE = [
    dict(n="Anna Kowalczyk", rola="Właścicielka, licencja zawodowa", obszar="Sprzedaż mieszkań we Wrzeszczu i Oliwie", tel="+48 500 100 200", img="photo-1573496359142-b8d87734a5a2"),
    dict(n="Marek Zieliński", rola="Doradca", obszar="Domy i działki: Osowa, Jasień, Kokoszki", tel="+48 500 100 201", img="photo-1500648767791-00dcc994a43e"),
    dict(n="Julia Wiśniewska", rola="Doradczyni", obszar="Wynajem i Śródmieście", tel="+48 500 100 202", img="photo-1544005313-94ddf0286df2"),
]

DZIELNICE = ["Wrzeszcz", "Oliwa", "Śródmieście", "Osowa", "Przymorze", "Jasień", "Dolne Miasto", "Kokoszki", "Ujeścisko", "Sopot Dolny"]

FAQ = [
    ("Ile kosztuje sprzedaż mieszkania z biurem?", "Prowizję ustalamy indywidualnie i płacisz ją dopiero po sprzedaży, przy akcie notarialnym. Wysokość podamy w rozmowie po wycenie."),
    ("Jak szybko sprzedam mieszkanie w Gdańsku?", "To zależy od ceny, dzielnicy i stanu mieszkania. Po wycenie powiemy, czego realnie się spodziewać, na podstawie cen transakcyjnych z okolicy."),
    ("Czy muszę podpisać umowę na wyłączność?", "Nie. Wyjaśnimy różnice między umową otwartą a na wyłączność i wybierzesz to, co Ci pasuje."),
    ("Jakie dokumenty są potrzebne do sprzedaży?", "Najczęściej numer księgi wieczystej, zaświadczenie o braku osób zameldowanych i o braku zaległości. Pełną listę przygotujemy za Ciebie."),
    ("Czy pomagacie też kupującym?", "Tak. Szukamy mieszkań i domów w Trójmieście, sprawdzamy stan prawny i umawiamy rozmowę z niezależnym doradcą kredytowym."),
]


def zl(v: int) -> str:
    return f"{v:,}".replace(",", " ") + " zł"


def cena(o) -> str:
    return zl(o["cena"]) + (" / mies." if o["tryb"] == "wynajem" else "")


def pokoje(r: int) -> str:
    return f"{r} {'pokój' if r == 1 else 'pokoje' if r < 5 else 'pokoi'}"


CSS = (Path(__file__).parent / "style.css").read_text()

SPRITE = """<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<symbol id="i-phone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></symbol>
<symbol id="i-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
<symbol id="i-wa" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3z"/><path d="M9 10c.5 2 2 3.5 4 4l1.2-1.2 2 .8-.4 1.6c-3.4.3-7.5-3.8-7.2-7.2l1.6-.4.8 2z"/></symbol>
<symbol id="i-star" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"/></symbol>
<symbol id="i-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17.5 19 7"/></symbol>
<symbol id="i-menu" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></symbol>
<symbol id="i-search" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></symbol>
</svg>"""


def ico(name: str, cls: str = "i") -> str:
    return f'<svg class="{cls}" aria-hidden="true"><use href="#i-{name}"/></svg>'


LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#121211"/><path d="M11 8v16h11" fill="none" stroke="#f6cd2b" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'

MENU = [("biuro-oferty.html", "Oferty"), ("biuro-sprzedaj.html", "Sprzedaj z nami"), ("biuro-o-nas.html", "O nas"), ("biuro-kontakt.html", "Kontakt")]


def header(cur: str) -> str:
    links = "".join(f'<a href="{h}"' + (' aria-current="page"' if h == cur else "") + f">{t}</a>" for h, t in MENU)
    dlinks = "".join(f'<a href="{h}" data-dclose>{t}</a>' for h, t in MENU)
    return f"""<div class="demo">Demo <b>flyilo</b> - przykładowe biuro, dane i oferty są zmyślone</div>
<header id="hdr"><div class="wrap nav">
  <a class="logo" href="biuro.html" aria-label="Lumen Nieruchomości, strona główna">{LOGO}<span>Lumen<small>Nieruchomości · Gdańsk</small></span></a>
  <nav class="menu" aria-label="Menu główne">{links}</nav>
  <div class="nav-cta">
    <a class="tel" href="tel:+48500100200">500 100 200</a>
    <a class="btn btn-y" href="biuro-sprzedaj.html#wycena">Bezpłatna wycena</a>
    <button class="burger" type="button" aria-label="Otwórz menu" aria-expanded="false" aria-controls="drawer">{ico("menu")}</button>
  </div>
</div></header>
<div class="drawer" id="drawer"><div class="shade" data-dclose></div>
  <nav aria-label="Menu na telefonie"><button class="x" type="button" data-dclose aria-label="Zamknij menu">×</button>
  <a href="biuro.html" data-dclose>Strona główna</a>{dlinks}
  <a class="btn btn-y" href="tel:+48500100200">{ico("phone")}Zadzwoń: 500 100 200</a></nav>
</div>"""


FOOTER = f"""<footer><div class="wrap">
  <div class="fgrid">
    <div><b>Lumen Nieruchomości</b><p>Biuro nieruchomości w Gdańsku. Sprzedaż, zakup i wynajem mieszkań i domów w Trójmieście.</p></div>
    <div><b>Oferty</b><a href="biuro-oferty.html">Wszystkie oferty</a><a href="biuro-oferty.html?typ=mieszkanie">Mieszkania</a><a href="biuro-oferty.html?typ=dom">Domy</a><a href="biuro-oferty.html?typ=wynajem">Wynajem</a></div>
    <div><b>Biuro</b><a href="biuro-sprzedaj.html">Sprzedaj z nami</a><a href="biuro-sprzedaj.html#wycena">Bezpłatna wycena</a><a href="biuro-o-nas.html">O nas i zespół</a><a href="biuro-kontakt.html">Kontakt</a></div>
    <div><b>Kontakt</b><a href="tel:+48500100200">+48 500 100 200</a><a href="mailto:biuro@lumen.example">biuro@lumen.example</a><a href="biuro-kontakt.html">ul. Grunwaldzka 100, Gdańsk</a></div>
  </div>
  <div class="wordmark" aria-hidden="true">Lumen</div>
  <div class="fbottom"><span>© 2026 Lumen Nieruchomości</span><span><a href="biuro-polityka.html">Polityka prywatności</a> · Strona: flyilo</span></div>
</div></footer>
<nav class="mbar" id="mbar" aria-label="Szybki kontakt"><a href="tel:+48500100200">{ico("phone")}Zadzwoń</a><a href="https://wa.me/48500100200">{ico("wa")}WhatsApp</a><a href="biuro-oferty.html">{ico("search")}Oferty</a></nav>"""


def fld(id_, label, typ="text", req=True, ph="", ac="", extra=""):
    r = " required" if req else ""
    a = f' autocomplete="{ac}"' if ac else ""
    msg = '<span class="msg">Uzupełnij to pole</span>' if req else ""
    return f'<div class="fld"><label for="{id_}">{label}</label><input id="{id_}" name="{id_}" type="{typ}" placeholder="{ph}"{a}{r}{extra}>{msg}</div>'


def done(title, text):
    return f'<div class="pane"><div class="done" role="status"><div class="ok">{ico("ok", "")}</div><h3>{title}</h3><p>{text}<br>(W makiecie nic nie zostało wysłane.)</p></div></div>'


def form_wycena(id_, h="h2", title="Wycena w 24 godziny", sub="Bez zobowiązań. Oddzwonimy z ceną opartą na transakcjach z Twojej okolicy."):
    seg = "".join(f'<label><input type="radio" name="{id_}-typ" value="{v}"' + (" checked" if i == 0 else "") + f"><span>{v}</span></label>" for i, v in enumerate(["Mieszkanie", "Dom", "Działka", "Lokal"]))
    opts = "".join(f"<option>{d}</option>" for d in DZIELNICE)
    return f"""<form class="box form" id="{id_}" novalidate>
  <div class="pane on">
    <{h} class="ft">{title}</{h}><p class="sub">{sub}</p>
    <div class="seg" role="radiogroup" aria-label="Co sprzedajesz">{seg}</div>
    <div class="row2"><div class="fld"><label for="{id_}-dz">Dzielnica</label><select id="{id_}-dz">{opts}<option>Inna</option></select></div>
    {fld(id_ + "-m", "Metraż (m²)", "text", True, "np. 54", "", ' inputmode="numeric"')}</div>
    {fld(id_ + "-t", "Telefon", "tel", True, "500 100 200", "tel")}
    <label class="consent"><input type="checkbox" checked> Zgadzam się na kontakt w sprawie wyceny.</label>
    <button class="btn" type="submit">Zamów wycenę {ico("arrow")}</button>
  </div>
  {done("Dziękujemy!", "Doradca zadzwoni w ciągu jednego dnia roboczego.")}
</form>"""


def cat_rows(items):
    out = []
    for o in items:
        tag = '<span class="tag">wynajem</span>' if o["tryb"] == "wynajem" else ""
        out.append(f"""<li data-k="{o['k']}" data-tryb="{o['tryb']}" data-dz="{o['d']}"><a href="{o['slug']}">
  <span class="th"><img src="{img(o['img'][0], 240)}" width="120" height="90" alt="" loading="lazy" decoding="async"></span>
  <span class="t"><h3>{e(o['t'])}{tag}</h3></span>
  <span class="d">{o['d']}, {o['ul']}</span>
  <span class="v">{o['m']} m² · {pokoje(o['r'])}</span>
  <span class="p">{cena(o)}</span><span class="ar">{ico("arrow")}</span>
</a></li>""")
    return "\n".join(out)


def katalog(items, title, lead, more=True, filters=True, sid="oferty"):
    chips = "".join(f'<button class="chip" type="button" data-f="{f}" aria-pressed="' + ("true" if f == "all" else "false") + f'">{t}</button>' for f, t in [("all", "Wszystkie"), ("mieszkanie", "Mieszkania"), ("dom", "Domy"), ("wynajem", "Wynajem")])
    foot = f'<div class="cat-more"><span>Pokazujemy {len(items)} z {len(OFERTY)} ofert.</span><a class="link" href="biuro-oferty.html">Wszystkie oferty</a></div>' if more else ""
    filt = f'<div class="filters" role="group" aria-label="Filtr ofert">{chips}</div>' if filters else ""
    return f"""<section class="sec dark" id="{sid}"><div class="wrap">
  <div class="head-row"><div><h2>{title}</h2><p class="lead" style="margin-top:14px">{lead}</p></div>{filt}</div>
  <ul class="cat" id="cat">{cat_rows(items)}</ul>
  <p class="empty" id="empty">Brak ofert w tej kategorii. <a class="link" href="biuro-kontakt.html">Napisz, czego szukasz</a>.</p>
  {foot}
</div></section>"""


STEPS = [
    ("Wycena i plan", "Cena z transakcji w Twojej okolicy, nie z ogłoszeń. Mówimy wprost, za ile i w jakim czasie realnie sprzedasz."),
    ("Zdjęcia i spacer 3D", "Fotograf, home staging i film. Pierwsze zdjęcie decyduje, czy ktoś w ogóle kliknie."),
    ("Ogłoszenia i prezentacje", "Publikujemy na portalach i u nas, odbieramy telefony i pokazujemy mieszkanie za Ciebie."),
    ("Negocjacje i notariusz", "Sprawdzamy kupującego i jego kredyt, przygotowujemy dokumenty i jesteśmy przy podpisie."),
]


def sell(with_form=False):
    steps = "".join(f"<li><div><h3>{t}</h3><p>{p}</p></div></li>" for t, p in STEPS)
    if with_form:
        left = f'<div><h2>Cztery kroki <span class="hl">do aktu notarialnego</span></h2><p class="lead" style="margin-top:20px">Płacisz prowizję dopiero po sprzedaży. Do tego czasu robimy wszystko za Ciebie.</p><ol class="steps" style="margin-top:32px">{steps}</ol></div>'
        right = f'<div class="sticky">{form_wycena("wycena", "h2")}</div>'
    else:
        left = f'<div><h2>Sprzedaj mieszkanie <span class="hl">bez biegania</span> po urzędach</h2><p class="lead" style="margin-top:20px">Płacisz prowizję dopiero po sprzedaży. Do tego czasu robimy wszystko: od wyceny po akt notarialny.</p><figure class="sell-img"><img src="{img('photo-1600210492486-724fe5c67fb0', 900)}" srcset="{srcset('photo-1600210492486-724fe5c67fb0', (480, 900))}" sizes="(max-width:1060px) 100vw, 560px" width="900" height="675" alt="Salon przygotowany do sesji zdjęciowej" loading="lazy" decoding="async"><figcaption>Home staging przed sesją zdjęciową</figcaption></figure></div>'
        right = f'<div><ol class="steps">{steps}</ol><div class="sell-cta"><a class="btn" href="biuro-sprzedaj.html#wycena">Zamów wycenę {ico("arrow")}</a><a class="btn btn-ghost" href="biuro-sprzedaj.html">Jak sprzedajemy</a></div></div>'
    pad = ' style="padding-top:clamp(16px,3vw,40px)"' if with_form else ""
    return f'<section class="sec" id="sprzedaj"{pad}><div class="wrap sell-grid">{left}{right}</div></section>'


def districts(top=False):
    cnt = {}
    for o in OFERTY:
        cnt[o["d"]] = cnt.get(o["d"], 0) + 1
    items = "".join(f'<a href="biuro-oferty.html?dz={d.replace(" ", "+")}">{d}<sup class="num">{cnt[d]}</sup></a>' for d in DZIELNICE if cnt.get(d))
    pad = "" if top else ' style="padding-top:0"'
    return f'<section class="sec"{pad}><div class="wrap"><h2>Działamy w całym Gdańsku <span class="hl">i w Sopocie</span></h2><p class="lead" style="margin-top:16px">Liczba przy dzielnicy to aktualne oferty biura. Kliknij, żeby je zobaczyć.</p><nav class="districts" aria-label="Oferty według dzielnic">{items}</nav></div></section>'


def people(full=False):
    a = LUDZIE[0]
    mates = "".join(f'<div class="mate"><img src="{img(p["img"], 200)}" width="84" height="84" alt="{p["n"]}" loading="lazy" decoding="async"><div><b>{p["n"]}</b><span>{p["obszar"]}</span></div><a class="icon-btn" href="tel:{p["tel"].replace(" ", "")}" aria-label="Zadzwoń: {p["n"]}">{ico("phone")}</a></div>' for p in (LUDZIE if full else LUDZIE[1:]))
    return f"""<section class="sec" id="zespol"><div class="wrap people">
  <div class="box owner"><img src="{img(a['img'], 700)}" width="500" height="600" alt="{a['n']}" loading="lazy" decoding="async">
    <div class="q"><blockquote>„Odbieram telefon sama. Jeśli sprzedajesz mieszkanie pierwszy raz, przejdziemy przez to razem, krok po kroku.”</blockquote>
    <cite><b>{a['n']}</b>{a['rola']}</cite></div></div>
  <div><h2>Ludzie, nie <span class="hl">call center</span></h2><p class="lead" style="margin:16px 0 28px">Trzech doradców, każdy z licencją i swoją dzielnicą. Dzwonisz prosto do osoby, która prowadzi Twoją sprawę.</p><div class="mates">{mates}</div></div>
</div></section>"""


def proof():
    stars = "".join(ico("star", "") for _ in range(5))
    return f'<section class="wrap"><div class="box proof"><div class="pr-l"><span class="big">4,9</span><div><div class="stars" role="img" aria-label="5 na 5 gwiazdek">{stars}</div><small>127 opinii w Mapach Google</small></div></div><p>Klienci najczęściej piszą o tempie sprzedaży i o tym, że zawsze ktoś odbiera telefon.</p><a class="link" href="https://www.google.com/maps" target="_blank" rel="noopener">Opinie w Google</a></div></section>'


def faq(items=FAQ):
    q = "".join(f'<details><summary>{a}<span class="pl" aria-hidden="true">+</span></summary><p>{b}</p></details>' for a, b in items)
    return f'<section class="sec" id="pytania"><div class="wrap faq-grid"><div><h2>Pytania przed sprzedażą</h2><p class="lead" style="margin-top:16px">Nie ma tu Twojego? <a class="link" href="biuro-kontakt.html">Zapytaj nas</a>.</p></div><div>{q}</div></div></section>'


def contact():
    return f"""<section class="sec dark" id="kontakt"><div class="wrap contact-grid">
  <div><h2>Zadzwoń albo wpadnij na kawę</h2>
    <a class="bigtel" href="tel:+48500100200">500 100 200</a>
    <div class="facts">
      <div><small>Adres</small>ul. Grunwaldzka 100<br>80-244 Gdańsk Wrzeszcz</div>
      <div><small>Godziny</small>pon.-pt. 9-18<br>sob. 10-14</div>
      <div><small>E-mail</small><a href="mailto:biuro@lumen.example">biuro@lumen.example</a></div>
      <div><small>Dojazd</small>5 minut pieszo od SKM Gdańsk Wrzeszcz</div>
    </div>
    <div class="map"><iframe loading="lazy" title="Mapa dojazdu do biura" src="https://www.openstreetmap.org/export/embed.html?bbox=18.595%2C54.374%2C18.615%2C54.384&amp;layer=mapnik&amp;marker=54.379%2C18.605"></iframe></div>
  </div>
  <form class="box form" id="kform" novalidate>
    <div class="pane on"><h3 class="ft">Napisz do nas</h3><p class="sub">Odpowiadamy tego samego dnia roboczego.</p>
      {fld("k-n", "Imię", "text", True, "", "given-name")}
      {fld("k-t", "Telefon", "tel", True, "500 100 200", "tel")}
      <div class="fld"><label for="k-s">Sprawa</label><select id="k-s"><option>Chcę sprzedać</option><option>Chcę kupić</option><option>Chcę wynająć</option><option>Inna sprawa</option></select></div>
      <div class="fld"><label for="k-w">Wiadomość</label><textarea id="k-w" placeholder="Opcjonalnie"></textarea></div>
      <label class="consent"><input type="checkbox" checked> Zgadzam się na kontakt w sprawie mojej wiadomości.</label>
      <button class="btn" type="submit">Wyślij {ico("arrow")}</button></div>
    {done("Wiadomość przyjęta", "Odezwiemy się dziś albo w następny dzień roboczy.")}
  </form>
</div></section>"""


def hero():
    top = OFERTY[1]
    return f"""<section class="hero"><div class="wrap hero-grid">
  <div>
    <h1 class="rise">Sprzedamy Twoje mieszkanie w&nbsp;Gdańsku. <span class="hl">Bez&nbsp;stresu.</span></h1>
    <p class="answer rise2"><strong>Lumen to biuro nieruchomości w Gdańsku</strong> (Wrzeszcz), które od 14 lat sprzedaje i wynajmuje mieszkania i domy w Trójmieście. Robimy wycenę, zdjęcia, ogłoszenia, prezentacje i formalności, a prowizję płacisz dopiero po sprzedaży.</p>
    <div class="hero-acts"><a class="btn btn-ghost" href="biuro-oferty.html">Zobacz {len(OFERTY)} ofert {ico("arrow")}</a><a class="rating" href="https://www.google.com/maps" target="_blank" rel="noopener">{ico("star")}4,9 · 127 opinii w Google</a></div>
  </div>
  {form_wycena("hform", "h2")}
</div>
<div class="wrap pano-wrap"><div class="panorama">
  <img src="{img(top['img'][0], 1200)}" srcset="{srcset(top['img'][0], (640, 1000, 1600))}" sizes="(max-width:1280px) 100vw, 1240px" width="1240" height="472" alt="{e(top['t'])}, {top['d']}" loading="lazy" decoding="async">
  <a href="{top['slug']}"><small>Oferta tygodnia · {top['d']}</small><b>{e(top['t'])}</b><span class="num">{top['m']} m² · {cena(top)}</span></a>
</div></div></section>"""


def offer_page(o):
    a = LUDZIE[2] if o["tryb"] == "wynajem" else LUDZIE[0] if o["k"] == "mieszkanie" else LUDZIE[1]
    figs = []
    for n, i in enumerate(o["img"]):
        if n == 0:
            figs.append(f'<figure><img src="{img(i, 1100)}" srcset="{srcset(i, (480, 800, 1100))}" sizes="(max-width:640px) 100vw, 66vw" width="800" height="600" alt="{e(o["t"])}, zdjęcie 1" fetchpriority="high" decoding="async"></figure>')
        else:
            figs.append(f'<figure><img src="{img(i, 600)}" srcset="{srcset(i, (400, 600))}" sizes="33vw" width="600" height="450" alt="{e(o["t"])}, zdjęcie {n + 1}" loading="lazy" decoding="async"></figure>')
    m2 = f'<div>Rodzaj<b class="sm">{"Mieszkanie" if o["k"] == "mieszkanie" else "Dom"}</b></div>' if o["tryb"] == "wynajem" else f'<div>Cena za m²<b>{zl(round(o["cena"] / o["m"]))}</b></div>'
    podobne = [x for x in OFERTY if x["k"] == o["k"] and x["id"] != o["id"]][:3]
    rodz = ("Mieszkanie" if o["k"] == "mieszkanie" else "Dom") + (" na wynajem" if o["tryb"] == "wynajem" else " na sprzedaż")
    return f"""<section class="phead" style="padding-bottom:0"><div class="wrap">
  <p class="crumbs"><a href="biuro.html">Strona główna</a> / <a href="biuro-oferty.html">Oferty</a> / {o['d']}</p>
  <h1 style="max-width:22ch">{e(o['t'])}</h1>
  <p class="answer"><strong>{rodz} w Gdańsku ({o['d']})</strong>: {o['m']} m², {pokoje(o['r'])}, {cena(o).rstrip('.')}. {e(o['opis'])}</p>
</div></section>
<section style="padding-top:clamp(24px,4vw,40px)"><div class="wrap">
  <div class="gal">{''.join(figs)}</div>
  <div class="offer-grid">
    <div>
      <div class="specs"><div>Powierzchnia<b>{o['m']} m²</b></div><div>Pokoje<b>{o['r']}</b></div><div>Piętro<b class="sm">{o['p']}</b></div><div>Rok budowy<b>{o['rok']}</b></div>{m2}<div>Dzielnica<b class="sm">{o['d']}</b></div><div>Adres<b class="sm">{o['ul']}</b></div><div>Oferta<b class="sm">{'Wynajem' if o['tryb'] == 'wynajem' else 'Sprzedaż'}</b></div></div>
      <div class="prose"><h2>Opis</h2><p>{e(o['opis'])}</p><p>Chcesz obejrzeć? Zostaw numer albo zadzwoń do opiekuna oferty. Pokazujemy także w soboty.</p></div>
    </div>
    <aside class="sticky"><form class="box form" id="oform" novalidate>
      <div class="pane on"><p class="price-big">{cena(o)}</p><p class="sub">{o['m']} m² · {pokoje(o['r'])} · {o['d']}</p>
      <div class="agent"><img src="{img(a['img'], 120)}" width="56" height="56" alt="" loading="lazy"><div><b>{a['n']}</b><small>Opiekun oferty · <a href="tel:{a['tel'].replace(' ', '')}">{a['tel']}</a></small></div></div>
      {fld("o-n", "Imię", "text", True, "", "given-name")}
      {fld("o-t", "Telefon", "tel", True, "500 100 200", "tel")}
      <label class="consent"><input type="checkbox" checked> Zgadzam się na kontakt w sprawie tej oferty.</label>
      <button class="btn" type="submit">Umów oglądanie {ico("arrow")}</button></div>
      {done("Zapytanie przyjęte", a['n'] + " oddzwoni, żeby umówić termin.")}
    </form></aside>
  </div>
</div></section>
{katalog(podobne, "Podobne oferty", "Inne " + ("mieszkania" if o['k'] == 'mieszkanie' else "domy") + " z naszej oferty.", more=True, filters=False, sid="podobne")}"""


SCRIPT = (Path(__file__).parent / "app.js").read_text()


def page(name, title, desc, body, cur=""):
    html = f"""<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="theme-color" content="#f2f1ed">
<link rel="preload" href="fonts/archivo-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/instrument-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preconnect" href="https://images.unsplash.com">
<style>{CSS}</style>
</head>
<body>
{SPRITE}
{header(cur)}
<main>
{body}
</main>
{FOOTER}
<script>{SCRIPT}</script>
</body>
</html>
"""
    (OUT / name).write_text(html)
    print("ok", name, len(html))


def phead(crumb, h1, answer):
    return f'<section class="phead"><div class="wrap"><p class="crumbs"><a href="biuro.html">Strona główna</a> / {crumb}</p><h1 class="rise">{h1}</h1><p class="answer rise2">{answer}</p></div></section>'


POLITYKA = """<section class="sec" style="padding-top:0"><div class="wrap prose">
<p>To przykładowa polityka prywatności w makiecie. Na prawdziwej stronie biura treść przygotowujemy z jego danymi.</p>
<h2>Kto przetwarza dane</h2><p>Administratorem danych jest Lumen Nieruchomości, ul. Grunwaldzka 100, 80-244 Gdańsk.</p>
<h2>Jakie dane i po co</h2><ul><li>Imię i telefon z formularzy - żeby oddzwonić w Twojej sprawie.</li><li>Dane nieruchomości z formularza wyceny - żeby przygotować wycenę.</li></ul>
<h2>Jak długo</h2><p>Do zakończenia sprawy, a potem tak długo, jak wymagają przepisy.</p>
<h2>Twoje prawa</h2><p>Możesz poprosić o wgląd, poprawienie albo usunięcie danych. Napisz lub zadzwoń do biura.</p>
</div></section>"""

for old in OUT.glob("biuro*.html"):
    old.unlink()

page("biuro.html", "Biuro nieruchomości Gdańsk - Lumen Nieruchomości (demo flyilo)",
     "Lumen to biuro nieruchomości w Gdańsku. Sprzedaż i wynajem mieszkań i domów w Trójmieście, bezpłatna wycena w 24 godziny.",
     hero() + katalog(OFERTY[:6], "Aktualne oferty w Gdańsku i Sopocie", "Mieszkania i domy, które prowadzimy teraz. Ceny i metraże jak w umowach z właścicielami.") + sell() + districts(top=True) + proof() + people() + faq() + contact())

page("biuro-oferty.html", "Mieszkania i domy na sprzedaż Gdańsk - oferty Lumen (demo flyilo)",
     f"Mieszkania i domy na sprzedaż i wynajem w Gdańsku i Sopocie: {len(OFERTY)} aktualnych ofert biura Lumen Nieruchomości.",
     phead("Oferty", "Mieszkania i domy w Gdańsku", f"<strong>Mieszkania i domy na sprzedaż i wynajem w Gdańsku i Sopocie</strong>: {len(OFERTY)} aktualnych ofert biura Lumen. Filtruj według rodzaju albo dzielnicy i zapytaj o tę, która Cię interesuje.")
     + katalog(OFERTY, "Wszystkie oferty", "Kliknij ofertę, żeby zobaczyć zdjęcia, opis i opiekuna.", more=False) + districts(top=True), "biuro-oferty.html")

page("biuro-sprzedaj.html", "Sprzedaż mieszkania Gdańsk - z biurem Lumen (demo flyilo)",
     "Sprzedaż mieszkania w Gdańsku z biurem Lumen: wycena w 24 godziny, zdjęcia, ogłoszenia, prezentacje i notariusz. Prowizja po sprzedaży.",
     phead("Sprzedaj z nami", "Sprzedaż mieszkania w Gdańsku", "<strong>Sprzedaż mieszkania w Gdańsku z biurem Lumen</strong> to wycena w 24 godziny, zdjęcia, ogłoszenia, prezentacje, negocjacje i notariusz. Prowizję płacisz dopiero po sprzedaży.")
     + sell(with_form=True) + proof() + faq(), "biuro-sprzedaj.html")

page("biuro-o-nas.html", "O nas - biuro nieruchomości Lumen Gdańsk (demo flyilo)",
     "Lumen to biuro nieruchomości w Gdańsku od 14 lat. Trzech licencjonowanych doradców: sprzedaż, zakup i wynajem w Trójmieście.",
     phead("O nas", "Biuro, w którym odbiera człowiek", "<strong>Lumen to biuro nieruchomości w Gdańsku działające od 14 lat.</strong> Trzech licencjonowanych doradców pomaga sprzedawać, kupować i wynajmować mieszkania i domy w Trójmieście.")
     + people(full=True) + proof() + districts(top=True), "biuro-o-nas.html")

page("biuro-kontakt.html", "Kontakt - biuro nieruchomości Lumen Gdańsk (demo flyilo)",
     "Biuro nieruchomości Lumen: ul. Grunwaldzka 100, Gdańsk Wrzeszcz, tel. +48 500 100 200, pon.-pt. 9-18, sob. 10-14.",
     phead("Kontakt", "Kontakt z biurem", "<strong>Biuro nieruchomości Lumen</strong>: ul. Grunwaldzka 100, 80-244 Gdańsk Wrzeszcz, tel. +48 500 100 200, pon.-pt. 9-18, sob. 10-14.")
     + contact(), "biuro-kontakt.html")

page("biuro-polityka.html", "Polityka prywatności - Lumen Nieruchomości (demo flyilo)",
     "Polityka prywatności biura nieruchomości Lumen w Gdańsku.",
     phead("Polityka prywatności", "Polityka prywatności", "<strong>Jak przetwarzamy dane</strong> osób, które kontaktują się z biurem Lumen przez stronę, telefon albo e-mail.") + POLITYKA)

for o in OFERTY:
    page(o["slug"], f"{o['t']} - {o['d']}, Gdańsk (demo flyilo)", f"{o['t']}: {o['m']} m², {pokoje(o["r"])}, {cena(o).rstrip(".")}. {o["opis"]}", offer_page(o), "biuro-oferty.html")

# Zakładka "Zamów tę stronę" na każdej stronie dema (stały element)
import runpy as _r; _r.run_path(str(pathlib.Path(__file__).resolve().parent.parent / "demo-wspolne/zamow.py"))

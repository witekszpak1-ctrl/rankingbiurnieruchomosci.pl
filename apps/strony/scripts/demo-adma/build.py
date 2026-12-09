#!/usr/bin/env python3
"""Buduje stronę ADMA Będzin (public/demo/adma.html + adma/oferty.html + adma/oferta-<id>.html).
Styl 3 (Konkret) w barwach logo ADMA: żółte światło latarni, ciemny brąz.

Użycie: python3 build.py [obrazy.json]
  obrazy.json - zdjęcia GPT (dom, salon) z flyilo-stan.sh "obrazy:adma:dom,salon"
  oferty-pelne.json - 8 ofert z adma.katowice.pl (pobrane przez flyilo-zrzuty.sh, oferta%2C<n>.html)
"""
import json, sys, pathlib, html, re

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT.parents[1] / "public/demo/adma.html"
img = json.loads(pathlib.Path(sys.argv[1]).read_text()) if len(sys.argv) > 1 else {}
img = img.get("obrazy", img)
OF = {}
SLUG = "adma"
NAZWA = "ADMA"


def svg(d, w=1.5):
    return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>'


I = {
    "X": svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    "ARROW": svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 1.6),
    "CHEV": svg('<path d="m9 6 6 6-6 6"/>', 1.8),
    "PIN": svg('<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'),
    "PHONE": svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
    "MAIL": svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
}
F = {
    "KEY": svg('<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>', 1.3),
    "SEARCH": svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', 1.3),
    "SHIELD": svg('<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>', 1.3),
    "MOUNT": svg('<path d="m3 20 6-10 4 6 3-4 5 8z"/><circle cx="17" cy="6" r="2"/>', 1.3),
}
ICO = {
    "dom": svg('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
    "klucz": F["KEY"], "szukaj": F["SEARCH"], "tarcza": F["SHIELD"],
    "budynek": svg('<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M10 21v-4h4v4"/>'),
    "wykres": svg('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'),
    "dyplom": svg('<circle cx="12" cy="9" r="5"/><path d="m9 13-2 8 5-3 5 3-2-8"/>'),
    "waga": svg('<path d="M12 3v18M5 7h14M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0zM8 21h8"/>'),
}


def esc(s):
    return html.escape(s, quote=True)


USLUGI = [
    ("dom", "Sprzedaż", "Mieszkania, domy, działki i kamienice, rynek pierwotny i wtórny."),
    ("szukaj", "Kupno", "Znajdziemy nieruchomość i sprawdzimy jej stan prawny."),
    ("klucz", "Wynajem", "Mieszkania, domy i lokale na wynajem."),
    ("budynek", "Komercyjne", "Lokale, obiekty i tereny handlowo-usługowe."),
    ("wykres", "Wyceny i doradztwo", "Szacunkowa wycena i rada przed decyzją."),
    ("tarcza", "Kredyt i dokumenty", "Pomoc w finansowaniu i kompletowaniu dokumentów."),
]
uslugi = "".join(f'<div class="chip">{ICO[i]}<span><b>{esc(t)}</b><small>{esc(x)}</small></span></div>' for i, t, x in USLUGI)

KARTY = [
    ("dyplom", "Licencja <em>pośrednika</em>", "Licencja nadana przez Federację Porozumienia Polskiego Rynku Nieruchomości i obowiązkowe ubezpieczenie OC.", "nr 22059", "licencja pośrednika"),
    ("klucz", "Oferty <em>na wyłączność</em>", "Wiele naszych ofert znajdziesz tylko u nas. Prowadzi je Adam, który zna każdą działkę i każdy dom.", "od 2009", "roku w Będzinie"),
    ("waga", "Umowy <em>zgodne z prawem</em>", "Wszystkie umowy pośrednictwa są zgodne z ustawą o prawach konsumenta. Szanujemy konkurencję i zasady etyki zawodowej.", "100%", "umów zgodnych z ustawą"),
]
karty = "".join(f'<article class="card"><span class="ic">{ICO[i]}</span><h3>{t}</h3><p>{esc(x)}</p><div class="num"><b>{esc(n)}</b><small>{esc(s)}</small></div></article>' for i, t, x, n, s in KARTY)

KROKI = [
    ("Rozmowa", "Dzwonisz albo zostawiasz numer. Mówisz, co chcesz sprzedać, kupić lub wynająć."),
    ("Stan prawny", "Sprawdzamy dokumenty nieruchomości. Jeśli coś trzeba uaktualnić, mówimy jak."),
    ("Oferta i prezentacje", "Publikujemy ogłoszenie na głównych portalach i pokazujemy nieruchomość kupującym."),
    ("Umowa i kredyt", "Pomagamy w negocjacjach, finansowaniu i przygotowaniu umowy u notariusza."),
]
kroki = "".join(f'<li class="step"><span class="k">0{i+1}</span><h3>{esc(t)}</h3><p>{esc(x)}</p></li>' for i, (t, x) in enumerate(KROKI))

# Wybrane oferty na stronie głównej: (id, tytuł, status, typ, cena)
WYB = [
    ("2", None, None, "Sprzedaż", None),
    ("10", None, None, "Sprzedaż", None),
    ("9", None, None, "Sprzedaż", None),
    ("4", None, None, "Sprzedaż", None),
    ("8", None, None, "Sprzedaż", None),
    ("11", None, None, "Sprzedaż", None),
]


def liczba(s):
    s = (s or "").replace("\xa0", "").replace(" ", "").replace("zł", "").replace("m2", "").replace("m²", "").replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return 0.0


def zl(v):
    return f"{round(v):,}".replace(",", " ") + " zł"


SUROWE = json.loads((ROOT / "oferty-pelne.json").read_text())
SUB = OUT.parent / "adma"


def _opis(linie):
    out = []
    for x in linie:
        x = x.replace("–", "-").replace("—", "-")
        if x.startswith(("Osoba prowadząca", "Codzienna aktualizacja")) or x.startswith("Oferta na wyłączność"):
            if "Oferta na wyłączność" in x and len(x) > 80:
                x = re.sub(r"^Oferta na wyłączność[^A-ZŁŚŻŹĆ]*", "", x)
            else:
                continue
        x = re.sub(r"\s*Codzienna aktualizacja[^.!]*[.!]*\s*$", "", x).strip()
        x = re.sub(r"\s*Codzienna aktualizacja naszych ofert na stronie:? www\.adma\.katowice\.pl\.?", "", x).strip()
        zd = re.split(r"(?<=[.!])\s+(?=[A-ZŁŚŻŹĆ])", x)
        for i in range(0, len(zd), 4):
            if zd[i:i + 4]:
                out.append(f"<p>{esc(' '.join(zd[i:i + 4]))}</p>")
    return "".join(out)


def _konw(k, o):
    d = o["szczegoly"]
    typ = f'{d.get("Typ nieruchomości", "")} na {"wynajem" if "wynaj" in d.get("Typ transakcji", "") else "sprzedaż"}'
    miejsce = (d.get("Miejscowość") or "").split(" ")[0]
    loc = ({"2": "Będzin, Grodziec", "10": "Będzin, Górki Małobądzkie", "9": "Wojkowice Kościelne"}.get(k)
           or {"Mierzęcice": "Toporowice, gm. Mierzęcice", "Psary": "Dąbie Chrobakowe, gm. Psary"}.get(miejsce) or "Będzin")
    sz = {
        "Symbol oferty": d.get("Id oferty", k),
        "Powierzchnia": d.get("Powierzchnia") or d.get("Powierzchnia użytkowa"),
        "Liczba pokoi": d.get("Liczba pokoi"),
        "Powierzchnia działki": d.get("Powierzchnia działki"),
        "Rok budowy": d.get("Rok budowy"),
        "Rodzaj": d.get("Typ nieruchomości"),
        "Typ działki": d.get("Typ działki"),
        "Wymiary działki": f'{d["Szerokość działki"]} x {d["Długość działki"]} m' if d.get("Szerokość działki") else None,
        "Ulica": d.get("Ulica"), "Piętro": ("parter" if d.get("Piętro") == "0" else d.get("Piętro")),
        "Typ kuchni": d.get("Typ kuchni"), "Piwnica": d.get("Piwnica"), "Materiał budowy": d.get("Materia budowy"),
        "Stan budynku": d.get("Stan budynku"), "Ogrodzenie": d.get("Ogrodzenie"), "Prąd": {"1": "tak", "0": "nie"}.get(d.get("Prąd", ""), None) if "Działka" in d.get("Typ nieruchomości", "") else None,
        "Region": "województwo śląskie",
    }
    cena = d.get("Cena", "").replace(" PLN", "")
    cena = f"{int(cena):,}".replace(",", " ") + " zł" if cena.isdigit() else ""
    return {"id": k, "typ": typ, "loc": loc, "cena": cena, "opis": _opis(o["opis"]),
            "szczegoly": {a: b for a, b in sz.items() if b}, "zdjecia": o["zdjecia"],
            "cena_m2": (o.get("cena_m2") or "").replace("²", "").replace(".", ",").strip() + " zł" if o.get("cena_m2") else "",
            "wylacznosc": any("na wyłączność" in x.lower() for x in o["opis"][:3])}


PELNE = {k: _konw(k, o) for k, o in SUROWE.items()}


TYTULY = {  # krótkie tytuły z pierwszych zdań ich opisów
    "2": "Kamienica z sześcioma lokalami w Grodźcu",
    "10": "3 pokoje z kominkiem, partycypacja TBS",
    "9": "Działki budowlane z warunkami zabudowy",
    "4": "Działki budowlane 950 m² w Toporowicach",
    "6": "Działka 909 m² z wodą i prądem",
    "7": "Działka 914 m² z widokiem",
    "8": "Działka budowlana w Dąbiu Chrobakowym",
    "11": "Działka budowlana 701 m² w Toporowicach",
}
STATUSY = {k: "Na wyłączność" for k, o in PELNE.items() if o["wylacznosc"]}


def tytul(o):
    if o["id"] in TYTULY:
        return TYTULY[o["id"]]
    """Tytuł oferty: pierwszy pogrubiony nagłówek z ich opisu, a gdy go nie ma - rodzaj i miejsce."""
    m = re.search(r"<strong>([^<]{12,90})</strong>", o["opis"])
    return (m.group(1).strip(" .") if m else f'{o["typ"]}, {o["loc"]}')


def cena_txt(o):
    c = (o["cena"] or "").replace("\xa0", " ").strip()
    if not c or liczba(c) < 10:
        return "Cena na zapytanie"
    return c + ("/mc" if "wynajem" in o["typ"] else "")


def foto(base, r=""):
    """Zdjęcia ADMA: pełne pod adresem z listy, miniatura z przedrostkiem thumb_."""
    return base.replace("/oferty/adma_", "/oferty/thumb_adma_") if r == "thumb" else base


def karta(oid, tyt=None, status=None, pref=""):
    o = PELNE[oid]
    d = o["szczegoly"]
    typ = "Wynajem" if "wynajem" in o["typ"] else "Sprzedaż"
    lista = OF.get(oid, {})
    status = status or STATUSY.get(oid) or (lista.get("flag") or "").capitalize() or None
    tyt = tyt or tytul(o)
    pok = d.get("Liczba pokoi")
    druga = ("Pokoje", pok) if pok else ("Rodzaj", d.get("Typ działki", d.get("Rodzaj", "-")).split("-")[0])
    ph = o["zdjecia"][0] if o["zdjecia"] else ""
    c = cena_txt(o)
    return (
        f'<a class="offer" data-typ="{"Działki" if "Działka" in o["typ"] else "Domy i mieszkania"}" href="{pref}oferta-{oid}.html"><div class="ph">'
        f'<img src="{esc(foto(ph))}" data-alt="{esc(foto(ph, "thumb"))}" alt="{esc(tyt)}" loading="lazy" referrerpolicy="no-referrer" width="880" height="605">'
        + (f'<span class="pill">{esc(status)}</span>' if status else "") +
        f'<span class="typ">{typ}</span></div><div class="bd"><h3>{esc(tyt)}</h3><p class="loc">{esc(o["loc"])}</p>'
        f'<div class="spec"><div><small>Metraż</small><b>{esc(d.get("Powierzchnia", "-"))}</b></div>'
        f'<div><small>{druga[0]}</small><b>{esc(druga[1])}</b></div><div class="pr"><small>Cena</small><b>{esc(c if len(c) < 16 else "zapytaj")}</b></div></div>'
        f'<div class="ft"><span class="lnk">Zobacz szczegóły {I["CHEV"]}</span><span>{esc(o["loc"].split(",")[0])}</span></div></div></a>'
    )


oferty = "".join(karta(oid, tyt, status, "adma/") for oid, tyt, status, typ, _ in WYB if oid in PELNE)

FAQ = [
    ('Jakie dokumenty są potrzebne do sprzedaży mieszkania spółdzielczego?', 'Najczęściej: <ul><li>podstawa nabycia (akt notarialny albo przydział ze spółdzielni)</li><li>aktualne zaświadczenie ze spółdzielni o prawie do lokalu i braku zadłużeń</li><li>odpis księgi wieczystej, jeśli jest założona</li><li>przy spadku: postanowienie sądu i zaświadczenie z urzędu skarbowego</li><li>zaświadczenie o wymeldowaniu lokatorów i dowody opłat za media</li></ul>'),
    ('A przy mieszkaniu z księgą wieczystą?', '<ul><li>akt notarialny sprzedaży lub darowizny</li><li>aktualny odpis księgi wieczystej</li><li>zaświadczenie od wspólnoty o braku zaległości</li><li>zaświadczenie o wymeldowaniu lokatorów i dowody opłat za media</li></ul>'),
    ('Co przygotować przy sprzedaży domu lub działki?', '<ul><li>akt notarialny i odpis księgi wieczystej</li><li>wypis z rejestru gruntów z mapą</li><li>zaświadczenie o przeznaczeniu działki w planie zagospodarowania</li><li>decyzję o podatku od nieruchomości</li><li>przy budowie lub remoncie: pozwolenia i dziennik budowy</li></ul>Gdy granice działki nie są oznaczone, skontaktujemy Cię z geodetą.'),
    ('Czy pomagacie w kredycie?', 'Tak. Zapewniamy pomoc kredytową przy zakupie nieruchomości i kompletujemy dokumenty potrzebne do umowy.'),
    ('Gdzie publikujecie ogłoszenia?', 'Na naszej stronie oraz na portalach, z którymi współpracujemy, m.in. Otodom, Gratka i Morizon. Współpracujemy też z innymi biurami pośrednictwa.'),
]
faq = "".join(f'<details{" open" if i == 0 else ""}><summary>{esc(q)}<i>+</i></summary><div class="ans">{a}</div></details>' for i, (q, a) in enumerate(FAQ))


def form(src, label="Proszę o telefon", btn="b-red", cel=True):
    h = (f'<form class="f" action="/api/lead" method="post"><input type="hidden" name="slug" value="{SLUG}"><input type="hidden" name="back" value="/s/{SLUG}">'
         f'<input type="hidden" name="source" value="{src}"><input class="hp" tabindex="-1" autocomplete="off" name="website" aria-hidden="true">')
    if cel:
        h += (f'<label class="fld"><span>Czego szukasz?</span><select name="message"><option>Chcę kupić</option><option>Chcę sprzedać</option>'
              f'<option>Chcę wynająć mieszkanie</option><option>Mam nieruchomość do wynajęcia</option><option>Szukam na zamówienie</option></select></label>')
    h += (f'<div class="row2"><label class="fld"><span>Imię</span><input name="name" autocomplete="name" maxlength="120" placeholder="Anna"></label>'
          f'<label class="fld"><span>Telefon</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="40" placeholder="600 100 200"></label></div>'
          f'<button class="b {btn} b-full" type="submit">{label} {I["ARROW"]}</button></form>'
          f'<p class="rodo">Wysyłając formularz, zgadzasz się na kontakt w sprawie zapytania. Administratorem danych jest ADMA Biuro Pośrednictwa Nieruchomościami, szczegóły w <a href="/s/{SLUG}/polityka-prywatnosci">polityce prywatności</a>.</p>')
    return h


s = (ROOT / "szablon.html").read_text()
rep = {
    "HERO": img.get("dom") or "", "WNETRZE": img.get("salon") or "",
    "USLUGI": uslugi, "KARTY": karty, "KROKI": kroki, "OFERTY": oferty, "FAQ": faq,
    "FORM_HERO": form("hero"), "FORM_TALK": form("talk", label="Oddzwońcie do mnie", cel=False),
}
rep.update({f"I_{k}": v for k, v in I.items()})
rep.update({f"F_{k}": v for k, v in F.items()})
for k, v in rep.items():
    s = s.replace("{{" + k + "}}", v)
assert "{{" not in s, s[s.find("{{"):s.find("{{") + 40]
OUT.write_text(s)
print(OUT, len(s), "ofert:", oferty.count('class="offer"'))


# ---------- Podstrony: lista ofert i strona każdej oferty (bez linków zewnętrznych) ----------
glowa, reszta = s.split('<main id="top">', 1)
stopka = reszta.split("</main>", 1)[1]


def powloka(x):
    x = re.sub(r'href="#(?!formularz)([\w-]*)"', lambda m: f'href="../adma.html#{m.group(1) or "top"}"', x)
    return x


glowa_s, stopka_s = powloka(glowa), powloka(stopka)
glowa_s = glowa_s.replace('href="adma/', 'href="').replace("url(fonts/", "url(../fonts/")
glowa_s = glowa_s.replace('href="fonts/', 'href="../fonts/')
glowa_s = re.sub(r'<link rel="preload" as="image"[^>]*>', "", glowa_s)


def strona(tytul_strony, opis, tresc, plik):
    h = re.sub(r"<title>.*?</title>", f"<title>{esc(tytul_strony)}</title>", glowa_s, count=1, flags=re.S)
    h = re.sub(r'<meta name="description" content="[^"]*"', f'<meta name="description" content="{esc(opis)}"', h, count=1)
    (SUB / plik).write_text(h + '<main id="top">' + tresc + "</main>" + stopka_s)


def opis_html(raw):
    raw = raw.replace("<strong><br>", "<br><strong>").replace("<br></strong>", "</strong><br>")
    out = []
    for kaw in re.split(r"<br>", raw):
        k = kaw.strip()
        if not k or k in ("<strong></strong>",):
            continue
        if re.fullmatch(r"<strong>[^<]{3,120}</strong>:?", k):
            out.append(f"<h3>{k[8:].split('</strong>')[0].strip(' :')}</h3>")
        elif k.startswith(("<ul", "<ol", "<p", "<h3")):
            out.append(k)
        else:
            out.append(f"<p>{k}</p>")
    return "".join(out)


SUB.mkdir(exist_ok=True)
POMIN = {"Symbol oferty", "Standard", "Pomieszczenia"}
kolejnosc = [oid for oid, *_ in WYB if oid in PELNE] + [k for k in PELNE if k not in {w[0] for w in WYB}]
for oid in kolejnosc:
    o = PELNE[oid]
    d = o["szczegoly"]
    tyt = next((t for i, t, *_ in WYB if i == oid), None) or tytul(o)
    words = tyt.split()
    h1 = " ".join(words[:-2]) + (" <em>" + " ".join(words[-2:]) + "</em>" if len(words) > 3 else "")
    zd = o["zdjecia"]
    gal = "".join(
        f'<button class="{"t" if i else ""}" data-i="{i}" aria-label="Powiększ zdjęcie {i + 1}"><img src="{esc(foto(z))}" data-alt="{esc(foto(z, "thumb"))}" alt="{esc(tyt)} - zdjęcie {i + 1}" referrerpolicy="no-referrer"{"" if i == 0 else " loading=\"lazy\""} width="880" height="550">'
        + (f'<span class="all">Wszystkie zdjęcia ({len(zd)})</span>' if i == 0 and len(zd) > 1 else "") + "</button>"
        for i, z in enumerate(zd[:5])
    )
    kv = [("Metraż", d.get("Powierzchnia")), ("Pokoje", d.get("Liczba pokoi")),
          ("Działka", d.get("Powierzchnia działki")) if d.get("Powierzchnia działki") else ("Piętro", d.get("Piętro")),
          ("Rok budowy", d.get("Rok budowy"))]
    kv_h = "".join(f'<div><small>{k}</small><b>{esc(v)}</b></div>' for k, v in kv if v)
    det = "".join(f"<div><dt>{esc(k)}</dt><dd>{esc(v)}</dd></div>" for k, v in d.items() if v and k not in POMIN and len(v) < 60)
    c = cena_txt(o)
    m2 = o.get("cena_m2", "").replace(" zł", "")
    sym = d.get("Symbol oferty", "")
    inne = [k for k in kolejnosc if k != oid and ("wynajem" in PELNE[k]["typ"]) == ("wynajem" in o["typ"])][:3]
    formularz = form(f"oferta-{oid}", label="Umów oglądanie", cel=False).replace(
        '<input type="hidden" name="source"', f'<input type="hidden" name="message" value="Pytanie o ofertę {esc(sym)}: {esc(tyt)}"><input type="hidden" name="source"', 1)
    tresc = (
        f'<section class="op-head"><div class="w"><nav class="crumbs" aria-label="Ścieżka"><a href="../adma.html">Strona główna</a><span>/</span><a href="oferty.html">Oferty</a><span>/</span><span>{esc(tyt)}</span></nav>'
        f'<span class="eb">{esc(o["typ"])} · {esc(o["loc"])}</span><h1>{h1}</h1></div></section>'
        f'<section style="padding:0"><div class="w"><div class="gal">{gal}</div></div></section>'
        f'<section style="padding-top:0"><div class="w op-grid"><div class="op-main"><div class="kv">{kv_h}</div>'
        f'<h2 class="h2">Opis <em>oferty</em></h2><div class="opis">{opis_html(o["opis"])}</div>'
        f'<h2 class="h2">Szczegóły</h2><dl class="det">{det}</dl></div>'
        f'<aside class="side" id="formularz"><div class="cena">{esc(c)}</div>' + (f'<div class="m2">{esc(m2)} za m²</div>' if m2 and liczba(c) > 10 else "") +
        f'<div class="sym">Symbol oferty: {esc(sym)}</div><h3 style="font-size:26px;margin-bottom:16px">Chcesz <em style="color:var(--red)">zobaczyć?</em></h3>{formularz}'
        f'<div class="ag">{I["PHONE"]}<span>Adam, prowadzi ofertę<br><a href="tel:+48509600222">509 600 222</a></span></div></aside></div></section>'
        + (f'<section class="offers"><div class="w"><span class="eb">Zobacz też</span><h2 class="h2">Podobne <em>oferty</em></h2><div class="olist">{"".join(karta(k) for k in inne)}</div></div></section>' if inne else "")
        + '<div class="lb" id="lb" role="dialog" aria-label="Zdjęcia oferty"><button class="lx" aria-label="Zamknij">&times;</button><button class="lp" aria-label="Poprzednie">&lsaquo;</button><img alt=""><button class="ln" aria-label="Następne">&rsaquo;</button><div class="lc"></div></div>'
        + '<script>(function(){var Z=' + json.dumps([foto(z) for z in zd]) + ',i=0,lb=document.getElementById("lb"),im=lb.querySelector("img"),lc=lb.querySelector(".lc");'
        'function sh(n){i=(n+Z.length)%Z.length;im.src=Z[i];im.referrerPolicy="no-referrer";lc.textContent=(i+1)+" / "+Z.length}'
        'document.querySelectorAll(".gal button").forEach(function(b){b.addEventListener("click",function(){sh(+b.dataset.i);lb.classList.add("open");document.body.style.overflow="hidden"})});'
        'function cl(){lb.classList.remove("open");document.body.style.overflow=""}'
        'lb.querySelector(".lx").onclick=cl;lb.querySelector(".lp").onclick=function(){sh(i-1)};lb.querySelector(".ln").onclick=function(){sh(i+1)};'
        'lb.addEventListener("click",function(e){if(e.target===lb)cl()});addEventListener("keydown",function(e){if(!lb.classList.contains("open"))return;if(e.key==="Escape")cl();if(e.key==="ArrowLeft")sh(i-1);if(e.key==="ArrowRight")sh(i+1)});'
        'var x0;lb.addEventListener("touchstart",function(e){x0=e.touches[0].clientX},{passive:true});lb.addEventListener("touchend",function(e){var dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>40)sh(i+(dx<0?1:-1))})})();</script>'
    )
    strona(f"{tyt} - {o['loc']} | ADMA Będzin", f"{o['typ']}, {o['loc']}. {c}. Zobacz zdjęcia i opis, umów oglądanie z biurem ADMA.", tresc, f"oferta-{oid}.html")

wszystkie = "".join(karta(k) for k in kolejnosc)
lista = (
    '<section class="op-head offers" style="padding-bottom:96px"><div class="w"><nav class="crumbs" aria-label="Ścieżka"><a href="../adma.html">Strona główna</a><span>/</span><span>Oferty</span></nav>'
    f'<span class="eb">Oferty biura</span><h1>Wszystkie <em>aktualne oferty</em></h1><p class="lead">Działki budowlane, kamienica i mieszkanie w Będzinie i okolicy. {len(kolejnosc)} ofert, większość na wyłączność.</p>'
    '<div class="tabs" role="group" aria-label="Filtr ofert"><button aria-pressed="true" data-f="">Wszystkie</button><button aria-pressed="false" data-f="Działki">Działki</button><button aria-pressed="false" data-f="Domy i mieszkania">Domy i mieszkania</button></div>'
    f'<div class="olist all">{wszystkie}</div></div></section>'
    '<script>document.querySelectorAll(".tabs button").forEach(function(b){b.addEventListener("click",function(){document.querySelectorAll(".tabs button").forEach(function(x){x.setAttribute("aria-pressed",x===b)});'
    'document.querySelectorAll(".olist.all .offer").forEach(function(o){o.hidden=!!b.dataset.f&&o.dataset.typ!==b.dataset.f})})})</script>'
)
strona("Oferty - ADMA Będzin", "Aktualne oferty biura ADMA: działki budowlane, kamienica i mieszkanie w Będzinie i okolicy.", lista, "oferty.html")
print("podstrony:", len(list(SUB.glob("*.html"))))
zew = [m for f in SUB.glob("*.html") for m in re.findall(r'<a [^>]*href="(https?://[^"]+)"', f.read_text())] + re.findall(r'<a [^>]*href="(https?://[^"]+)"', s)
assert not zew, f"linki zewnętrzne: {zew[:5]}"

# Zakładka "Zamów tę stronę" na każdej stronie dema (stały element)
import runpy as _r; _r.run_path(str(pathlib.Path(__file__).resolve().parent.parent / "demo-wspolne/lcp.py"))
import runpy as _r; _r.run_path(str(pathlib.Path(__file__).resolve().parent.parent / "demo-wspolne/zamow.py"))

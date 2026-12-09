#!/usr/bin/env python3
"""Buduje ręcznie dopracowaną stronę REALNET (public/demo/realnet.html) z szablonu.

Użycie: python3 build.py obrazy.json oferty.json
  obrazy.json - adresy zdjęć GPT (uzdrowisko, ponidzie) z flyilo-stan.sh "obrazy:<slug>:..."
  oferty.json - oferty z ich strony (tytuł, link, zdjęcie, cena, miejscowość, powierzchnia)
"""
import json, sys, pathlib, html, re

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "podglad-styl2.html"  # styl 2 (PR 113) tylko do biblioteki; strona realnet.html = demo-realnet4
img = json.loads(pathlib.Path(sys.argv[1]).read_text()) if len(sys.argv) > 1 else {}
img = img.get("obrazy", img)
OF = json.loads(pathlib.Path(sys.argv[2]).read_text()) if len(sys.argv) > 2 else json.loads((ROOT / "oferty.json").read_text())


def svg(d, w=2):
    return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>'


I = {
    "PHONE": svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
    "MENU": svg('<path d="M4 8h16M4 16h16"/>', 2.2),
    "X": svg('<path d="M6 6l12 12M18 6 6 18"/>', 2.2),
    "ARROW": svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 2.2),
    "CHECK": svg('<path d="M4 12.5l5 5L20 6.5"/>', 2.6),
    "MAIL": svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
    "PIN": svg('<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'),
    "CLOCK": svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    "AREA": svg('<path d="M4 4h6M4 4v6M20 20h-6M20 20v-6M4 4l6 6M20 20l-6-6"/>'),
}
ICO = {
    "dom": svg('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
    "szukaj": svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
    "klucz": svg('<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>'),
    "glosnik": svg('<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>'),
    "umowa": svg('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 14l2.5 2.5L16 11"/>'),
    "kredyt": svg('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>'),
}
# Dach z logo REALNET (czerwony kontur z okienkiem)
ROOF = ('<svg viewBox="0 0 112 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true">'
        '<path d="M6 15 56 2l50 13"/><rect x="66" y="6" width="6" height="6" fill="currentColor" stroke="none"/></svg>')


def esc(s):
    return html.escape(s, quote=True)


USLUGI = [
    ("dom", "Sprzedaż nieruchomości", "Przygotujemy i opublikujemy ofertę Twojego domu, mieszkania, działki lub lokalu. Pomożemy przygotować nieruchomość do sprzedaży."),
    ("szukaj", "Pomoc w zakupie", "Dobierzemy oferty do Twoich potrzeb i budżetu. Pokażemy nieruchomości i przeprowadzimy Cię przez zakup."),
    ("klucz", "Wynajem i zamiana", "Pośredniczymy przy wynajmie i zamianie nieruchomości, także lokali biurowych, handlowych i usługowych."),
    ("glosnik", "Szeroka promocja", "Ogłoszenie trafia na duże portale i do serwisów regionalnych, z których korzystają kupujący z Ponidzia."),
    ("umowa", "Dokumenty i formalności", "Pomagamy skompletować dokumenty i współpracujemy z doświadczonymi notariuszami i prawnikami."),
    ("kredyt", "Kredyt na zakup", "Współpracujemy z doradcami kredytowymi, którzy pomogą sfinansować zakup nieruchomości."),
]
uslugi = "".join(f'<li><span class="ico">{ICO[i]}</span><h3>{esc(t)}</h3><p>{esc(x)}</p></li>' for i, t, x in USLUGI)

KROKI = [
    ("Rozmowa", "Dzwonisz albo zostawiasz numer. Ustalamy, czego potrzebujesz: sprzedaży, zakupu, wynajmu czy zamiany."),
    ("Przygotowanie oferty", "Oglądamy nieruchomość, kompletujemy dokumenty i starannie przygotowujemy ogłoszenie."),
    ("Promocja i prezentacje", "Publikujemy ofertę na dużych portalach i w serwisach regionalnych, potem pokazujemy ją zainteresowanym."),
    ("Umowa u notariusza", "Prowadzimy rozmowy aż do podpisania umowy. Prowizja należy się dopiero po transakcji."),
]
kroki = "".join(f'<li class="step" style="list-style:none"><span class="k">0{i+1}</span><h3>{esc(t)}</h3><p>{esc(x)}</p></li>' for i, (t, x) in enumerate(KROKI))


def rodzaj(t):
    t = t.lower()
    if t.startswith("mieszkanie"): return "mieszkania"
    if "lokal" in t: return "lokale"
    if "dzia" in t[:12]: return "dzialki"
    return "domy"


def krotki(t):
    t = re.sub(r"\s+", " ", t).strip().rstrip(",. ")
    return t if len(t) <= 78 else t[:76].rsplit(" ", 1)[0] + "…"


# Wybór ofert do strony: po kilka z każdego rodzaju (pełna lista zostaje na ich stronie)
WYBOR = ["603l_", "607l_", "614l_", "597l_", "617l_", "613l_", "609l_", "606l_", "610l_", "611l_", "586l_", "593l_"]
wyb = [o for k in WYBOR for o in OF if o.get("img") and k in o["img"]]
N = len(OF)
cnt = {}
for o in OF:
    cnt[rodzaj(o["t"])] = cnt.get(rodzaj(o["t"]), 0) + 1
TABY = [("all", "Wszystkie", N), ("domy", "Domy", cnt.get("domy", 0)), ("dzialki", "Działki", cnt.get("dzialki", 0)),
        ("mieszkania", "Mieszkania", cnt.get("mieszkania", 0)), ("lokale", "Lokale", cnt.get("lokale", 0))]
tabs = "".join(f'<button type="button" data-k="{k}" aria-pressed="{"true" if k == "all" else "false"}">{n} <span>{c}</span></button>' for k, n, c in TABY if c)

oferty = ""
for o in wyb:
    k = rodzaj(o["t"])
    najem = "zł" in (o.get("cena") or "") and int(re.sub(r"\D", "", o["cena"]) or 0) < 20000
    pow_ = (o.get("pow") or "").replace(" m", " m²").replace(".", ",")
    oferty += (
        f'<a class="offer" data-k="{k}" href="{esc(o["u"])}" target="_blank" rel="noopener">'
        f'<div class="ph"><img src="{esc(o["img"])}" alt="{esc(krotki(o["t"]))}" loading="lazy" referrerpolicy="no-referrer" width="800" height="550">'
        f'<span class="tag">{"Wynajem" if najem else "Sprzedaż"}</span><span class="price">{esc(o["cena"])}{" / mc" if najem else ""}</span></div>'
        f'<div class="bd"><h3>{esc(krotki(o["t"]))}</h3>'
        f'<div class="meta"><span>{I["PIN"]}{esc(o.get("miasto") or "Busko-Zdrój")}</span><span>{I["AREA"]}{esc(pow_)}</span></div>'
        f'<span class="go">Szczegóły oferty <i>{I["ARROW"]}</i></span></div></a>'
    )

ZONES = ["Busko-Zdrój", "Solec-Zdrój", "Nowy Korczyn", "Pacanów", "Stopnica", "Wiślica", "Gnojno", "Tuczępy", "Chmielnik",
         "Pińczów", "Jędrzejów", "Staszów", "Kazimierza Wielka"]
zones = "".join(f'<span class="rv{" main" if i == 0 else ""}">{I["PIN"]}{z}</span>' for i, z in enumerate(ZONES))

FAQ = [
    ("Ile kosztuje współpraca z biurem?", "Nie pobieramy żadnych opłat z góry. Prowizja należy się tylko wtedy, gdy transakcja zostanie sfinalizowana. Jej wysokość podamy w rozmowie."),
    ("Gdzie pojawi się ogłoszenie mojej nieruchomości?", "Na dużych portalach, takich jak Otodom, Gratka, Allegro, nieruchomosci-online.pl, Morizon i Adresowo, a także na portalach regionalnych: busko.com.pl, pinczow24.pl, kazimierza24.pl, jedrzejow.info, staszow24.pl, chmielnik24.pl i w Ponidzie.TV."),
    ("Czy pomożecie w przygotowaniu dokumentów?", "Tak. Pomagamy skompletować dokumenty potrzebne do transakcji i współpracujemy z notariuszami oraz prawnikami. Jakie dokumenty będą potrzebne, zależy od rodzaju nieruchomości."),
    ("Na jakim obszarze działacie?", "Głównie w Busku-Zdroju i powiecie buskim (m.in. Gnojno, Nowy Korczyn, Pacanów, Solec-Zdrój, Stopnica, Tuczępy, Wiślica) oraz w powiatach pińczowskim, jędrzejowskim, staszowskim i kazimierskim."),
    ("Czy mogę przyjść do biura bez umawiania?", "Biuro jest przy ul. Batorego 4, naprzeciwko Banku Spółdzielczego. Pracujemy codziennie, ale dla pewności umów wizytę pod numerem 600 785 785."),
]
faq = "".join(f'<details{" open" if i == 0 else ""}><summary>{esc(q)}<i>+</i></summary><p>{esc(a)}</p></details>' for i, (q, a) in enumerate(FAQ))

SLUG = "biuro-nieruchomosci-realnet-marek-ciszew"


def form(src, msg=False, mail=False, label="Proszę o telefon", btn="b-or"):
    h = (f'<form class="f" action="/api/lead" method="post"><input type="hidden" name="slug" value="{SLUG}"><input type="hidden" name="back" value="/s/{SLUG}">'
         f'<input type="hidden" name="source" value="{src}"><input class="hp" tabindex="-1" autocomplete="off" name="website" aria-hidden="true">'
         f'<div><label for="{src}-name">Imię</label><input id="{src}-name" name="name" autocomplete="name" maxlength="120" placeholder="Jak się do Ciebie zwracać?"></div>'
         f'<div><label for="{src}-phone">Telefon</label><input id="{src}-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="40" placeholder="np. 600 100 200"></div>')
    if mail:
        h += f'<div><label for="{src}-email">E-mail</label><input id="{src}-email" name="email" type="email" autocomplete="email" maxlength="160" placeholder="adres@email.pl"></div>'
    if msg:
        h += f'<div><label for="{src}-msg">Wiadomość</label><textarea id="{src}-msg" name="message" maxlength="2000" placeholder="Napisz kilka słów o swojej sprawie"></textarea></div>'
    h += (f'<button class="b {btn} b-full" type="submit">{label}<i>{I["ARROW"]}</i></button></form>'
          f'<p class="rodo">Wysyłając formularz, zgadzasz się na kontakt w sprawie zapytania. Administratorem danych jest Biuro Nieruchomości REALNET, szczegóły w <a href="/s/{SLUG}/polityka-prywatnosci">polityce prywatności</a>.</p>')
    return h


s = (ROOT / "szablon.html").read_text()
rep = {
    "HERO": img.get("uzdrowisko") or "", "ONAS": img.get("ponidzie") or img.get("dom_nowy") or "",
    "USLUGI": uslugi, "KROKI": kroki, "OFERTY": oferty, "TABS": tabs, "FAQ": faq, "ZONES": zones, "N": str(N), "ROOF": ROOF,
    "FORM_HERO": form("hero"), "FORM_MOBILE": form("mobile"), "FORM_TALK": form("talk", label="Oddzwońcie do mnie", btn="b-ink"),
    "FORM_KONTAKT": form("kontakt", msg=True, mail=True, label="Wyślij wiadomość"),
}
rep.update({f"I_{k}": v for k, v in I.items()})
for k, v in rep.items():
    s = s.replace("{{" + k + "}}", v)
assert "{{" not in s, s[s.find("{{"):s.find("{{") + 40]
OUT.write_text(s)
print(OUT, len(s), "ofert:", len(wyb), "z", N)

# Zakładka "Zamów tę stronę" na każdej stronie dema (stały element)
import runpy as _r; _r.run_path(str(pathlib.Path(__file__).resolve().parent.parent / "demo-wspolne/zamow.py"))

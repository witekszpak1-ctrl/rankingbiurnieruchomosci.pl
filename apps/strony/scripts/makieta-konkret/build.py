#!/usr/bin/env python3
"""Buduje stronę Biura Konkret (public/makiety/konkret.html) z szablonu.

Użycie: python3 build.py obrazy.json oferty.json
  obrazy.json - zdjęcia GPT (beskidy, kamienica) z flyilo-stan.sh "obrazy:domy-2:beskidy,kamienica"
  oferty.json - oferty z ich strony (biurokonkret.com/oferty)
"""
import json, sys, pathlib, html, re

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT.parents[1] / "public/makiety/konkret.html"
img = json.loads(pathlib.Path(sys.argv[1]).read_text()) if len(sys.argv) > 1 else {}
img = img.get("obrazy", img)
OF = {o["id"]: o for o in json.loads(pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "oferty.json").read_text())}
SLUG = "domy-2"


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
    ("dom", "Sprzedaż", "Mieszkania, domy, działki, lokale, hale i kamienice."),
    ("klucz", "Wynajem", "Znajdujemy najemców dla mieszkań, domów, lokali i hal."),
    ("tarcza", "Najem okazjonalny", "Umowa, która lepiej chroni właściciela."),
    ("szukaj", "Na zamówienie", "Opisz, czego szukasz, a znajdziemy to dla Ciebie."),
    ("budynek", "Zarządzanie", "Licencja zarządcy, zadbamy o Twoją nieruchomość."),
    ("wykres", "Doradztwo", "Certyfikowany doradca rynku nieruchomości."),
]
uslugi = "".join(f'<div class="chip">{ICO[i]}<span><b>{esc(t)}</b><small>{esc(x)}</small></span></div>' for i, t, x in USLUGI)

KARTY = [
    ("dyplom", "Agnieszka <em>Kowalska</em>", "Prowadzi biuro. Pośrednik w obrocie nieruchomościami, zarządca nieruchomości i certyfikowany doradca rynku nieruchomości.", "nr 2657", "licencja pośrednika"),
    ("waga", "Zadania <em>szczególne</em>", "Zarządca sądowy (przymusowy) i kurator spadków nieobjętych. Sprawy, przy których potrzebne jest zaufanie sądu.", "nr 292", "zarządca sądowy"),
    ("klucz", "Jakub <em>Waluś</em>", "Licencjonowany pośrednik w obrocie nieruchomościami. Oglądania, prezentacje i prowadzenie transakcji.", "nr 29397", "licencja pośrednika"),
]
karty = "".join(f'<article class="card"><span class="ic">{ICO[i]}</span><h3>{t}</h3><p>{esc(x)}</p><div class="num"><b>{esc(n)}</b><small>{esc(s)}</small></div></article>' for i, t, x, n, s in KARTY)

KROKI = [
    ("Rozmowa", "Dzwonisz albo zostawiasz numer. Mówisz, co chcesz sprzedać, wynająć lub kupić."),
    ("Oględziny", "Poznajemy nieruchomość albo Twoje oczekiwania i ustalamy zasady współpracy."),
    ("Oferta i prezentacje", "Przygotowujemy ogłoszenie ze zdjęciami i pokazujemy nieruchomość zainteresowanym."),
    ("Umowa", "Wspieramy Cię w negocjacjach i przy podpisaniu umowy sprzedaży lub najmu."),
]
kroki = "".join(f'<li class="step"><span class="k">0{i+1}</span><h3>{esc(t)}</h3><p>{esc(x)}</p></li>' for i, (t, x) in enumerate(KROKI))

# Wybrane oferty: (id, tytuł, status, typ, cena) - ceny z ich strony; rezerwacje bez ceny
WYB = [
    ("1145783", "Nowe 2 pokoje przy Sukienniczej 7", "Na wyłączność", "Sprzedaż", None),
    ("1147327", "3 pokoje, salon od południa", "Na wyłączność", "Sprzedaż", None),
    ("1151698", "Kawalerka z widokiem na Szyndzielnię", "Nowa oferta", "Wynajem", None),
    ("1151672", "3 pokoje z garażem i miejscem postojowym", "Nowa oferta", "Wynajem", None),
    ("1150004", "Dom z ogrodem i widokiem na góry", "Nowa oferta", "Wynajem", None),
    ("1146769", "3 pokoje z balkonem, os. Kopernika", None, "Sprzedaż", None),
]


def liczba(s):
    s = (s or "").replace("\xa0", "").replace(" ", "").replace("zł", "").replace("m2", "").replace("m²", "").replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return 0.0


def zl(v):
    return f"{round(v):,}".replace(",", " ") + " zł"


oferty = ""
for oid, tyt, status, typ, _ in WYB:
    o = OF.get(oid)
    if not o:
        continue
    p = o["props"]
    pw, cm = liczba(p.get("Powierzchnia")), liczba(p.get("Cena za m2"))
    cena = zl(round(pw * cm / 100) * 100 if typ == "Sprzedaż" and pw * cm > 1000 else pw * cm) if pw * cm > 100 else "zapytaj"
    if typ == "Wynajem" and pw * cm > 100:
        cena = zl(round(pw * cm / 50) * 50) + "/mc"
    big = o["img"].replace("_411_290_0_1_1", "_880_450_1_1_1")
    pok = (p.get("Pokoje") or "").replace(" pokoje", "").replace(" pokoi", "").replace(" pokój", "")
    oferty += (
        f'<a class="offer" href="{esc(o["u"])}" target="_blank" rel="noopener"><div class="ph">'
        f'<img src="{esc(big)}" data-alt="{esc(o["img"])}" onerror="this.onerror=null;this.src=this.dataset.alt" alt="{esc(tyt)}" loading="lazy" referrerpolicy="no-referrer" width="880" height="605">'
        + (f'<span class="pill">{esc(status)}</span>' if status else "") +
        f'<span class="typ">{typ}</span></div><div class="bd"><h3>{esc(tyt)}</h3><p class="loc">{esc(o["loc"] or "Bielsko-Biała")}</p>'
        f'<div class="spec"><div><small>Metraż</small><b>{esc(p.get("Powierzchnia", "").replace(chr(160), " ").replace("m2", "m²"))}</b></div>'
        f'<div><small>Pokoje</small><b>{esc(pok or "-")}</b></div><div class="pr"><small>Cena</small><b>{esc(cena)}</b></div></div>'
        f'<div class="ft"><span class="lnk">Zobacz szczegóły {I["CHEV"]}</span><span>{esc((o["loc"] or "").split(",")[0])}</span></div></div></a>'
    )

FAQ = [
    ("Ile kosztuje usługa pośrednictwa?", "Wynagrodzenie zależy od rodzaju nieruchomości i zakresu współpracy. Szczegóły podamy w rozmowie, zanim podpiszesz umowę."),
    ("Czy pomagacie w najmie okazjonalnym?", "Tak. Wiele naszych ofert wynajmu to najem okazjonalny. Wyjaśnimy, jakie dokumenty są potrzebne i jak przebiega taka umowa."),
    ("Czy możecie znaleźć dla mnie konkretną nieruchomość?", "Tak, szukamy nieruchomości na indywidualne zamówienie. Wystarczy, że opiszesz, czego potrzebujesz."),
    ("Na jakim terenie działacie?", "Głównie w Bielsku-Białej i powiecie bielskim, a także w okolicznych miejscowościach, np. w Kozach, Jasienicy, Czernichowie czy Cieszynie."),
    ("Jak szybko sprzedam lub wynajmę nieruchomość?", "To zależy od lokalizacji, stanu nieruchomości i ceny. Po oględzinach powiemy, czego realnie można się spodziewać."),
]
faq = "".join(f'<details{" open" if i == 0 else ""}><summary>{esc(q)}<i>+</i></summary><p>{esc(a)}</p></details>' for i, (q, a) in enumerate(FAQ))


def form(src, label="Proszę o telefon", btn="b-red", cel=True):
    h = (f'<form class="f" action="/api/lead" method="post"><input type="hidden" name="slug" value="{SLUG}"><input type="hidden" name="back" value="/s/{SLUG}">'
         f'<input type="hidden" name="source" value="{src}"><input class="hp" tabindex="-1" autocomplete="off" name="website" aria-hidden="true">')
    if cel:
        h += (f'<label class="fld"><span>Czego szukasz?</span><select name="message"><option>Chcę kupić</option><option>Chcę sprzedać</option>'
              f'<option>Chcę wynająć mieszkanie</option><option>Mam nieruchomość do wynajęcia</option><option>Szukam na zamówienie</option></select></label>')
    h += (f'<div class="row2"><label class="fld"><span>Imię</span><input name="name" autocomplete="name" maxlength="120" placeholder="Anna"></label>'
          f'<label class="fld"><span>Telefon</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="40" placeholder="600 100 200"></label></div>'
          f'<button class="b {btn} b-full" type="submit">{label} {I["ARROW"]}</button></form>'
          f'<p class="rodo">Wysyłając formularz, zgadzasz się na kontakt w sprawie zapytania. Administratorem danych jest Biuro Konkret, szczegóły w <a href="/s/{SLUG}/polityka-prywatnosci">polityce prywatności</a>.</p>')
    return h


s = (ROOT / "szablon.html").read_text()
rep = {
    "HERO": img.get("beskidy") or "", "WNETRZE": img.get("kamienica") or "",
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

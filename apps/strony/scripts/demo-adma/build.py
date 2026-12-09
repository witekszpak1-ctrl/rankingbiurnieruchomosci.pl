#!/usr/bin/env python3
"""Demo ADMA, Będzin - styl v2 (demo-wspolne/styl2.py, Witek 9.12.2026).
Kolory z marki: żółte światło latarni z logo #f2d23c, ciemny brąz, białe menu (logo na jasnym).
Oferty z adma.katowice.pl (oferty-pelne.json), zdjęcia skopiowane na nasz serwer (flyilo-stan kopiuj:adma) -> zdjecia.json.
"""
import ast, json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / "demo-wspolne"))
import styl2

SLUG = "adma"
Z = f"/api/zdjecia/{SLUG}/"
SUROWE = json.loads((ROOT / "oferty-pelne.json").read_text())
FOTO = json.loads((ROOT / "zdjecia.json").read_text())
lit = lambda x: ast.literal_eval(x) if isinstance(x, str) else x

TYTULY = {"2": "Kamienica z sześcioma lokalami w Grodźcu", "10": "3 pokoje z kominkiem, partycypacja TBS",
          "9": "Działki budowlane z warunkami zabudowy", "4": "Działki budowlane 950 m² w Toporowicach",
          "6": "Działka 909 m² z wodą i prądem", "7": "Działka 914 m² z widokiem",
          "8": "Działka budowlana w Dąbiu Chrobakowym", "11": "Działka budowlana 701 m² w Toporowicach"}
MIEJSCE = {"2": "Będzin, Grodziec", "10": "Będzin, Górki Małobądzkie", "9": "Wojkowice Kościelne"}


def opis(linie):
    out = []
    for x in lit(linie):
        x = x.replace("–", "-").replace("—", "-").replace("„", '"').replace("”", '"')
        if x.startswith(("Osoba prowadząca", "Codzienna aktualizacja")) or (x.startswith("Oferta na wyłączność") and len(x) < 80):
            continue
        x = re.sub(r"\s*Codzienna aktualizacja.*$", "", x).strip()
        zd = re.split(r"(?<=[.!])\s+(?=[A-ZŁŚŻŹĆ])", x)
        out += [" ".join(zd[i:i + 4]) for i in range(0, len(zd), 4)]
    return [x for x in out if x][:8]


OF = []
for k in ["2", "10", "9", "4", "8", "11", "6", "7"]:
    o = SUROWE[k]
    d = lit(o["szczegoly"])
    zd = [FOTO[u] for u in lit(o["zdjecia"])[:4] if u in FOTO]
    if not zd:
        continue
    rodz = d.get("Typ nieruchomości", "")
    miejsce = MIEJSCE.get(k) or {"Mierzęcice": "Toporowice, gm. Mierzęcice", "Psary": "Dąbie Chrobakowe, gm. Psary"}.get((d.get("Miejscowość") or "").split(" ")[0], "Będzin")
    c = d.get("Cena", "").replace(" PLN", "")
    cena = f"{int(c):,}".replace(",", " ") + " zł" if c.isdigit() else "Cena na zapytanie"
    pow_ = d.get("Powierzchnia") or d.get("Powierzchnia użytkowa")
    sp = [("Powierzchnia", pow_)]
    sp.append(("Pokoje", d["Liczba pokoi"]) if d.get("Liczba pokoi") else ("Rodzaj", (d.get("Typ działki") or rodz).capitalize()))
    dl = list(sp)
    if d.get("Powierzchnia działki"):
        dl.append(("Działka", d["Powierzchnia działki"]))
    if d.get("Szerokość działki"):
        dl.append(("Wymiary działki", f'{d["Szerokość działki"]} x {d["Długość działki"]} m'))
    if d.get("Rok budowy"):
        dl.append(("Rok budowy", d["Rok budowy"]))
    if d.get("Prąd") == "1":
        dl.append(("Prąd", "tak"))
    wyl = any("na wyłączność" in x.lower() for x in lit(o["opis"])[:3])
    OF.append(dict(id=k, title=TYTULY[k], place=miejsce, price=cena, note="na wyłączność" if wyl else "",
                   tag="Działka" if rodz == "Działka" else rodz or "Sprzedaż", k="dz" if rodz == "Działka" else "dm",
                   specs=sp, dl=dl + [("Symbol", d.get("Id oferty", k))], zdjecia=zd, desc=opis(o["opis"])))

C = dict(
    key="adma",
    uklad=dict(hero="pasek", oferty="rzedy", uslugi="kafle", kroki="os", faq="boczne", kontakt="karty", ksztalt="kwadrat", rogi="ostry", tlo="bialy", wyroznij="Od 2009 roku", kolejnosc=["oferty", "zalety", "uslugi", "kroki", "faq", "pas"]), slug=SLUG, name="ADMA Nieruchomości", tel="+48323532073", tel_h="32 353 20 73", mail="biuro@adma.katowice.pl",
    logo=FOTO.get("https://adma.katowice.pl/uploads/images/gfx/logo.png"), logo_bg="#e5e0c6", logo_h=54, logo_w=150,
    br="#f2c21b", br_dk="#d9a900", br_tx="#7a5800", br_on_dk="#f7d54a", br_soft="#fdf6d8",
    fd="dm-sans", fb="inter", wd=700, ls="-.04em",
    title="ADMA Nieruchomości Będzin - działki, domy i mieszkania, licencja 22059",
    desc="Licencjonowane biuro nieruchomości w Będzinie od 2009 roku. Działki budowlane, domy i mieszkania, sprawdzony stan prawny i pomoc w kredycie. Zadzwoń: 32 353 20 73.",
    hero=dict(img=Z + "2fde367427e4ab516abf.webp", alt="Dom jednorodzinny pod Będzinem", pogladowe=True, lab="Będzin i województwo śląskie",
              h1='Pewna droga <span class="hl">do Twojej nieruchomości</span>',
              p="Licencjonowane biuro w Będzinie. Sprzedaż, kupno i wynajem, a przy każdej transakcji sprawdzamy stan prawny i pomagamy w kredycie."),
    stats=[("2009", "na rynku w Będzinie od roku"), (str(len(OF)), "aktualnych ofert"), ("22059", "nr licencji pośrednika")],
    oferty=OF, oferty_h="Aktualne oferty", oferty_max=8,
    oferty_p="Działki budowlane w Mierzęcicach, Psarach i Wojkowicach, kamienica w Grodźcu i mieszkanie w Będzinie. Większość ofert mamy na wyłączność.",
    zalety=[("star", "Licencja pośrednika", "Licencja nadana przez Federację Porozumienia Polskiego Rynku Nieruchomości i obowiązkowe ubezpieczenie OC.", "nr 22059", "licencja pośrednika"),
            ("key", "Oferty na wyłączność", "Wiele naszych ofert znajdziesz tylko u nas. Prowadzi je Adam, który zna każdą działkę i każdy dom.", "od 2009", "roku w Będzinie"),
            ("shield", "Umowy zgodne z prawem", "Umowy pośrednictwa zgodne z ustawą o prawach konsumenta. Sprawdzamy dokumenty, zanim cokolwiek podpiszesz.", None, "")],
    zalety_h="Bezpiecznie od pierwszej rozmowy", zalety_lab="Dlaczego ADMA",
    uslugi=[("home", "Sprzedaż", "Mieszkania, domy, działki i kamienice, rynek pierwotny i wtórny."),
            ("search", "Kupno", "Znajdziemy nieruchomość i sprawdzimy jej stan prawny."),
            ("key", "Wynajem", "Mieszkania, domy i lokale na wynajem."),
            ("build", "Nieruchomości komercyjne", "Lokale, obiekty i tereny handlowo-usługowe."),
            ("doc", "Wyceny i doradztwo", "Szacunkowa wycena i rada przed decyzją."),
            ("bank", "Kredyt i dokumenty", "Pomoc w finansowaniu i kompletowaniu dokumentów.")],
    uslugi_h="Wszystko przy nieruchomości", uslugi_p="Mieszkania, domy i działki z rynku pierwotnego i wtórnego, a także lokale i tereny pod handel i usługi. Będzin i całe województwo śląskie.",
    uslugi_img=Z + "33b65a434df270cd4ebc.webp", uslugi_alt="Jasny salon", uslugi_pg=True,
    kroki=[("Rozmowa", "Dzwonisz albo zostawiasz numer. Mówisz, co chcesz sprzedać, kupić lub wynająć."),
           ("Stan prawny", "Sprawdzamy dokumenty nieruchomości. Jeśli coś trzeba uaktualnić, mówimy jak."),
           ("Oferta i prezentacje", "Publikujemy ogłoszenie i pokazujemy nieruchomość kupującym."),
           ("Umowa i kredyt", "Pomagamy w negocjacjach, finansowaniu i przygotowaniu umowy u notariusza.")],
    faq=[("Jakie dokumenty są potrzebne do sprzedaży mieszkania spółdzielczego?", "Najczęściej podstawa nabycia (akt notarialny albo przydział ze spółdzielni), aktualne zaświadczenie ze spółdzielni o prawie do lokalu i braku zadłużeń oraz odpis księgi wieczystej, jeśli jest założona. Przy spadku także postanowienie sądu i zaświadczenie z urzędu skarbowego."),
         ("A przy mieszkaniu z księgą wieczystą?", "Akt notarialny sprzedaży lub darowizny, aktualny odpis księgi wieczystej, zaświadczenie od wspólnoty o braku zaległości, zaświadczenie o wymeldowaniu lokatorów i dowody opłat za media."),
         ("Co przygotować przy sprzedaży domu lub działki?", "Akt notarialny i odpis księgi wieczystej, wypis z rejestru gruntów z mapą, zaświadczenie o przeznaczeniu działki w planie zagospodarowania i decyzję o podatku od nieruchomości. Gdy granice działki nie są oznaczone, skontaktujemy Cię z geodetą."),
         ("Czy pomagacie w kredycie?", "Tak. Zapewniamy pomoc kredytową przy zakupie nieruchomości i kompletujemy dokumenty potrzebne do umowy."),
         ("Gdzie publikujecie ogłoszenia?", "Na naszej stronie oraz na portalach, z którymi współpracujemy, m.in. Otodom, Gratka i Morizon. Współpracujemy też z innymi biurami.")],
    band=dict(h="Masz działkę albo dom do sprzedania?", p="Sprawdzimy dokumenty i powiemy, jak sprzedać bezpiecznie i za dobrą cenę.", img=OF[2]["zdjecia"][0] if len(OF) > 2 else Z + "2fde367427e4ab516abf.webp"),
    biura=[("Będzin", "ul. Koszelew 7, I piętro, pokoje 2 i 3<br>42-500 Będzin<br>Bezpłatny parking przy budynku<br>Adam, oferty: 509 600 222")],
    lead_opts=["Chcę kupić", "Chcę sprzedać", "Szukam działki", "Wynajem", "Kredyt i dokumenty"],
    admin="ADMA Biuro Pośrednictwa Nieruchomościami", stopka="Licencjonowane biuro nieruchomości w Będzinie od 2009 roku. Działki, domy, mieszkania i lokale.",
    legal="ADMA Biuro Pośrednictwa Nieruchomościami, ul. Koszelew 7, 42-500 Będzin.", lic="Licencja pośrednika nr 22059, obowiązkowe ubezpieczenie OC.",
    nav=[("oferty", "Oferty"), ("uslugi", "Usługi"), ("zalety", "Dlaczego ADMA"), ("pytania", "Pytania"), ("kontakt", "Kontakt")],
)
styl2.zbuduj(C)

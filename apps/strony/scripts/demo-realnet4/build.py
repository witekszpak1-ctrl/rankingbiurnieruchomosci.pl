#!/usr/bin/env python3
"""Demo REALNET, Busko-Zdrój - styl v2 (demo-wspolne/styl2.py, Witek 9.12.2026).
Kolory z marki: grafit i pomarańcz z logo #e85d0c, białe menu. 40 ofert z ich strony (oferty-pelne.json, parse.py),
zdjęcia skopiowane na nasz serwer (flyilo-stan kopiuj:biuro-nieruchomosci-realnet-marek-ciszew) -> zdjecia.json.
Odczyt ofert (cena, rodzaj, metraż) z poprzedniej wersji: stare_dane.py (część do "def karta").
"""
import ast, json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / "demo-wspolne"))
import styl2

ns = {"__file__": str(ROOT / "stare_dane.py")}
exec((ROOT / "stare_dane.py").read_text().split("def karta(")[0], ns)
SLUG = ns["SLUG"]
Z = f"/api/zdjecia/{SLUG}/"
FOTO = json.loads((ROOT / "zdjecia.json").read_text())
lit = lambda x: ast.literal_eval(x) if isinstance(x, str) else x
TAG = {"domy": "Dom", "mieszkania": "Mieszkanie", "dzialki": "Działka", "lokale": "Lokal"}

OF = []
for o in sorted(ns["OF"], key=lambda o: o.get("dodano") or "", reverse=True):
    zd = [FOTO[u] for u in lit(o["zdjecia"])[:2] if u in FOTO]
    if not zd:
        continue
    t = ns["tytul"](o)
    tyt = t.split(". ")[0] if ". " in t else ns["krotki"](o)
    sp = []
    if o["pow"] and o["typ"] != "dzialki":
        sp.append(("Powierzchnia", o["pow"]))
    if o["dz"]:
        sp.append(("Działka", o["dz"]))
    if o["pok"]:
        sp.append(("Pokoje", o["pok"]))
    if not sp:
        sp.append(("Rodzaj", TAG[o["typ"]]))
    det = lit(o["szczegoly"])
    dl = list(sp) + [(a, b) for a, b in (det.get("Dane podstawowe") or []) if a in ("Piętro", "Rok budowy", "Ogrzewanie")]
    OF.append(dict(id=o["id"], title=tyt, place=o["miasto"], price=ns["cena_txt"](o).replace(" / mc", " / mies."),
                   note="", tag="Wynajem" if o["tr"] == "wynajem" else TAG[o["typ"]], k=o["typ"],
                   specs=sp, dl=dl, zdjecia=zd, desc=styl2.akapity(o["opis"])))

CNT = {k: sum(1 for o in OF if o["k"] == k) for k in TAG}
C = dict(
    key="realnet",
    uklad=dict(hero="szukaj", oferty="siatka", uslugi="lista", kroki="pion", onas="cytat", faq="srodek", kontakt="ciemny", ksztalt="miekki", rogi="okragly", menu="plywajace", tlo="chlodny", kolejnosc=["oferty", "zalety", "onas", "uslugi", "kroki", "pas", "faq"]), slug=SLUG, name="REALNET Nieruchomości", tel="+48600785785", tel_h="600 785 785", mail="biuro@realnet.pl",
    logo=FOTO.get("https://nieruchomoscirealnet.pl/themes/nieruchomosci/img/logo.png"), logo_bg="#ffffff", logo_h=46, logo_w=150,
    br="#e85d0c", br_dk="#c44a00", br_tx="#b54300", br_on_dk="#ff8a3d", br_soft="#fff1e6",
    fd="radio-canada-big", fb="inter", wd=700, ls="-.035em",
    title="REALNET Nieruchomości Busko-Zdrój - domy, działki i mieszkania na Ponidziu",
    desc="Biuro nieruchomości w Busku-Zdroju od 1995 roku. Domy, działki, mieszkania i lokale na sprzedaż i wynajem. 0 zł z góry. Zadzwoń: 600 785 785.",
    hero=dict(img=Z + "ccb41e5546a94374bcef.webp", alt="Busko-Zdrój, okolice biura REALNET", pogladowe=True, lab="Busko-Zdrój i Ponidzie",
              h1='Dom w uzdrowisku, <span class="hl">działka na Ponidziu</span>',
              p="Sprzedajemy, kupujemy i wynajmujemy nieruchomości w Busku-Zdroju i okolicy od 1995 roku. Zobacz aktualne oferty albo zadzwoń."),
    stats=[(str(len(OF)), "aktualnych ofert"), ("1995", "na rynku od roku"), ("0 zł", "opłat z góry")],
    oferty=OF, oferty_max=7, oferty_h="Najnowsze oferty",
    oferty_p="Ostatnio dodane domy, mieszkania i działki. Każda oferta ma pełny opis i zdjęcia.",
    tabs=[("*", "Wszystkie")] + [(k, f"{n} ({CNT[k]})") for k, n in (("domy", "Domy"), ("dzialki", "Działki"), ("mieszkania", "Mieszkania"), ("lokale", "Lokale")) if CNT[k]],
    zalety=[("star", "0 zł z góry", "Nie pobieramy opłat na start. Prowizja należy się dopiero po transakcji.", None, ""),
            ("search", "Ogłoszenie tam, gdzie szukają", "Duże portale i serwisy z Ponidzia: busko.com.pl, pinczow24.pl, staszow24.pl i inne.", None, ""),
            ("doc", "Dokumenty i notariusz", "Pomagamy skompletować dokumenty i prowadzimy sprawę aż do aktu notarialnego.", None, ""),
            ("bank", "Kredyt dla kupującego", "Współpracujemy z doradcami kredytowymi, więc kupujący szybciej dostaje finansowanie.", None, "")],
    zalety_h="Sprzedaj bez opłat na start", zalety_lab="Dla sprzedających",
    uslugi=[("home", "Sprzedaż", "Domy, mieszkania, działki i lokale w Busku-Zdroju i okolicznych gminach."),
            ("search", "Kupno", "Powiedz, czego szukasz. Damy znać, gdy pojawi się pasująca nieruchomość."),
            ("key", "Wynajem", "Pośredniczymy w wynajmie mieszkań, domów i lokali."),
            ("users", "Zamiana", "Chcesz zamienić dom lub mieszkanie? Szukamy dopasowanych ofert.")],
    uslugi_h="Znamy Ponidzie", uslugi_p="Busko-Zdrój, Solec-Zdrój, Nowy Korczyn, Pacanów, Stopnica, Wiślica, Chmielnik, Pińczów, Jędrzejów, Staszów i Kazimierza Wielka.",
    uslugi_img=Z + "7fc6eed9fb6dd3fa6c28.webp", uslugi_alt="Ponidzie, okolice Buska-Zdroju", uslugi_pg=True,
    kroki=[("Rozmowa", "Dzwonisz albo zostawiasz numer. Ustalamy, czy chcesz sprzedać, kupić, wynająć czy zamienić."),
           ("Oględziny i oferta", "Oglądamy nieruchomość, robimy zdjęcia i przygotowujemy rzetelne ogłoszenie."),
           ("Promocja i prezentacje", "Ogłoszenie trafia na portale, a my pokazujemy nieruchomość zainteresowanym."),
           ("Umowa u notariusza", "Prowadzimy rozmowy do końca. Prowizja dopiero po podpisaniu umowy.")],
    about=dict(h="Biuro prowadzi Marek Ciszewski", img=OF[0]["zdjecia"][0], alt=OF[0]["title"],
               ps=["Biuro Nieruchomości REALNET prowadzi Marek Ciszewski, licencjonowany pośrednik (licencja nr 22057). Na rynku jesteśmy od 1995 roku.",
                   "Działamy w Busku-Zdroju i okolicznych gminach. Pośredniczymy w sprzedaży, kupnie, wynajmie i zamianie domów, mieszkań, działek i lokali. Należymy do Małopolskiego Stowarzyszenia Pośredników w Obrocie Nieruchomościami."],
               ppl=[("Marek Ciszewski", "Licencjonowany pośrednik", "+48600785785", "600 785 785")]),
    faq=[("Ile kosztuje współpraca z biurem?", "Nie pobieramy żadnych opłat z góry. Prowizja należy się tylko wtedy, gdy transakcja zostanie sfinalizowana. Jej wysokość podamy w rozmowie."),
         ("Gdzie pojawi się ogłoszenie mojej nieruchomości?", "Na dużych portalach, takich jak Otodom, Gratka, Morizon czy Adresowo, oraz na portalach regionalnych, m.in. busko.com.pl, pinczow24.pl, staszow24.pl i chmielnik24.pl."),
         ("Czy pomożecie z dokumentami?", "Tak. Pomagamy skompletować dokumenty potrzebne do transakcji i współpracujemy z notariuszami oraz prawnikami."),
         ("Na jakim obszarze działacie?", "Głównie w Busku-Zdroju i powiecie buskim, a także w powiatach pińczowskim, jędrzejowskim, staszowskim i kazimierskim."),
         ("Czy mogę przyjść do biura bez umawiania?", "Biuro jest przy ul. Batorego 4, naprzeciwko Banku Spółdzielczego. Dla pewności zadzwoń wcześniej pod 600 785 785.")],
    band=dict(h="Nie ma tego, czego szukasz?", p="Powiedz, czego potrzebujesz. Damy znać, gdy pojawi się pasująca nieruchomość.", img=OF[1]["zdjecia"][0]),
    biura=[("Busko-Zdrój", "ul. Batorego 4, 28-100 Busko-Zdrój<br>naprzeciwko Banku Spółdzielczego<br>tel. 600 785 785, 600 786 786")],
    lead_opts=["Chcę sprzedać dom", "Chcę sprzedać działkę", "Chcę kupić", "Wynajem", "Zamiana"],
    admin="Biuro Nieruchomości REALNET Marek Ciszewski", stopka="Biuro nieruchomości w Busku-Zdroju od 1995 roku. Domy, działki, mieszkania i lokale na Ponidziu.",
    legal="Biuro Nieruchomości REALNET Marek Ciszewski, ul. Batorego 4, 28-100 Busko-Zdrój.", lic="Licencja pośrednika nr 22057.",
    nav=[("oferty", "Oferty"), ("zalety", "Sprzedaj"), ("uslugi", "Usługi"), ("o-nas", "O biurze"), ("pytania", "Pytania"), ("kontakt", "Kontakt")],
)
styl2.zbuduj(C)

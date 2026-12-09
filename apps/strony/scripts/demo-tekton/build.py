#!/usr/bin/env python3
"""Demo Tekton Property - styl v2 (demo-wspolne/styl2.py, Witek 9.12.2026).
Kolory z marki: charcoal (logo białe na ciemnym) + magenta #e5005a. 92 oferty z ich strony (oferty.json), lista z filtrem miast.
"""
import json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / "demo-wspolne"))
import styl2

SLUG = "tekton-property"
Z = f"/api/zdjecia/{SLUG}/"


def m2(a):
    a = a.replace(" m²", "").strip()
    try:
        v = float(a.replace(",", "."))
    except ValueError:
        return a + " m²"
    return (f"{v:.2f}".rstrip("0").rstrip(".")).replace(".", ",") + " m²"


OF = []
for i, x in enumerate(json.loads((ROOT / "oferty.json").read_text()), 1):
    cz = [c.strip() for c in x["title"].split(",")]
    miasto, adres = cz[0], ", ".join(dict.fromkeys(cz[1:])) or cz[0]
    pok = x.get("rooms") or ""
    pw = m2(x["area"])
    v = float(x["area"].replace(" m²", "").replace(",", ".") or 0) if re.match(r"^[\d.,]+", x["area"]) else 0
    rodzaj = "Działka" if not pok and v > 300 else ("Dom" if pok and v > 130 else "Mieszkanie")
    specs = [("Powierzchnia", pw)] + ([("Pokoje", pok)] if pok else [("Rodzaj", rodzaj)])
    OF.append(dict(id=str(i), title=f"{rodzaj}, {pw}" + (f", {pok} pok." if pok else ""), place=f"{miasto}, {adres}" if adres != miasto else miasto,
                   price=x["price"], note=x.get("tag", "Sprzedaż").lower(), tag=rodzaj, k=miasto, specs=specs, zdjecia=[x["photo"]]))
MIASTA = sorted({o["k"] for o in OF}, key=lambda m: -sum(1 for o in OF if o["k"] == m))[:7]

C = dict(
    key="tekton",
    uklad=dict(hero="centrum", oferty="siatka", uslugi="kafle", kroki="karty", onas="split", faq="boczne", kontakt="ciemny", ksztalt="pigulka", rogi="okragly", menu="plywajace", tlo="chlodny", kolejnosc=["oferty", "uslugi", "zalety", "kroki", "onas", "faq", "pas"]), slug=SLUG, name="Tekton Property", tel="+48793992240", tel_h="793 992 240", mail=None,
    logo=None, logo_txt="TEKTON PROPERTY", logo_bg="#1e1f24",
    br="#e5005a", br_dk="#c4004d", br_on_dk="#ff4d8f", br_soft="#fde6ef",
    fd="archivo", fb="instrument-sans", wd=800, ls="-.035em",
    title="Biuro nieruchomości Gdańsk, Warszawa, Poznań | Tekton Property",
    desc="Sprzedaż, zakup i wynajem nieruchomości z Tekton Property. Biura w 13 miastach, Lider Jakości Pro Otodom 2024, bezpłatna pomoc kredytowa.",
    hero=dict(img=Z + "2011618f7c165b1c9bab.webp", alt="Gdańsk, Sopot i Gdynia", lab="Gdańsk, Warszawa, Poznań i 10 innych miast",
              h1='Nieruchomości w 13 miastach, <span class="hl">jeden zespół</span>',
              p="Sprzedaż, zakup i najem z nagradzanym biurem. Kredyt i ubezpieczenie załatwisz u nas bezpłatnie."),
    stats=[(str(len(OF)), "ofert na stronie"), ("13", "miast z biurami"), ("2024", "Lider Jakości Pro Otodom")],
    oferty=OF, oferty_max=7, oferty_h="Wybrane oferty", oferty_p="Zobacz szczegóły i umów prezentację. Wszystkie oferty z filtrem miast są na liście.",
    tabs=[("*", "Wszystkie")] + [(m, m) for m in MIASTA],
    zalety=[("star", "Lider Jakości Pro", "Wyróżnienie Otodom 2024 i Lider Nieruchomości Otodom 2020.", "2024", "Lider Jakości Pro Otodom"),
            ("build", "Biura w 13 miastach", "Gdańsk, Warszawa, Poznań, Łódź, Kraków, Wrocław i kolejne.", "13", "miast"),
            ("bank", "Kredyt bez opłat", "Bezpłatnie porównamy oferty 13 banków i złożymy wnioski.", "13", "banków"),
            ("shield", "Ubezpieczenia", "Porównanie polis majątkowych 9 towarzystw i życiowych 11 towarzystw.", "20", "towarzystw")],
    zalety_h="Docenieni w całej Polsce",
    uslugi=[("home", "Sprzedaż nieruchomości", "Wartość ofertowa z cen transakcyjnych, strategia marketingowa, prezentacje, negocjacje i dokumenty."),
            ("search", "Zakup nieruchomości", "Przeszukamy cały rynek, także oferty spoza internetu, i wynegocjujemy cenę, zadatek i termin."),
            ("key", "Wynajem i najem", "Realny czynsz, najemcy także korporacyjni, umowa. Najemcom pokazujemy tylko sprawdzone mieszkania."),
            ("bank", "Kredyty hipoteczne", "Bezpłatnie porównamy oferty 13 banków i złożymy wnioski do 2-3 banków jednocześnie."),
            ("shield", "Ubezpieczenia", "Bezpłatne porównanie polis majątkowych 9 towarzystw i życiowych 11 towarzystw."),
            ("build", "Inwestycje i rynek pierwotny", "Obsługa deweloperów od analizy po wydanie lokali, m.in. sprzedaż Deo Plaza na Wyspie Spichrzów.")],
    uslugi_h="Sprzedaż, zakup, kredyt i polisa w jednym miejscu", uslugi_p="Jeden zespół prowadzi Cię od wyceny do przekazania kluczy.",
    uslugi_img=Z + "e471df5a0d9aa960ba75.webp", uslugi_alt="Warszawa",
    kroki=[("Rozmowa o celach", "Poznajemy Twoje priorytety: cenę, termin, budżet albo wymagania."),
           ("Wycena i plan", "Ustalamy wartość ofertową lub budżet i finansowanie, przygotowujemy strategię."),
           ("Prezentacje i negocjacje", "Pokazujemy nieruchomość lub propozycje i negocjujemy cenę, zadatek i termin."),
           ("Dokumenty i finał", "Kompletujemy dokumenty, współpracujemy ze sprawdzonymi notariuszami, przekazujemy klucze.")],
    kroki_h="Jak wygląda współpraca",
    about=dict(h="Oddziały w 13 miastach Polski", img=Z + "c0805f1bb8095f0caac7.webp", alt="Poznań",
               ps=["Tekton Property ma oddziały w Gdańsku, Warszawie, Poznaniu, Łodzi, Krakowie, Wrocławiu, Opolu, Płocku, Bydgoszczy, Toruniu, Zakopanem, Koszalinie i Sosnowcu.",
                   "Zarządem kieruje Dariusz Tajerle, menedżer z doświadczeniem w private bankingu i doradztwie finansowym.",
                   "Wyróżnienia: Lider Nieruchomości Otodom 2020, Lider Jakości Pro Otodom 2024, Lider Najwyższej Jakości Usług 2021 i 2024, nominacja WIZJERY 2025."]),
    faq=[("Ile kosztuje współpraca przy sprzedaży lub zakupie?", "Prowizja zależy od rodzaju nieruchomości i zakresu usług. Doradca poda ją w rozmowie. Jeśli po sprzedaży z nami szukasz nowej nieruchomości, dostaniesz zniżkę."),
         ("Czy pomoc w uzyskaniu kredytu jest płatna?", "Nie. Pomoc ekspertów kredytowych jest bezpłatna, bo wynagrodzenie płacą banki. Porównamy oferty 13 banków."),
         ("Jak ustalacie cenę ofertową mieszkania?", "Korzystamy z doświadczenia i dostępu do cen transakcyjnych. Na tej podstawie określamy wartość ofertową i margines negocjacyjny."),
         ("Czy szukacie ofert tylko na portalach?", "Nie. Szukamy też w bazach MLS dla pośredników, w zamkniętych grupach i wśród naszych klientów inwestycyjnych."),
         ("W jakich miastach działacie?", "Mamy biura w 13 miastach, m.in. w Gdańsku, Warszawie, Krakowie, Wrocławiu, Poznaniu, Łodzi i Bydgoszczy.")],
    band=dict(h="Sprzedajesz albo kupujesz?", p="Połączymy Cię z doradcą z Twojego miasta.", img=Z + "8ac542e3b134e75b3536.webp"),
    biura=[("13 miast", "Gdańsk, Warszawa, Poznań, Łódź, Kraków, Wrocław, Opole, Płock, Bydgoszcz, Toruń, Zakopane, Koszalin, Sosnowiec")],
    kontakt_h="Porozmawiaj z doradcą z Twojego miasta",
    lead_opts=["Chcę sprzedać nieruchomość", "Chcę kupić nieruchomość", "Pytam o ofertę", "Kredyt hipoteczny", "Wynajem"],
    admin="Tekton Property", stopka="Sprzedaż, zakup i wynajem nieruchomości. Biura w 13 miastach Polski, bezpłatna pomoc kredytowa i ubezpieczeniowa.",
    legal="Tekton Property. Lider Jakości Pro Otodom 2024.",
    nav=[("oferty", "Oferty"), ("uslugi", "Usługi"), ("o-nas", "O nas"), ("pytania", "Pytania"), ("kontakt", "Kontakt")],
)
styl2.zbuduj(C)

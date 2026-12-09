#!/usr/bin/env python3
"""Demo DALAR Nieruchomości, Góra Kalwaria i Warka - styl v2 (demo-wspolne/styl2.py, Witek 9.12.2026).
Paleta Witka Laurel Green + Pomodoro Red. Firma nie ma logo, telefonu ani maila na stronie: kontakt formularzem.
Zdjęcia (także ofert) to grafiki GPT z etykietą "Zdjęcie poglądowe".
"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "demo-wspolne"))
import styl2

SLUG = "dalar-nieruchomosci"
Z = f"/api/zdjecia/{SLUG}/"
SUR = [
    ("Dwa pokoje z dużym tarasem, po remoncie", "Góra Kalwaria, kierunek Konstancin", [("Powierzchnia", "54 m²"), ("Rodzaj", "Mieszkanie")], "320 000 zł", "Pilna sprzedaż", "8c90d4cc72c4ff967c7d.webp",
     "Mieszkanie dwupokojowe po remoncie, z dużym tarasem. Dobra lokalizacja w kierunku Konstancina."),
    ("Nowy dom w zabudowie bliźniaczej z garażem", "Góra Kalwaria", [("Powierzchnia", "150 m²"), ("Działka", "440 m²")], "560 000 zł", "Bez PCC", "391c51b7679065ae55d8.webp",
     "Nowy dom w zabudowie bliźniaczej z garażem. Zakup od dewelopera, bez podatku PCC."),
    ("Pół bliźniaka bez skosów, do wykończenia", "Okolice Góry Kalwarii (Baniocha, Kąty, Tomice)", [("Powierzchnia", "150 m²"), ("Działka", "460 m²")], "510 000 zł", "Tylko u nas", "57d75d03f64d243e2fbd.webp",
     "Połowa bliźniaka bez skosów, w stanie do wykończenia. Oferta dostępna wyłącznie w naszym biurze."),
    ("Działka inwestycyjna blisko stacji PKP", "Warka", [("Powierzchnia", "ok. 2,5 ha"), ("Rodzaj", "Działka")], "2 998 800 zł", "Inwestycja", "85a935238b1af24dad8b.webp",
     "Duża działka inwestycyjna w Warce, blisko stacji PKP."),
]
OF = [dict(id=str(i), title=t, place=p, specs=sp, price=c, note="", tag=tag, zdjecia=[Z + f], pogladowe=True,
           desc=[d, "Pełny opis i zdjęcia przekażemy w rozmowie. Chętnie pokażemy nieruchomość na miejscu."]) for i, (t, p, sp, c, tag, f, d) in enumerate(SUR, 1)]
C = dict(
    key="dalar",
    uklad=dict(hero="mozaika", oferty="duze", uslugi="kafle", kroki="os", onas="split", faq="boczne", kontakt="karty", ksztalt="miekki", rogi="okragly", menu="plywajace", tlo="cieply", kolejnosc=["oferty", "zalety", "uslugi", "kroki", "onas", "pas", "faq"]), slug=SLUG, name="DALAR Nieruchomości", tel=None, tel_h=None, mail=None,
    logo=None, logo_txt="DALAR", logo_bg="#24402f",
    br="#e5402a", br_dk="#c8321e", br_on_dk="#ff7a63", br_soft="#fbeee6",
    fd="bricolage-grotesque", fb="manrope", wd=700, ls="-.035em",
    title="DALAR Nieruchomości - Góra Kalwaria, Warka, mieszkania, domy, działki",
    desc="Biuro nieruchomości DALAR z Góry Kalwarii. Mieszkania, domy, działki i lokale w Górze Kalwarii, Warce i okolicy. Część ofert tylko u nas.",
    hero=dict(img=Z + "7820ac56e1dee37e0632.webp", alt="Jasny salon z widokiem na zieleń", lab="Góra Kalwaria, Warka i okolice", pogladowe=True,
              h1='Twój dom pod Warszawą, <span class="hl">bezpiecznie</span>',
              p="Mieszkania, domy, działki i lokale w Górze Kalwarii, Warce i okolicy. Część ofert znajdziesz tylko u nas."),
    oferty=OF, oferty_h="Wybrane oferty z naszego biura", oferty_p="Zapytaj o aktualną dostępność i podobne propozycje.", oferty_kol=2, lead=False,
    uslugi=[("home", "Mieszkania", "Sprzedaż i wynajem mieszkań w Górze Kalwarii, Warce i okolicy, także na osiedlach strzeżonych."),
            ("build", "Domy", "Domy wolnostojące i bliźniaki, nowe od dewelopera oraz do wykończenia."),
            ("land", "Działki", "Działki budowlane i inwestycyjne, także duże tereny z dostępem do mediów."),
            ("key", "Lokale i obiekty", "Lokale użytkowe i obiekty pod działalność, magazyn albo produkcję."),
            ("star", "Oferty tylko u nas", "Część nieruchomości jest dostępna wyłącznie w naszym biurze. Zapytaj o aktualną listę."),
            ("bank", "Pomoc przy kredycie", "Pomagamy w sprawach związanych z finansowaniem zakupu. Szczegóły omówimy w rozmowie.")],
    uslugi_h="Pomagamy przy każdej nieruchomości", uslugi_p="Powiedz, czego szukasz albo co chcesz sprzedać.",
    uslugi_img=Z + "e82d433a1f86c860b0f1.webp", uslugi_alt="Osiedle domów nad rzeką z lotu ptaka", uslugi_pg=True,
    kroki=[("Zostaw numer", "Napisz, czego szukasz albo co chcesz sprzedać lub wynająć."), ("Rozmowa", "Ustalamy Twoje potrzeby, budżet i lokalizację."),
           ("Oferty i oględziny", "Pokazujemy pasujące nieruchomości albo przygotowujemy Twoją ofertę."), ("Bezpieczna transakcja", "Prowadzimy sprawę do podpisania umowy.")],
    kroki_h="Jak wygląda współpraca",
    about=dict(h="Lokalne biuro, bezpieczne transakcje", img=Z + "391c51b7679065ae55d8.webp", alt="Dom w zabudowie bliźniaczej", pg=True,
               ps=["DALAR Nieruchomości działa w Górze Kalwarii i okolicy. Znamy rynek na południe od Warszawy: od Konstancina, przez Baniochę i Tomice, po Warkę.",
                   "Pośredniczymy w sprzedaży i wynajmie mieszkań, domów, działek oraz lokali. Nasza zasada jest prosta: z nami tylko bezpieczne transakcje."]),
    faq=[("Na jakim obszarze działacie?", "Głównie w Górze Kalwarii, Warce i okolicznych miejscowościach na południe od Warszawy. O inne lokalizacje zapytaj w rozmowie."),
         ("Czy pomagacie także przy wynajmie?", "Tak, zajmujemy się zarówno sprzedażą, jak i wynajmem nieruchomości."),
         ("Ile kosztuje współpraca z biurem?", "Wynagrodzenie zależy od rodzaju nieruchomości i usługi. Szczegóły przedstawimy w rozmowie."),
         ("Czy pomożecie w uzyskaniu kredytu?", "Pomagamy w sprawach związanych z finansowaniem zakupu. Zakres pomocy omówimy podczas rozmowy."),
         ("Co to są oferty bezpośrednie?", "To nieruchomości, które prowadzimy sami. Część z nich jest dostępna wyłącznie w naszym biurze.")],
    band=dict(h="Szukasz lub sprzedajesz w okolicy?", p="Zostaw numer, oddzwonimy i porozmawiamy o Twojej nieruchomości.", img=Z + "e82d433a1f86c860b0f1.webp", pg=True),
    biura=[("Góra Kalwaria", "Działamy w Górze Kalwarii, Warce i okolicznych miejscowościach na południe od Warszawy.")],
    kontakt_h="Szukasz lub sprzedajesz nieruchomość w okolicy?", kontakt_p="Zostaw numer, oddzwonimy.",
    lead_opts=["Szukam mieszkania", "Szukam domu", "Szukam działki", "Chcę sprzedać nieruchomość", "Wynajem"],
    admin="DALAR Nieruchomości", stopka="Biuro nieruchomości z Góry Kalwarii. Mieszkania, domy, działki i lokale w Górze Kalwarii, Warce i okolicy.",
    legal="DALAR Nieruchomości, Góra Kalwaria.",
)
styl2.zbuduj(C)

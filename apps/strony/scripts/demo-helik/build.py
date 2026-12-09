#!/usr/bin/env python3
"""Demo Helik, Gniezno - styl v2 (demo-wspolne/styl2.py, Witek 9.12.2026).
Paleta Witka Prussian (granat) + Traffic Orange. Firma nie ma logo ani ofert; zdjęcia GPT z etykietą "Zdjęcie poglądowe".
"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "demo-wspolne"))
import styl2

SLUG = "biuro-obrotu-nieruchomosciami-helik"
Z = f"/api/zdjecia/{SLUG}/"
C = dict(
    key="helik",
    uklad=dict(hero="plakat", uslugi="akordeon", kroki="pion", onas="split", faq="srodek", kontakt="ciemny", ksztalt="kwadrat", tlo="chlodny", wyroznij="Najczęściej wybierane", kolejnosc=["zalety", "pas", "uslugi", "kroki", "onas", "faq"]), slug=SLUG, name="Helik Nieruchomości", tel="+48662042226", tel_h="662 042 226", mail=None,
    logo=None, logo_txt="Helik", logo_bg="#1b2a47",
    br="#f25c05", br_dk="#d24e02", br_tx="#c44a03", br_on_dk="#ff8a3d", br_soft="#fdeee4",
    fd="sora", fb="dm-sans", wd=700, ls="-.04em",
    title="Biuro nieruchomości Gniezno - Helik, sprzedaż, wynajem, skup za gotówkę",
    desc="Biuro Obrotu Nieruchomościami Helik w Gnieźnie. Licencjonowany pośrednik i zarządca, 12 lat doświadczenia. Skup nieruchomości za gotówkę. Zadzwoń: 662 042 226.",
    hero=dict(img=Z + "6652dad8865962863c74.webp", alt="Jasny salon z widokiem na katedrę w Gnieźnie", lab="Gniezno, ul. Dąbrówki 18", pogladowe=True,
              h1='Nieruchomości w Gnieźnie, <span class="hl">bez ryzyka</span>',
              p="Sprzedaż, kupno i wynajem z licencjonowanym pośrednikiem. Sprawdzamy dokumenty i grunt, a domy do remontu kupujemy za gotówkę.",
              cta2="Skup za gotówkę", cta2_href="#skup", karta_txt=("Skup za gotówkę", "Kupujemy domy i mieszkania w każdym stanie.")),
    stats=[("12", "lat doświadczenia"), ("5540", "nr licencji pośrednika"), ("2009", "członek PTEiDRN od")],
    zalety=[("shield", "Licencja pośrednika", "Licencja nr 5540 i licencja zarządcy nr 16666, uzyskane w drodze egzaminu.", "5540", "nr licencji"),
            ("doc", "Stan prawny i grunt", "Przed transakcją sprawdzamy dokumenty, grunt, przyłącza i dostęp do drogi.", None, ""),
            ("bank", "Skup za gotówkę", "Kupujemy domy do remontu, budynki do wyburzenia, grunty i lokale.", None, ""),
            ("star", "12 lat w Gnieźnie", "Pełna obsługa sprzedaży, kupna i wynajmu nieruchomości.", "12", "lat")],
    zalety_h="Bezpieczna transakcja od początku do końca",
    uslugi=[("home", "Sprzedaż i wynajem", "Znajdziemy kupca lub najemcę dla mieszkania, domu albo lokalu. Przygotujemy i pokażemy ofertę."),
            ("shield", "Bezpieczny zakup domu", "Także spoza naszej oferty. Przygotujemy dokumentację i ekspertyzę techniczną budynku."),
            ("search", "Sprawdzenie działki", "Przed zakupem sprawdzimy grunt, przyłącza i dostęp do drogi publicznej, czyli ukryte koszty."),
            ("doc", "Spadki i stan prawny", "Pomożemy uregulować stan prawny odziedziczonej nieruchomości i zebrać dokumenty do odbioru domu."),
            ("area", "Wycena nieruchomości", "Wycena poglądowa albo pełna wycena z operatem rzeczoznawcy majątkowego."),
            ("key", "Zarządzanie i remonty", "Licencjonowany zarządca. Gdy nie masz czasu na remont mieszkania, przeprowadzimy go za Ciebie.")],
    uslugi_h="Cała obsługa nieruchomości w jednym biurze", uslugi_p="Od doradztwa i dokumentów po sprzedaż, wynajem i skup.",
    uslugi_img=Z + "90a3918baca2c0117cd1.webp", uslugi_alt="Przekazanie kluczy przed domem", uslugi_pg=True,
    kroki=[("Rozmowa", "Dzwonisz lub zostawiasz numer. Pytamy o Twoją sytuację i oczekiwania."),
           ("Spotkanie w biurze", "Zapraszamy na ul. Dąbrówki 18 w Gnieźnie. Omawiamy nieruchomość, dokumenty i warunki."),
           ("Sprawdzenie i przygotowanie", "Sprawdzamy stan prawny i techniczny, przygotowujemy dokumenty, wycenę i ofertę."),
           ("Bezpieczna transakcja", "Prowadzimy sprzedaż, zakup lub wynajem do końca, dbając o bezpieczeństwo prawne.")],
    kroki_h="Jak wygląda współpraca z nami",
    about=dict(h="Biuro prowadzi Michał Helik", img=Z + "6652dad8865962863c74.webp", alt="Wnętrze mieszkania w Gnieźnie", pg=True,
               ps=["Od 12 lat zapewniamy pełną obsługę przy sprzedaży, kupnie i wynajmie nieruchomości w Gnieźnie. Łączymy wiedzę z praktyką.",
                   "Michał Helik ma licencję pośrednika nr 5540 i licencję zarządcy nieruchomości nr 16666, uzyskane w drodze egzaminu. Od 2009 roku należy do Powszechnego Towarzystwa Ekspertów i Doradców Rynku Nieruchomości."],
               ppl=[("Michał Helik", "Pośrednik i zarządca", "+48662042226", "662 042 226"), ("Biuro", "ul. Dąbrówki 18, Gniezno", "+48614258586", "61 425 85 86")]),
    faq=[("Czy kupicie mieszkanie lub dom w złym stanie?", "Tak. Kupujemy nieruchomości zaniedbane, do kapitalnego remontu lub wymagające opróżnienia. Płacimy gotówką. Kwotę ustalimy po obejrzeniu."),
         ("Odziedziczyłem nieruchomość. Od czego zacząć?", "Najpierw trzeba uregulować stan prawny, np. przeprowadzić postępowanie spadkowe i wpisać się do księgi wieczystej. Przeprowadzimy Cię przez te kroki."),
         ("Czy pomożecie kupić dom spoza Waszej oferty?", "Tak. Doradzimy, jak kupić bezpiecznie, przygotujemy dokumentację i ekspertyzę techniczną budynku."),
         ("Co sprawdzić przed zakupem działki budowlanej?", "Rodzaj gruntu, dostęp do drogi publicznej i położenie przyłączy. Od tego zależą dodatkowe koszty budowy. Możemy to sprawdzić za Ciebie."),
         ("Ile kosztuje współpraca z biurem?", "Koszt zależy od rodzaju usługi i nieruchomości. Warunki przedstawimy w rozmowie telefonicznej lub na spotkaniu w biurze.")],
    band=dict(h="Skup nieruchomości za gotówkę", p="Kupujemy mieszkania i domy do kapitalnego remontu, budynki do wyburzenia, grunty rolne oraz lokale i obiekty komercyjne.",
              img=Z + "90a3918baca2c0117cd1.webp", pg=True),
    biura=[("Gniezno", "ul. Dąbrówki 18<br>62-200 Gniezno<br>tel. <a href=\"tel:+48614258586\">61 425 85 86</a>")],
    kontakt_h="Zapraszamy do biura w Gnieźnie", kontakt_p="Wysłuchamy i podpowiemy, jak najlepiej sprzedać, kupić lub wynająć.",
    lead_opts=["Chcę sprzedać nieruchomość", "Skup za gotówkę", "Chcę kupić dom lub działkę", "Spadek i stan prawny", "Wycena", "Wynajem"],
    admin="Biuro Obrotu Nieruchomościami Helik", stopka="Licencjonowany pośrednik i zarządca nieruchomości w Gnieźnie. Sprzedaż, kupno, wynajem i skup za gotówkę.",
    legal="Biuro Obrotu Nieruchomościami Helik, ul. Dąbrówki 18, 62-200 Gniezno. Licencja pośrednika nr 5540.",
    nav=[("uslugi", "Usługi"), ("skup", "Skup za gotówkę"), ("o-nas", "O nas"), ("pytania", "Pytania"), ("kontakt", "Kontakt")],
)
styl2.zbuduj(C)

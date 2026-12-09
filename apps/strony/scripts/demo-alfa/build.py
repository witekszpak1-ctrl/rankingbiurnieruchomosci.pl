#!/usr/bin/env python3
"""Demo Alfa Nieruchomości, Świdnica - styl v2 (demo-wspolne/styl2.py, Witek 9.12.2026).
Kolory z marki: logo jpg na czarnym tle (menu #000), czerwień #e30613. Oferty i logo skopiowane ze starej strony (flyilo-stan kopiuj:myszewska).
"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "demo-wspolne"))
import styl2

SLUG = "myszewska"
Z = f"/api/zdjecia/{SLUG}/"

def of(i, title, place, tag, k, rodzaj, pow_, foto, opis):
    specs = [("Rodzaj", rodzaj)] + ([("Powierzchnia", pow_)] if pow_ else [])
    return dict(id=str(i), title=title, place=place, price="Cena na zapytanie", note="zadzwoń, podamy cenę", tag=tag, k=k,
                specs=specs, zdjecia=[Z + foto], desc=opis)

OFERTY = [
    of(1, "Dom na sprzedaż", "Świdnica", "Sprzedaż", "sale", "Dom", "80 m²", "2714c6deb1c0c20b3c3d.jpg",
       ["Dom o powierzchni 80 m² w Świdnicy, na sprzedaż.", "Szczegóły, pełną galerię i cenę przekażemy telefonicznie. Chętnie pokażemy dom na miejscu."]),
    of(2, "Lokal biurowy w centrum", "Świdnica, centrum", "Wynajem", "rent", "Biuro", "", "46698113c897be9df99a.jpg",
       ["Lokal biurowy do wynajęcia w centrum Świdnicy.", "Warunki najmu i termin oglądania ustalisz z nami telefonicznie."]),
    of(3, "Lokal usługowy z witryną", "Świdnica", "Wynajem", "rent", "Lokal usługowy", "67 m²", "5a36e30ac20ecc775653.jpg",
       ["Lokal usługowy z witryną, 67 m², do wynajęcia w Świdnicy.", "Dobry pod sklep, gabinet albo biuro. Zadzwoń, podamy warunki."]),
    of(4, "Jasny lokal z dużymi oknami", "Świdnica", "Wynajem", "rent", "Lokal", "60 m²", "bb356345cbdc53cf01d6.jpg",
       ["Jasny lokal o powierzchni 60 m² z dużymi oknami, do wynajęcia w Świdnicy.", "Warunki najmu podamy w rozmowie."]),
    of(5, "Duży lokal pod magazyn lub warsztat", "Świdnica", "Wynajem", "rent", "Magazyn / warsztat", "248 m²", "2eac394c5baf3a2545a4.jpg",
       ["Lokal o powierzchni 248 m² w Świdnicy, dobry pod magazyn lub warsztat.", "Zadzwoń, a umówimy oglądanie i przedstawimy warunki."]),
    of(6, "Działka budowlana", "Żarów", "Sprzedaż", "sale", "Działka", "2600 m²", "4ed48d8d089e7e0c984f.jpg",
       ["Działka budowlana o powierzchni 2600 m² w Żarowie.", "Informacje o przeznaczeniu terenu i cenę przekażemy telefonicznie."]),
]

C = dict(
    key="alfa",
    uklad=dict(hero="foto", oferty="przewijane", uslugi="lista", kroki="karty", onas="cytat", faq="boczne", kontakt="ciemny", ksztalt="ostry", rogi="ostry", tlo="bialy", kolejnosc=["oferty", "uslugi", "kroki", "zalety", "onas", "pas", "faq"]), slug=SLUG, name="Alfa Nieruchomości", tel="+48746671172", tel_h="74 667 11 72", mail="alfaswidnica@gmail.com",
    logo=Z + "d7fe438b9a4e4a180023.jpg", logo_bg="#000000", logo_h=30, logo_w=190,
    br="#e30613", br_dk="#b0000e", br_tx="#c00010", br_on_dk="#ff3b45", br_soft="#fdecec",
    fd="inter-tight", fb="inter", wd=800, ls="-.045em",
    title="Alfa Nieruchomości Świdnica - sprzedaż, kupno, wynajem, kredyt i wycena",
    desc="Biuro nieruchomości w Świdnicy przy pl. św. Małgorzaty. Sprzedaż, kupno, wynajem, kredyt i wycena w jednym biurze. Zadzwoń: 74 667 11 72.",
    hero=dict(img=Z + "fe8c48fbb86a685b2c07.webp", alt="Rynek w Świdnicy", pogladowe=True, lab="Biuro nieruchomości w Świdnicy",
              h1='Sprzedaż, kupno, wynajem. <span class="hl">Od A do Z.</span>',
              p="Prowadzimy Cię od pierwszej rozmowy aż do aktu notarialnego. Kredyt i wycenę załatwisz u nas w tym samym biurze."),
    stats=[("6", "usług w jednym biurze"), ("4", "kroki od rozmowy do aktu"), ("PL / EN", "obsługa w 2 językach")],
    oferty=OFERTY, oferty_h="Aktualne oferty", oferty_p="Domy, działki i lokale na sprzedaż i wynajem w Świdnicy i okolicy.",
    tabs=[("sale", "Sprzedaż"), ("rent", "Wynajem")],
    zalety=[("pin", "Biuro przy rynku", "Pl. św. Małgorzaty 22 w Świdnicy. Wpadnij bez umawiania w godzinach pracy.", None, ""),
            ("bank", "Kredyt w tym samym biurze", "Doradca skompletuje z Tobą dokumenty i będzie śledzić procedurę w banku.", None, ""),
            ("shield", "Licencja i zaplecze", "Licencjonowany pośrednik, rzeczoznawca, notariusze i geodeci pod ręką.", None, "")],
    zalety_h="Wszystko w jednym biurze",
    uslugi=[("home", "Sprzedaż nieruchomości", "Przygotujemy ofertę, pokażemy ją kupującym, poprowadzimy negocjacje i przypilnujemy formalności aż do aktu."),
            ("search", "Kupno i rynek pierwotny", "Wyszukamy mieszkania, domy, działki i lokale, także od deweloperów, i pomożemy wynegocjować warunki."),
            ("key", "Wynajem i dzierżawa", "Wynajmujemy mieszkania, domy, lokale, hale i magazyny. Pośredniczymy też w dzierżawie działek."),
            ("users", "Zamiana mieszkań i domów", "Chcesz zamienić mieszkanie lub dom na inny? Szukamy dopasowanych ofert zamiany."),
            ("bank", "Pomoc w kredycie", "Doradca spotka się z Tobą w biurze albo w domu i przeprowadzi przez procedurę w banku."),
            ("doc", "Wycena nieruchomości", "Współpracujemy z rzeczoznawcą, którego operaty akceptują banki finansujące zakup na kredyt.")],
    uslugi_h="Prowadzimy całą transakcję", uslugi_p="Mieszkania, domy, działki, lokale, hale i magazyny w Świdnicy i okolicach. Nie tylko ogłoszenie.",
    uslugi_img=Z + "4c179969837d390cbc1b.webp", uslugi_alt="Jasny salon w mieszkaniu", uslugi_pg=True,
    kroki=[("Rozmowa", "Dzwonisz albo wpadasz na pl. św. Małgorzaty. Ustalamy, czego szukasz albo co chcesz sprzedać."),
           ("Oferty i oglądanie", "Przygotowujemy ofertę Twojej nieruchomości albo wybieramy propozycje i umawiamy oglądanie."),
           ("Negocjacje i kredyt", "Negocjujemy warunki. Jeśli potrzebujesz kredytu, pomagamy w dokumentach i wycenie dla banku."),
           ("Umowa u notariusza", "Współpracujemy z notariuszami i geodetami. Jesteśmy z Tobą aż do podpisania umowy.")],
    about=dict(h="Lokalne biuro przy rynku", img=Z + "df613b6c19a856cc20b1.webp", alt="Dom jednorodzinny", pg=True,
               ps=["Alfa Nieruchomości to licencjonowane biuro pośrednictwa prowadzone przez Jędrzeja Myszewskiego wraz z zespołem.",
                   "Do każdego klienta podchodzimy indywidualnie. Współpracujemy z rzeczoznawcami, notariuszami i geodetami, więc wiele spraw załatwisz w jednym miejscu. Obsługujemy też po angielsku."],
               ppl=[("Jędrzej Myszewski", "Licencjonowany pośrednik", "+48660573115", "660 573 115")]),
    faq=[("Ile kosztuje współpraca z biurem?", "Wysokość prowizji zależy od rodzaju nieruchomości i transakcji. Szczegóły podamy w rozmowie. Przy części ofert kupujący nie płaci prowizji."),
         ("Czy pomożecie mi dostać kredyt hipoteczny?", "Tak. Doradca pomoże skompletować dokumenty, a biuro będzie śledzić procedurę bankową i umówi rzeczoznawcę."),
         ("Czy bank przyjmie wycenę od waszego rzeczoznawcy?", "Tak. Współpracujemy z rzeczoznawcą majątkowym, którego operaty akceptują banki finansujące zakup na kredyt."),
         ("Jakie nieruchomości obsługujecie?", "Mieszkania, domy, działki, lokale i obiekty użytkowe oraz hale i magazyny. Sprzedaż, wynajem, dzierżawa i zamiana w Świdnicy i okolicach."),
         ("Czy mogę przyjść poza godzinami pracy?", "Biuro jest otwarte pn.-pt. 9:10-17:00 i w soboty 11:00-13:00. Inną godzinę spotkania ustalisz telefonicznie.")],
    band=dict(h="Masz nieruchomość w Świdnicy?", p="Zadzwoń albo wpadnij na pl. św. Małgorzaty. Powiemy, jak ją sprzedać lub wynająć.", img=Z + "55ee0676eab233ae1a22.webp", pg=True),
    biura=[("Świdnica", "pl. św. Małgorzaty 22, 58-100 Świdnica<br>pn.-pt. 9:10-17:00, sob. 11:00-13:00<br>Jędrzej Myszewski: 660 573 115")],
    lead_opts=["Chcę sprzedać nieruchomość", "Chcę kupić", "Wynajem", "Kredyt", "Wycena", "Zamiana"],
    admin="Alfa Nieruchomości", stopka="Biuro nieruchomości w Świdnicy. Sprzedaż, kupno, wynajem, zamiana, kredyt i wycena w jednym miejscu.",
    legal="Alfa Nieruchomości, pl. św. Małgorzaty 22, 58-100 Świdnica.",
    nav=[("oferty", "Oferty"), ("uslugi", "Usługi"), ("o-nas", "O nas"), ("pytania", "Pytania"), ("kontakt", "Kontakt")],
)
styl2.zbuduj(C)

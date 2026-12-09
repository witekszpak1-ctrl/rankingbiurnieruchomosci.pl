#!/usr/bin/env python3
"""Demo B&S Nieruchomości, Braniewo - styl v2 (demo-wspolne/styl2.py, Witek 9.12.2026).
Kolory z marki: złote logo (przezroczyste PNG) na onyksie, złoto #e0b23a na przyciskach. Dane: flyilo-stan strona:b-s-nieruchomosci.
"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "demo-wspolne"))
import styl2

SLUG = "b-s-nieruchomosci"
Z = f"/api/zdjecia/{SLUG}/"
C = dict(
    key="bs",
    uklad=dict(hero="split", oferty="siatka", uslugi="lista", kroki="os", onas="cytat", faq="srodek", kontakt="karty", ksztalt="ostry", rogi="ostry", tlo="cieply", kolejnosc=["oferty", "uslugi", "onas", "kroki", "zalety", "faq", "pas"]), slug=SLUG, name="B&S Nieruchomości", tel="+48500255124", tel_h="500 255 124", mail="kontakt@bsnieruchomosci.pl",
    logo=f"/api/logo/{SLUG}", logo_bg="#141416", logo_h=44, logo_w=115,
    br="#e0b23a", br_dk="#c99a22", br_tx="#8f6a10", br_on_dk="#f0c75a", br_soft="#fbf3df",
    fd="fraunces", fb="inter", wd=600, ls="-.025em",
    title="B&S Nieruchomości Braniewo - sprzedaż, kupno i wynajem nieruchomości",
    desc="Biuro nieruchomości w Braniewie. Domy, mieszkania, działki, gospodarstwa i lokale w powiecie braniewskim i elbląskim. Zadzwoń: 500 255 124.",
    hero=dict(img=Z + "0d897bdf17949b03d7f0.jpg", alt="Dom jednorodzinny w okolicy Braniewa", lab="Braniewo, Frombork i okolice",
              h1='Sprzedaj lub kup nieruchomość <span class="hl">w Braniewie</span>',
              p="Domy, mieszkania, działki i gospodarstwa w powiecie braniewskim i elbląskim. Rozmawiasz bezpośrednio z właścicielami biura."),
    oferty=[dict(id="1", title="Mieszkanie w wysokim standardzie", place="Braniewo", price="Cena na zapytanie", note="zadzwoń, podamy cenę",
                 tag="Sprzedaż", specs=[("Powierzchnia", "77,52 m²"), ("Rodzaj", "Mieszkanie")],
                 zdjecia=[Z + "c1a6c6ebe3a4dcfe67ba.jpg", Z + "650479135536db4f6c5f.jpg", Z + "21adbc5a8807063bc24d.jpg"],
                 desc=["Mieszkanie o powierzchni 77,52 m² w Braniewie, wykończone w wysokim standardzie.",
                       "Pełny opis, zdjęcia wszystkich pomieszczeń i cenę przekażemy telefonicznie lub mailowo. Chętnie pokażemy mieszkanie na miejscu."])],
    oferty_h="Aktualna oferta",
    zalety=[("pin", "Znamy lokalny rynek", "Braniewo, Frombork i okoliczne gminy to nasz teren na co dzień.", None, ""),
            ("shield", "Zaplecze prawne", "Doświadczenie z pracy w kancelariach radców prawnych w Trójmieście i Elblągu.", None, ""),
            ("users", "Rozmawiasz z właścicielami", "Telefon odbierają Patryk i Magda, wspólnicy biura.", None, "")],
    zalety_h="Biuro, które zna Braniewo",
    uslugi=[("home", "Sprzedaż nieruchomości", "Przygotujemy ofertę domu, mieszkania lub działki, pokażemy ją kupującym i poprowadzimy negocjacje."),
            ("search", "Kupno domu lub mieszkania", "Znajdziemy dom albo mieszkanie w Braniewie i okolicy, dopasowane do Twoich potrzeb i budżetu."),
            ("key", "Wynajem", "Pośredniczymy w wynajmie domów i mieszkań. Łączymy właścicieli z najemcami."),
            ("land", "Działki budowlane", "Działki w Braniewie i okolicznych miejscowościach, także z wydanymi warunkami zabudowy."),
            ("spark", "Grunty rolne i gospodarstwa", "Sprzedaż gruntów rolnych, siedlisk i gospodarstw w powiecie braniewskim."),
            ("build", "Lokale użytkowe i hale", "Lokale pod biuro, sklep lub usługi oraz hale na sprzedaż i wynajem.")],
    uslugi_h="Pomożemy przy każdej nieruchomości", uslugi_p="Od mieszkania w bloku po gospodarstwo pod Fromborkiem. Jedno biuro, jedna rozmowa.",
    uslugi_img=Z + "6bf70495f8c8e79aa021.jpg", uslugi_alt="Braniewo z lotu ptaka",
    kroki=[("Rozmowa", "Dzwonisz lub zostawiasz numer. Pytamy, czego szukasz albo co chcesz sprzedać."),
           ("Przygotowanie", "Oglądamy nieruchomość, sprawdzamy dokumenty i przygotowujemy ofertę lub listę propozycji."),
           ("Prezentacje i negocjacje", "Umawiamy oglądanie, odpowiadamy na pytania i prowadzimy rozmowy o cenie."),
           ("Finał transakcji", "Pomagamy przygotować się do umowy i jesteśmy z Tobą aż do podpisania aktu.")],
    about=dict(h="Biuro prowadzą Patryk i Magda", img=Z + "4c2289a293b9d548ea23.webp", alt="Przekazanie kluczy", pg=True,
               ps=["B&S Nieruchomości to biuro wspólników Patryka Bogdanowicza i Magdaleny Semkiw z siedzibą w Braniewie. Działamy w powiecie braniewskim i elbląskim.",
                   "Doświadczenie zdobyliśmy w kancelariach radców prawnych w Trójmieście i Elblągu oraz jako agent i broker ubezpieczeniowy. Dlatego dobrze znamy formalności i negocjacje."],
               ppl=[("Patryk Bogdanowicz", "Wspólnik", "+48500255124", "500 255 124"), ("Magdalena Semkiw", "Wspólniczka", "+48530252600", "530 252 600")]),
    faq=[("Na jakim obszarze działacie?", "Mamy siedzibę w Braniewie i działamy w powiecie braniewskim i elbląskim, m.in. w Braniewie, Fromborku i okolicznych gminach."),
         ("Ile kosztuje pośrednictwo?", "Wynagrodzenie biura zależy od rodzaju nieruchomości i zakresu usługi. Szczegóły przedstawimy w rozmowie, zanim podpiszemy umowę."),
         ("Jakie dokumenty są potrzebne do sprzedaży?", "Zwykle dokument potwierdzający własność i numer księgi wieczystej, a przy działkach także informacje o przeznaczeniu terenu."),
         ("Czy pomagacie przy wynajmie?", "Tak, pośredniczymy w wynajmie domów i mieszkań. Zadzwoń, a opowiemy, jak to wygląda w Twoim przypadku."),
         ("Jak długo trwa sprzedaż nieruchomości?", "To zależy od rodzaju nieruchomości, lokalizacji i ceny. Po oględzinach powiemy, czego realnie można się spodziewać.")],
    band=dict(h="Masz nieruchomość w Braniewie?", p="Zadzwoń, umówimy się na oględziny i powiemy, jak ją sprzedać.", img=Z + "1d43e4256d7f80322df5.jpg"),
    biura=[("Braniewo", "14-500 Braniewo<br>Patryk: 500 255 124<br>Magda: 530 252 600")],
    lead_opts=["Chcę sprzedać nieruchomość", "Chcę kupić dom lub mieszkanie", "Szukam działki", "Wynajem", "Grunt rolny lub gospodarstwo", "Lokal użytkowy"],
    admin="Bogdanowicz & Semkiw s.c.", stopka="Pośrednictwo w obrocie nieruchomościami w Braniewie, Fromborku i okolicy. Domy, mieszkania, działki, grunty i lokale.",
    legal="Pośrednictwo w obrocie nieruchomościami Bogdanowicz & Semkiw s.c., Braniewo.",
    nav=[("oferty", "Oferta"), ("uslugi", "Usługi"), ("o-nas", "O nas"), ("pytania", "Pytania"), ("kontakt", "Kontakt")],
)
styl2.zbuduj(C)

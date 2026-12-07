import type { BlogPost } from "../types";

/**
 * Gotowe materiały dla branży "biura nieruchomości": takie same na każdej stronie z tej branży.
 * Artykuły są przykładowe (strona ma noindex, dopóki klient ich nie podmieni). Frazy to szablony bez liczby wyszukań,
 * bo nie mamy jeszcze danych o wolumenach; nie wymyślamy ich.
 */

export const POSTS: BlogPost[] = [
  {
    slug: "jak-przygotowac-mieszkanie-do-sprzedazy",
    title: "Jak przygotować mieszkanie do sprzedaży",
    lead: "Kilka prostych kroków, dzięki którym mieszkanie lepiej wygląda na zdjęciach i podczas prezentacji, a rozmowa o cenie jest łatwiejsza.",
    minutes: 4,
    body: `Kupujący decyduje w pierwszych sekundach: najpierw patrząc na zdjęcia w ogłoszeniu, potem w drzwiach mieszkania. Dobre przygotowanie nie wymaga remontu. Wystarczy, że wnętrze będzie czyste, jasne i neutralne, a dokumenty gotowe przed pierwszą prezentacją.

## Zrób miejsce

Schowaj drobiazgi z blatów, półek i parapetów. Zdejmij z lodówki magnesy i kartki, ogranicz liczbę zdjęć rodzinnych. Puste powierzchnie sprawiają, że pomieszczenia wydają się większe, a kupujący łatwiej wyobraża sobie w nich własne rzeczy.

## Napraw drobiazgi

Cieknący kran, luźna klamka, przepalona żarówka czy odpryśnięta farba to sygnał, że mieszkanie może mieć poważniejsze zaniedbania. Takie usterki kosztują niewiele, a ich naprawa zabiera argumenty do negocjowania ceny.

## Postaw na światło i porządek

- Umyj okna i odsłoń je przed prezentacją.
- Włącz wszystkie światła, także w łazience i przedpokoju.
- Przewietrz mieszkanie i zadbaj o neutralny zapach.
- Uporządkuj balkon, piwnicę i komórkę lokatorską, bo kupujący też je oglądają.

## Profesjonalne zdjęcia

Ogłoszenie z jasnymi, równymi zdjęciami zrobionymi w dzień przyciąga więcej zapytań niż zdjęcia z telefonu robione wieczorem. Warto dołożyć rzut mieszkania z wymiarami, bo kupujący często o niego pytają.

## Przygotuj dokumenty wcześniej

Numer księgi wieczystej, dokument nabycia i zaświadczenia ze wspólnoty lub spółdzielni warto mieć przed pierwszą prezentacją. Gdy pojawi się zdecydowany kupujący, nie stracisz czasu na kompletowanie papierów.

## Ustal cenę na podstawie transakcji

Ceny w ogłoszeniach to oczekiwania sprzedających, a nie ceny, za które mieszkania się sprzedały. Wycena oparta na transakcjach z okolicy pozwala uniknąć zbyt wysokiej ceny na starcie, przez którą oferta wisi miesiącami.`,
  },
  {
    slug: "dokumenty-do-sprzedazy-mieszkania",
    title: "Jakie dokumenty są potrzebne do sprzedaży mieszkania",
    lead: "Lista dokumentów, o które poprosi kupujący, bank i notariusz. Sprawdź, co masz, a co trzeba zamówić.",
    minutes: 5,
    body: `Komplet dokumentów zależy od rodzaju prawa do mieszkania i od tego, w jaki sposób zostało nabyte. Poniżej najczęstszy zestaw. Notariusz, u którego umówisz akt, zwykle przesyła własną listę, więc warto ją porównać z tą poniżej.

## Podstawa

- Numer księgi wieczystej. Notariusz sprawdzi w niej właściciela, hipotekę i ewentualne obciążenia.
- Dokument nabycia: akt notarialny umowy kupna, umowy darowizny albo dokument potwierdzający nabycie spadku.
- Dowody osobiste sprzedających.

## Zaświadczenia

- Zaświadczenie ze wspólnoty mieszkaniowej albo spółdzielni o braku zaległości w opłatach.
- Zaświadczenie o braku osób zameldowanych w lokalu.
- Przy spółdzielczym własnościowym prawie do lokalu bez księgi wieczystej: zaświadczenie ze spółdzielni o przysługującym prawie.
- Przy mieszkaniu z hipoteką: zaświadczenie z banku o kwocie zadłużenia i zgoda banku na wykreślenie hipoteki po spłacie.

## Świadectwo charakterystyki energetycznej

Od 28 kwietnia 2023 roku sprzedający ma obowiązek przekazać kupującemu świadectwo charakterystyki energetycznej. Sporządza je uprawniona osoba, a dokument jest ważny przez kilka lat, więc warto sprawdzić, czy wcześniej wydane świadectwo jest nadal aktualne.

## Mieszkanie ze spadku lub darowizny

Gdy mieszkanie pochodzi ze spadku albo darowizny, notariusz może poprosić o zaświadczenie z urzędu skarbowego o zapłacie albo zwolnieniu z podatku od spadków i darowizn.

## Podatek po sprzedaży

Jeżeli sprzedajesz mieszkanie przed upływem pięciu lat, licząc od końca roku, w którym je nabyłeś, możesz musieć zapłacić podatek dochodowy. Przepisy przewidują zwolnienie, gdy pieniądze ze sprzedaży wydasz na własne cele mieszkaniowe. Zasady i terminy warto sprawdzić z doradcą podatkowym przed podpisaniem umowy.

Artykuł ma charakter informacyjny i nie zastępuje porady prawnej ani podatkowej. Przepisy mogą się zmieniać.`,
  },
  {
    slug: "sprzedaz-mieszkania-z-biurem-czy-samodzielnie",
    title: "Sprzedaż mieszkania z biurem czy samodzielnie",
    lead: "Co realnie robi pośrednik, ile pracy zostaje po Twojej stronie przy sprzedaży bez biura i na co uważać w umowie pośrednictwa.",
    minutes: 4,
    body: `Samodzielna sprzedaż kusi brakiem wynagrodzenia dla pośrednika. W praktyce oznacza jednak sporo pracy: odbieranie telefonów, prezentacje, negocjacje i pilnowanie formalności. Dobre biuro przejmuje te zadania i odpowiada za bezpieczny przebieg transakcji.

## Co robi pośrednik

- Wycenia mieszkanie na podstawie transakcji z okolicy.
- Przygotowuje ofertę: zdjęcia, opis, rzut i publikację na portalach.
- Odbiera telefony i umawia prezentacje z kupującymi, którzy naprawdę szukają.
- Negocjuje cenę i warunki, także termin wydania mieszkania.
- Kompletuje dokumenty, umawia notariusza i pilnuje terminów umowy przedwstępnej i przyrzeczonej.

## Kiedy sprzedaż samodzielna ma sens

Gdy masz czas na telefony i prezentacje, znasz rynek w swojej okolicy i swobodnie czujesz się w rozmowach o pieniądzach. Wtedy warto i tak skorzystać z pomocy notariusza przy umowie przedwstępnej oraz dokładnie sprawdzić kupującego i źródło jego finansowania.

## Umowa pośrednictwa

Umowa pośrednictwa musi mieć formę pisemną albo elektroniczną. Zanim ją podpiszesz, sprawdź:

- czy to umowa otwarta, czy na wyłączność i na jak długo,
- jakie jest wynagrodzenie i kiedy staje się należne,
- jakie działania biuro zobowiązuje się wykonać,
- czy pośrednik ma obowiązkowe ubezpieczenie OC.

## Koszty po stronie kupującego

Przy zakupie mieszkania z rynku wtórnego kupujący co do zasady płaci podatek od czynności cywilnoprawnych. Osoby kupujące pierwsze mieszkanie mogą być z niego zwolnione po spełnieniu warunków z ustawy. Dobre biuro wyjaśni te koszty obu stronom przed umową przedwstępną, dzięki czemu negocjacje są spokojniejsze.`,
  },
];

export type City = { name: string; loc: string };

/** Miasta z formą miejscownika ("w Krakowie"), do fraz typu "biuro nieruchomości w Krakowie". */
export const CITIES: City[] = [
  { name: "Warszawa", loc: "w Warszawie" },
  { name: "Kraków", loc: "w Krakowie" },
  { name: "Wrocław", loc: "we Wrocławiu" },
  { name: "Łódź", loc: "w Łodzi" },
  { name: "Poznań", loc: "w Poznaniu" },
  { name: "Gdańsk", loc: "w Gdańsku" },
  { name: "Gdynia", loc: "w Gdyni" },
  { name: "Sopot", loc: "w Sopocie" },
  { name: "Szczecin", loc: "w Szczecinie" },
  { name: "Bydgoszcz", loc: "w Bydgoszczy" },
  { name: "Toruń", loc: "w Toruniu" },
  { name: "Lublin", loc: "w Lublinie" },
  { name: "Białystok", loc: "w Białymstoku" },
  { name: "Katowice", loc: "w Katowicach" },
  { name: "Gliwice", loc: "w Gliwicach" },
  { name: "Sosnowiec", loc: "w Sosnowcu" },
  { name: "Częstochowa", loc: "w Częstochowie" },
  { name: "Rzeszów", loc: "w Rzeszowie" },
  { name: "Kielce", loc: "w Kielcach" },
  { name: "Radom", loc: "w Radomiu" },
  { name: "Olsztyn", loc: "w Olsztynie" },
  { name: "Opole", loc: "w Opolu" },
  { name: "Zielona Góra", loc: "w Zielonej Górze" },
];

export type PhraseGroup = { name: string; where: string; templates: string[] };

/** {M} = miasto w mianowniku, {L} = miasto z przyimkiem w miejscowniku. Grupa bez {M} i {L} jest wspólna dla miast. */
export const PHRASE_GROUPS: PhraseGroup[] = [
  {
    name: "Główne",
    where: "Strona główna: tytuł, nagłówek, pierwszy akapit",
    templates: [
      "biuro nieruchomości {M}",
      "biuro nieruchomości {L}",
      "agencja nieruchomości {M}",
      "pośrednik nieruchomości {M}",
      "najlepsze biuro nieruchomości {M}",
      "biuro nieruchomości {M} opinie",
    ],
  },
  {
    name: "Sprzedaż",
    where: "Podstrona lub sekcja: sprzedaż",
    templates: ["sprzedaż mieszkania {M}", "sprzedam mieszkanie {M}", "jak sprzedać mieszkanie {L}", "sprzedaż domu {M}", "pośrednik sprzedaż mieszkania {M}"],
  },
  {
    name: "Wycena",
    where: "Formularz wyceny i sekcja: wycena",
    templates: ["wycena mieszkania {M}", "wycena nieruchomości {M}", "ile jest warte mieszkanie {L}", "darmowa wycena mieszkania {M}"],
  },
  {
    name: "Zakup",
    where: "Sekcja: oferty",
    templates: ["mieszkania na sprzedaż {M}", "domy na sprzedaż {M}", "kupię mieszkanie {M}", "mieszkania z rynku wtórnego {M}"],
  },
  {
    name: "Wynajem",
    where: "Podstrona lub sekcja: wynajem",
    templates: ["wynajem mieszkań {M}", "mieszkanie na wynajem {M}", "zarządzanie najmem {M}", "wynajmę mieszkanie {M}"],
  },
  {
    name: "Poradnik",
    where: "Artykuły na blogu",
    templates: [
      "jak przygotować mieszkanie do sprzedaży",
      "dokumenty do sprzedaży mieszkania",
      "świadectwo charakterystyki energetycznej przy sprzedaży mieszkania",
      "podatek od sprzedaży mieszkania",
      "umowa pośrednictwa w sprzedaży nieruchomości",
      "sprzedaż mieszkania bez pośrednika",
    ],
  },
];

export function phrasesFor(city: City): { group: PhraseGroup; phrases: string[] }[] {
  return PHRASE_GROUPS.map((group) => ({
    group,
    phrases: group.templates.map((t) => t.replaceAll("{M}", city.name).replaceAll("{L}", city.loc)),
  }));
}

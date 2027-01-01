/**
 * Portal nr 9: kliniki medycyny estetycznej i chirurgii plastycznej (plan z 28.11.2026: pozycja 15). Jeden ranking i cztery
 * kategorie potwierdzone przez właściciela 31.12.2026: medycyna estetyczna, chirurgia plastyczna, dermatologia i lasery,
 * przeszczep włosów. Bez salonów kosmetycznych. Nazwa z domeny rankingklinikestetycznych.pl (właściciel kupił ją 31.12.2026).
 * Dane: branża "estetyka" w bazie (listings.vertical_id). Typ schema.org: MedicalClinic.
 * Podmioty lecznicze i lekarze: przed publikacją opinia prawna (docs/geo/branza-estetyka.md). Portal nie ocenia leczenia.
 */
import { servicePortal } from "./service-portal";

export const estetyka = servicePortal({
  slug: "estetyka",
  pulseSite: "", // licznik WitekCRM: klucz dopisujemy po podłączeniu domeny
  brand: "Ranking Klinik Estetycznych",
  siteName: "Ranking klinik estetycznych",
  shortName: "RK",
  rankingWeights: { rejestr: 20, staz: 6, jawnosc_cennika: 16, spojnosc_danych: 6, zakres_uslug: 12, informacje: 12, opinie_google: 14 },
  schemaType: "MedicalClinic",
  profileAnchor: "klinika",
  trackingContentType: "klinika_estetyczna",
  catalogView: {
    goals: {},
    filters: {
      estetyczna: { label: "Medycyna estetyczna", group: "aesthetic" },
      plastyczna: { label: "Chirurgia plastyczna", group: "plastic" },
      dermatologia: { label: "Dermatologia i lasery", group: "derma" },
      wlosy: { label: "Przeszczep włosów", group: "hair" },
      cennik: { label: "Jawny cennik", group: null },
    },
  },
  // Cztery kategorie portalu w tej kolejności stoją też na stronie głównej (components/portale/estetyka.tsx).
  serviceGroups: [
    { key: "aesthetic", label: "medycyna estetyczna", re: /medycyn\w* estetyczn|botoks|botulin|hialuron|mezoterap|wype[łl]niacz|stymulator|osocz|nici (?:lift|pdo|haczyk)|powi[ęe]kszani\w* ust|modelowani\w* ust|lipoliz/i },
    { key: "plastic", label: "chirurgia plastyczna", re: /chirurgi\w* (?:plastyczn|estetyczn)|plastyk\w|korekcj\w* (?:nosa|powiek|uszu|piersi)|powi[ęe]kszani\w* piersi|podniesieni\w* piersi|liposukcj|blefaroplast|rynoplast|abdominoplast|ginekomast|lifting\w* chirurg/i },
    { key: "derma", label: "dermatologia i laseroterapia", re: /dermatolog|laser|blizn|przebarwie|naczynk|tr[ąa]dzik|depilacj|znami\w|peeling\w* (?:medyczn|chemiczn)/i },
    { key: "hair", label: "przeszczep włosów", re: /(?:przeszczep|transplantacj)\w* w[łl]os|\bfue\b|\bfut\b|trycholog|[łl]ysien/i },
  ],
  traits: [
    { key: "konsultacja", label: "Konsultacja lekarska przed zabiegiem" },
    { key: "rezerwacja_online", label: "Umawianie online" },
    { key: "raty", label: "Płatność w ratach" },
    { key: "dermatolog", label: "Dermatolog w zespole" },
    { key: "chirurg_plastyk", label: "Chirurg plastyk w zespole" },
    { key: "blok_operacyjny", label: "Własny blok operacyjny" },
    { key: "laser", label: "Zabiegi laserowe" },
  ],
  terms: {
    firm: { one: "klinika", few: "kliniki", many: "klinik", genOne: "kliniki" },
    phrase: {
      one: "klinika medycyny estetycznej",
      few: "kliniki medycyny estetycznej",
      many: "klinik medycyny estetycznej",
      genOne: "kliniki medycyny estetycznej",
      datOne: "klinice medycyny estetycznej",
      accOne: "klinikę medycyny estetycznej",
      locPl: "klinikach medycyny estetycznej",
    },
    domainGen: "medycyny estetycznej",
    expert: "lekarz",
    expertFull: "lekarz medycyny estetycznej",
    synonym: { few: "kliniki", gen: "klinik" },
    fee: { nom: "cena zabiegu", nomPl: "ceny zabiegów", genPl: "zabiegów" },
    company: { one: "placówka", few: "placówki", many: "placówek" },
    unit: { gender: "f", sg: { nom: "klinika", gen: "kliniki", dat: "klinice", acc: "klinikę", ins: "kliniką", loc: "klinice" }, pl: { nom: "kliniki", gen: "klinik", dat: "klinikom", acc: "kliniki", ins: "klinikami", loc: "klinikach" } },
  },
  headerCta: "Znajdź klinikę",
  forFirms: "Dla klinik",
  none: "Żadna z",
  homeHeroLead:
    "Medycyna estetyczna, chirurgia plastyczna, dermatologia i przeszczep włosów. Porównaj kliniki w swoim mieście: zakres zabiegów, jawne ceny, dane z rejestrów i opinie w Google.",
  homeOrder: ["steps", "ranking", "cities"],
  homeStepsHeading: "Od pytania do konsultacji",
  homeSteps: [
    { title: "Wybierz miasto i rodzaj zabiegu", text: "Na liście kliniki z Twojego miasta zawęzisz do medycyny estetycznej, chirurgii plastycznej, dermatologii i laserów albo przeszczepu włosów." },
    { title: "Porównaj ceny i informacje", text: "Profil pokazuje zabiegi i ceny, które klinika sama podaje na swojej stronie, dane z rejestru oraz ocenę z Map Google." },
    { title: "Umów konsultację z lekarzem", text: "Zadzwoń albo wyślij zapytanie. O tym, czy zabieg jest dla Ciebie, decyduje lekarz po badaniu i rozmowie, a nie miejsce w rankingu." },
  ],
  homeWhyLead:
    "Sprawdzamy stronę kliniki i szukamy jej danych w rejestrach publicznych. Jeśli nie udało się ich potwierdzić, widać to na profilu.",
  homeWhyRegistry: "NIP ze strony porównujemy z KRS i wykazem VAT. Wynik jest na profilu kliniki.",
  methodologyNote:
    "Ranking nie ocenia jakości leczenia, efektów zabiegów ani kwalifikacji lekarzy i nie zastępuje porady lekarskiej. Opisuje wyłącznie dane ze stron placówek, z rejestrów publicznych i z Map Google: staż, jawność cennika, zakres zabiegów, informacje dla pacjenta i opinie. Salonów kosmetycznych nie ma w katalogu.",
  extraFaq: [
    { q: "Czy ranking ocenia lekarzy albo efekty zabiegów?", a: "Nie. Ranking opisuje dane ze stron i rejestrów: staż, jawność cennika, zakres zabiegów, informacje dla pacjenta i opinie z Map Google. Nie ocenia leczenia i nie zastępuje porady lekarza." },
    { q: "Jakie kliniki są w katalogu?", a: "Placówki, które wykonują zabiegi medycyny estetycznej, chirurgii plastycznej, dermatologii i laseroterapii albo przeszczep włosów. Jedna klinika może być w kilku kategoriach. Salonów kosmetycznych nie dodajemy." },
  ],
  priceThing: "zabieg medycyny estetycznej",
  noRatesTail: "cenę konsultacji i zabiegu trzeba ustalić bezpośrednio z placówką.",
  contractName: "wycena po konsultacji",
  leadCta: "Zapytaj o konsultację",
  notPartyShort:
    "Nie jesteśmy placówką medyczną, nie udzielamy porad lekarskich i nie jesteśmy stroną umów, które zawierasz z klinikami.",
  notPartyLong:
    "Operator nie prowadzi działalności leczniczej, nie udziela porad lekarskich i nie jest stroną umów zawieranych między Użytkownikami a Klinikami.",
  serviceExamples: "medycyna estetyczna, chirurgia plastyczna, dermatologia, laseroterapia, przeszczep włosów i inne",
  priceSectionHeading: "Ceny konsultacji i zabiegów",
  leadTopics: {
    kupno: "Medycyna estetyczna",
    sprzedaz: "Chirurgia plastyczna",
    wynajem: "Dermatologia i lasery",
    najem: "Przeszczep włosów",
    wycena: "Cena konsultacji lub zabiegu",
    inne: "Inna sprawa",
  },
  // Wiadomości bez pól na stan zdrowia: portal nie zbiera danych medycznych.
  leadMessage: (topic, where) => {
    switch (topic) {
      case "kupno":
        return `Dzień dobry, szukam kliniki ${where} na konsultację z medycyny estetycznej. Proszę o kontakt i informację o terminach.`;
      case "sprzedaz":
        return `Dzień dobry, szukam kliniki ${where} na konsultację z chirurgii plastycznej. Proszę o kontakt i informację o terminach.`;
      case "wynajem":
        return `Dzień dobry, szukam kliniki ${where} na konsultację dermatologiczną lub zabieg laserowy. Proszę o kontakt i informację o terminach.`;
      case "najem":
        return `Dzień dobry, szukam kliniki ${where} na konsultację w sprawie przeszczepu włosów. Proszę o kontakt i informację o terminach.`;
      case "wycena":
        return `Dzień dobry, proszę o informację o cenie konsultacji i zabiegów ${where} oraz o kontakt.`;
      case "inne":
        return "Dzień dobry, proszę o kontakt w sprawie usług kliniki.";
      default:
        return "Dzień dobry, proszę o informacje o konsultacjach i cenniku kliniki oraz o kontakt.";
    }
  },
  guide: (c, h) => [
    `Zacznij od rodzaju zabiegu. Inną placówkę wybierzesz do medycyny estetycznej, inną do operacji plastycznej, leczenia skóry laserem czy przeszczepu włosów.${h.groups}`,
    `Zapytaj, kto wykona zabieg, i sprawdź tę osobę w Centralnym Rejestrze Lekarzy na stronie Naczelnej Izby Lekarskiej. Specjalizację, na przykład z chirurgii plastycznej albo dermatologii, też tam widać.`,
    `Poproś o pełny koszt na piśmie: konsultację, zabieg, znieczulenie, preparat i wizyty kontrolne. ${h.prices}`,
    `Na konsultacji zapytaj o przeciwwskazania, możliwe powikłania i o to, kto pomoże Ci po zabiegu. Daj sobie czas do namysłu, bo decyzja nie musi zapaść na pierwszej wizycie.`,
    `Na koniec sprawdź placówkę w rejestrze. ${h.registry} Nasz ranking nie ocenia jakości leczenia.`,
  ],
  trust: {
    question: "Jak sprawdzić klinikę medycyny estetycznej?",
    answer: (c) =>
      `Sprawdź placówkę w Rejestrze Podmiotów Wykonujących Działalność Leczniczą, lekarza w Centralnym Rejestrze Lekarzy, a NIP w wykazie podatników VAT lub w KRS. Nasz ranking nie ocenia jakości leczenia. W naszym katalogu ${
        c.confirmed === c.n ? "wszystkie kliniki z tego miasta mają" : `${c.confirmed} z ${c.unitsGen(c.n)} ${c.where} ma`
      } potwierdzenie w rejestrze firm, oznaczone na profilu.`,
  },
  factors: {
    question: "Od czego zależy cena zabiegu?",
    answer:
      "Od rodzaju zabiegu, użytego preparatu lub urządzenia, wielkości leczonego obszaru i liczby wizyt, a przy operacji także od znieczulenia i pobytu w klinice. Zapytaj, czy cena obejmuje konsultację i wizyty kontrolne, bo często są liczone osobno.",
  },
  feeNoPrices: (where) =>
    `Kliniki ${where} w naszym katalogu nie publikują cen zabiegów, więc koszt trzeba ustalić z wybraną placówką. Poproś o wycenę na piśmie i sprawdź, czy zawiera konsultację, znieczulenie i wizyty kontrolne.`,
});

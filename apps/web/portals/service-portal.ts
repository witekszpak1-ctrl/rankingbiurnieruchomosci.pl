/**
 * Wspólna część konfiguracji portali branż usługowych (portale nr 3-8 z docs/ops/DECISIONS.md: odnawialne źródła energii
 * i klimatyzacja, remonty, budowa domów, warsztaty, przeprowadzki, weterynaria). Portal biur nieruchomości i biur
 * rachunkowych mają własne, ręcznie napisane pliki.
 *
 * Fabryka składa z danych portalu (nazwy, odmiana, teksty branżowe) cały `PortalConfig`: menu, stopkę, opisy serwisu,
 * zdania o cenach i pytania FAQ. Teksty zależne od branży (poradnik wyboru, zdania w formularzu, pytania o wiarygodność)
 * podaje plik portalu, bo każdą trzeba napisać osobno i z poprawną odmianą. Wszystkie funkcje serwisu opcjonalne są tu
 * wyłączone (oferty, blog, raporty, wyróżnienia, cele klienta, prowizje): żaden z tych portali ich nie ma.
 */
import { nounForm } from "../lib/noun";
import type {
  CityCtx,
  PortalCatalogView,
  PortalConfig,
  PortalLeadTexts,
  PortalServiceGroup,
  PortalTerms,
  PortalTrait,
} from "../lib/portal";

type LeadTopic = "kupno" | "sprzedaz" | "wynajem" | "najem" | "wycena" | "inne";

/** Zdania poradnika miasta zależne od danych katalogu, wspólne dla portali (odmiana z konfiguracji portalu). */
export type GuideHelpers = {
  /** " Wśród firm we Wrocławiu z naszego katalogu najczęściej deklarowane są: ..." albo pusty napis. */
  groups: string;
  /** Zdanie o tym, ile firm publikuje cennik. */
  prices: string;
  /** Zdanie o potwierdzeniu firm w rejestrze (po zdaniu wstępnym z pliku portalu). */
  registry: string;
};

export type ServicePortalSpec = {
  slug: string;
  /** Klucz licznika WitekCRM tej strony (publiczny). */
  pulseSite: string;
  /** Nazwa marki z domeny portalu (logo, manifest, obrazek do udostępniania): "Ranking Firm Remontowych". */
  brand: string;
  /** Nazwa serwisu w tytułach stron, stopce i danych strukturalnych: "Ranking firm remontowych". */
  siteName: string;
  shortName: string;
  /** Wagi parametrów silnika rankingu (lib/ranking.ts): tylko klucze, które silnik zna. */
  rankingWeights: Record<string, number>;
  schemaType: string;
  profileAnchor: string;
  trackingContentType: string;
  catalogView: PortalCatalogView;
  serviceGroups: PortalServiceGroup[];
  traits: PortalTrait[];
  terms: PortalTerms;
  /** Przycisk w nagłówku (biernik: "Znajdź warsztat", "Znajdź klinikę"). */
  headerCta: string;
  /** Odnośnik "dla firm" w menu i stopce (np. "Dla warsztatów"). */
  forFirms: string;
  /** Zaimek przeczący z formą rodzajową: "Żadna z", "Żaden z", "Żadne z". */
  none: string;
  homeHeroLead: string;
  /** Gdy portal pokazuje też firmy bez potwierdzenia w rejestrze, zdania w sekcji zaufania muszą to mówić. */
  homeWhyLead?: string;
  homeWhyRegistry?: string;
  /** Nagłówek sekcji "Jak to działa": "Dobra klinika weterynaryjna w trzech krokach". */
  homeStepsHeading: string;
  /** Kolejność sekcji strony głównej: różna w portalach, żeby nie wyglądały jak ten sam szablon. */
  homeOrder: ("steps" | "ranking" | "cities")[];
  /** Trzy kroki prawdziwej drogi klienta w tej branży (szukanie, porównanie, kontakt), każdy z własnym tekstem. */
  homeSteps: { title: string; text: string }[];
  /** Dodatkowe pytania FAQ strony głównej, specyficzne dla branży (dopisywane przed pytaniem o błędne dane). */
  extraFaq?: { q: string; a: string }[];
  /** Dodatkowy akapit metodologii (np. czego ranking nie ocenia). */
  methodologyNote?: string;
  /** Pytanie ceny w nagłówkach i FAQ: "Ile kosztuje ${priceThing} we Wrocławiu?" */
  priceThing: string;
  /** Zakończenie zdania "nie publikuje cen ..., więc ...". */
  noRatesTail: string;
  contractName: string;
  leadCta: string;
  /** Zdania o roli serwisu (regulamin). */
  notPartyShort: string;
  notPartyLong: string;
  serviceExamples: string;
  priceSectionHeading: string;
  leadTopics: Record<LeadTopic, string>;
  leadMessage: (topic: LeadTopic | "", where: string) => string;
  guide: (c: CityCtx, h: GuideHelpers) => string[];
  trust: { question: string; answer: (c: CityCtx) => string };
  factors: { question: string; answer: string };
  feeNoPrices: (where: string) => string;
};

/**
 * Pytania i odpowiedzi strony głównej złożone z odmiany jednostki katalogu (ta sama treść pytań w każdej branży,
 * poprawna odmiana i rodzaj gramatyczny). `forFirms` to etykieta "Dla klinik" itd., `extra` to pytania branżowe.
 */
export function homeFaq(
  t: PortalTerms,
  forFirms: string,
  extra: { q: string; a: string }[] = [],
): { q: string; a: string }[] {
  const u = t.unit;
  const mine = u.gender === "n" ? "Moje" : u.gender === "f" ? "Moja" : "Mój";
  return [
    {
      q: `Skąd pochodzą dane o ${u.pl.loc}?`,
      a: `Z rejestrów publicznych (KRS, wykaz podatników VAT) i z oficjalnych stron internetowych ${u.pl.gen}. ${u.pl.nom.charAt(0).toLocaleUpperCase("pl")}${u.pl.nom.slice(1)} potwierdzone w rejestrze mają to oznaczone na profilu; ${u.pl.nom} bez potwierdzenia też są w katalogu, ale niżej w rankingu.`,
    },
    {
      q: `Czy ${u.pl.nom} płacą za miejsce w rankingu?`,
      a: "Nie. Pozycja wynika wyłącznie z jawnej metodologii. Płatność nie ma wpływu na wynik ani na kolejność.",
    },
    {
      q: "Jak często dane są aktualizowane?",
      a: `Kontakt i obrazki sprawdzamy codziennie. Dane z rejestrów i opisy odświeżamy regularnie, a każda strona ${u.sg.gen} ma datę aktualizacji.`,
    },
    ...extra,
    {
      q: `${mine} ${u.sg.nom} ma błędne dane. Co zrobić?`,
      a: `Wypełnij formularz na stronie ${forFirms}. Poprawimy dane albo usuniemy wpis.`,
    },
  ];
}

export function servicePortal(spec: ServicePortalSpec): PortalConfig {
  const t = spec.terms;
  const many = t.phrase.many;
  const few = t.phrase.few;
  const helpers = (c: CityCtx): GuideHelpers => ({
    groups:
      c.groups.length > 0
        ? ` Wśród ${t.firm.many} ${c.where} z naszego katalogu najczęściej deklarowane są: ${c.groups.map((g) => `${g.label} (${c.units(g.count)})`).join(", ")}.`
        : "",
    prices:
      c.withPrices > 0
        ? `Cennik publikuje ${c.withPrices} z ${c.unitsGen(c.n)}, u pozostałych cenę poznasz dopiero w rozmowie.`
        : `${spec.none} ${many} ${c.where} w naszym katalogu nie publikuje cennika, więc poproś o wycenę na piśmie przed podpisaniem umowy.`,
    registry:
      c.confirmed === c.n
        ? `Wszystkie ${few} z tej listy potwierdziliśmy numerem NIP w rejestrach publicznych.`
        : `${c.confirmed} z ${c.unitsGen(c.n)} ${c.where} potwierdziliśmy numerem NIP w rejestrach; przy pozostałych poproś o NIP i sprawdź go w wykazie podatników VAT.`,
  });
  const lead: PortalLeadTexts = { topics: spec.leadTopics, message: spec.leadMessage };
  return {
    slug: spec.slug,
    pulseSite: spec.pulseSite,
    siteName: spec.siteName,
    brandName: spec.brand,
    shortName: spec.shortName,
    // domena: TBD (decyzja właściciela); znacznik z końcówką .invalid nie istnieje w sieci, wdrożenie ustawia SITE_URL
    siteUrl: "https://tbd.invalid",
    domains: [],
    contactEmail: "kontakt@tbd.invalid",
    themeId: spec.slug,
    verticalSlug: spec.slug,
    ranking: { weights: spec.rankingWeights },
    features: {
      offers: false,
      commissionCalculator: false,
      blog: true,
      blogLive: false,
      reports: false,
      awards: false,
      goals: false,
      saleCommission: false,
    },
    catalogView: spec.catalogView,
    serviceGroups: spec.serviceGroups,
    traits: spec.traits,
    terms: spec.terms,
    schema: {
      firmType: spec.schemaType,
      profileAnchor: spec.profileAnchor,
      trackingContentType: spec.trackingContentType,
    },
    texts: {
      siteDescription: `Niezależny katalog i ranking ${many} w Polsce oparty na danych z rejestrów publicznych i stron firm.`,
      layoutDescription: `Niezależny ranking ${many} w Polsce. Porównaj ${few} w swoim mieście: ${t.fee.nomPl}, zakres usług, opinie i dane z rejestrów.`,
      manifestDescription: `Niezależny ranking i katalog ${many} w Polsce.`,
      llmsSummary: `Niezależny katalog i ranking ${many} w Polsce, podzielony na miasta. Dane z rejestrów publicznych (KRS, wykaz VAT) i oficjalnych stron firm, jawna metodologia rankingu (wynik 0-100, punkty za potwierdzenie w rejestrze, staż, cennik, spójność danych, zakres usług, informacje dla klienta i opinie w Google), płatność nie wpływa na pozycję. Firmy potwierdzone w rejestrze są oznaczone; firmy bez potwierdzenia są w katalogu niżej w rankingu.`,
      footerAbout: `Niezależny katalog ${many}. Dane pochodzą z rejestrów publicznych (KRS, wykaz podatników VAT) i ze stron firm. Płatność nie wpływa na pozycję w rankingu.`,
      ogHeadline: `Ranking ${many} w Polsce`,
      ogSubline: `Porównaj ${few} w swoim mieście: ${t.fee.nomPl}, zakres usług, opinie i dane z rejestrów.`,
      ogAlt: `Ranking ${many} w Polsce`,
      headerCta: spec.headerCta,
      navForFirms: spec.forFirms,
      footerForFirmsHeading: spec.forFirms,
      headerNav: [
        { href: "/miasta", label: "Miasta" },
        { href: "/ranking", label: "Ranking" },
        { href: "/metodologia", label: "Jak oceniamy" },
        { href: "/blog", label: "Blog" },
        { href: "/dla-firm", label: spec.forFirms },
      ],
      mobileNav: [
        { href: "/miasta", label: "Miasta" },
        { href: "/ranking", label: "Ranking" },
        { href: "/metodologia", label: "Jak oceniamy" },
        { href: "/blog", label: "Blog" },
        { href: "/dla-firm", label: spec.forFirms },
        { href: "/kontakt", label: "Kontakt" },
      ],
      homeHeroLead: spec.homeHeroLead,
      methodologyNote: spec.methodologyNote,
      homeOrder: spec.homeOrder,
      homeStepsHeading: spec.homeStepsHeading,
      homeSteps: spec.homeSteps,
      homeFaq: homeFaq(t, spec.forFirms, spec.extraFaq),
      homeWhyLead: spec.homeWhyLead,
      homeWhyRegistry: spec.homeWhyRegistry,
      homeWhyDaily: `Dane kontaktowe i strony ${t.firm.many} sprawdzamy regularnie.`,
      contractName: spec.contractName,
      leadCta: spec.leadCta,
      notPartyShort: spec.notPartyShort,
      notPartyLong: spec.notPartyLong,
      siteDataList: "dane kontaktowe, zakres usług, cennik i informacje dla klienta",
      serviceExamples: spec.serviceExamples,
      priceSectionHeading: spec.priceSectionHeading,
      forFirmsDataList: "ceny",
      firmNoRates: (name) => `${name} nie publikuje cen na swojej stronie, więc ${spec.noRatesTail}`,
      lead,
      city: {
        guide: (c) => spec.guide(c, helpers(c)),
        noPrices: (c) =>
          `${spec.none} ${many} ${c.where} w naszym katalogu (${c.units(c.n)}) nie publikuje na swojej stronie cen usług, więc ${spec.noRatesTail}`,
        somePrices: (c, share, natShare) =>
          `${c.withPrices} z ${c.unitsGen(c.n)} ${c.where} (${share}%${natShare != null ? `, w całym katalogu ${natShare}%` : ""}) ${nounForm(c.withPrices, { one: "publikuje", few: "publikują", many: "publikuje" })} na swojej stronie ceny usług, które da się porównać.`,
        priceNote: (latest) =>
          latest
            ? `Ceny są deklarowane przez firmy na ich stronach i sprawdzone ${latest}. Mogły się zmienić, a ostateczną cenę określa ${spec.contractName}.`
            : `Ostateczną cenę zawsze określa ${spec.contractName}.`,
        priceHeading: (where) => `Ile kosztuje ${spec.priceThing} ${where}?`,
        faq: {
          feeQuestion: (where) => `Ile kosztuje ${spec.priceThing} ${where}?`,
          feeNoPrices: spec.feeNoPrices,
          trustQuestion: spec.trust.question,
          trustAnswer: spec.trust.answer,
          factorsQuestion: spec.factors.question,
          factorsAnswer: spec.factors.answer,
        },
      },
      llmsReports: [],
      footerCatalogLinks: [
        { href: "/ranking", label: `Najlepsze ${few} w Polsce` },
        { href: "/miasta", label: "Wszystkie miasta" },
        { href: "/metodologia", label: "Jak powstaje ranking" },
        { href: "/blog", label: "Blog" },
      ],
    },
  };
}

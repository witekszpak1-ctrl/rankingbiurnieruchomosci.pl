/**
 * Model strony klienta. Strona to lista bloków z gotowej biblioteki; AI tylko wybiera bloki, warianty i wypełnia treść,
 * a wygląd składa nasz kod (components/site). Dzięki temu każda strona jest szybka, poprawna i da się ją edytować.
 */

/**
 * Styl strony: elegancki (jasne kremowe tło, szeryfowe nagłówki z kursywą), nowoczesny (biel, pastelowe tła, mocny bezszeryfowy krój),
 * butikowy (ciemne tło, szeryf z kursywą, złote akcenty). Ten sam układ sekcji wygląda w każdym stylu zupełnie inaczej, a kolory i tak bierzemy od klienta.
 */
export type Look = "elegancki" | "nowoczesny" | "butikowy";

/** Cechy wyglądu, które odróżniają strony od siebie (lib/styl-strony.ts). Starsze strony ich nie mają i wyglądają po staremu. */
export type Design = {
  fonts: "fraunces" | "playfair" | "marcellus" | "dmserif" | "bricolage" | "sora" | "grotesk" | "intertight";
  shape: "ostry" | "miekki" | "okragly";
  shadow: "linia" | "warstwy" | "gleboki";
  surface: "bialy" | "kremowy" | "barwiony" | "ciemny";
  hero: "split" | "centered" | "foto" | "redakcja";
  heads: "zwykle" | "wersaliki";
  order: 0 | 1 | 2;
  services: "cards" | "list";
  /** Menu i nagłówek w barwach logo: "ciemny" = logo na ciemnym tle (pełne ciemne menu, mocny kontrast), "jasny" = logo na białym. */
  chrome?: "ciemny" | "jasny";
  /**
   * Układ strony (Witek 8.12: jakość jak witekwtajlandii.pl, strony mają się różnić układem, nie kolorem):
   * "pigulka" = pływające menu w pigułce, zdjęcie na cały ekran, tekst na zdjęciu, pasek liczb na krawędzi;
   * "rama" = pełne menu, zdjęcie w zaokrąglonej ramie, pierwsza oferta duża na dwie kolumny;
   * "kolumny" = tekst na pełnym kolorze z lewej, zdjęcie z prawej do krawędzi, oferty jako wiersze (zdjęcie obok opisu).
   */
  uklad?: "pigulka" | "rama" | "kolumny";
};

export type Theme = {
  primary: string; // główny kolor marki (z logo albo obecnej strony klienta)
  accent: string; // kolor wyróżnień (kursywa w nagłówkach, akcenty)
  ink: string; // kolor tekstu na jasnym tle
  look: Look;
  design?: Design;
  /** Kolor tła logo (z pikseli obrazka), z niego kolor menu. */
  nav?: string;
};

export type Company = {
  name: string;
  city: string;
  phone: string; // do wyświetlenia, np. "+48 500 000 000"
  whatsapp: string | null; // same cyfry z kodem kraju, np. "48500000000"
  email: string;
  address: string;
  hours: string;
  logoText: string; // zapas, gdy nie ma pliku logo
  logoUrl?: string | null; // logo z obecnej strony klienta (adres https), gdy udało się je znaleźć
};

export type HeroBlock = {
  type: "hero";
  variant: "split" | "centered" | "foto" | "redakcja";
  photo?: string; // zdjęcie firmy albo oferty w tle (wariant foto) albo obok tytułu (redakcja)
  eyebrow: string;
  title: string; // fragment w *gwiazdkach* jest wyróżniony (kursywa albo gradient, zależnie od stylu)
  lead: string;
  bullets: string[];
  formTitle: string;
};
export type ServicesBlock = { type: "uslugi"; variant: "cards" | "list"; title: string; lead: string; items: { title: string; text: string }[] };
export type OffersBlock = {
  type: "oferty";
  title: string;
  lead: string;
  sample: boolean; // przykładowe oferty w demo, oznaczone na stronie
  items: { title: string; place: string; area: string; price: string; tag: string; photo?: string; url?: string; rooms?: string; aiPhoto?: boolean }[];
};
/** Zdjęcia przeniesione ze starej strony firmy. */
export type GalleryBlock = { type: "galeria"; title: string; photos: { src: string; alt: string }[] };
/** Formularz przeniesiony ze starej strony (np. zgłoszenie nieruchomości, wycena). Imię, telefon i e-mail są zawsze. */
export type FormBlock = {
  type: "formularz";
  title: string;
  lead: string;
  button: string;
  fields: { label: string; type: "text" | "textarea" | "select" | "number" | "date" | "checkbox"; options: string[]; required: boolean }[];
};
export type ProcessBlock = { type: "proces"; title: string; steps: { title: string; text: string }[] };
export type AboutBlock = { type: "onas"; title: string; paragraphs: string[]; points: string[] };
export type FaqBlock = { type: "faq"; title: string; items: { q: string; a: string }[] };
export type BlogBlock = { type: "blog"; title: string; lead: string };
export type CtaBlock = { type: "cta"; title: string; text: string; button: string };
export type ContactBlock = { type: "kontakt"; title: string; lead: string };

export type Block = HeroBlock | ServicesBlock | OffersBlock | GalleryBlock | FormBlock | ProcessBlock | AboutBlock | FaqBlock | BlogBlock | CtaBlock | ContactBlock;

export type Site = {
  slug: string;
  industry: "nieruchomosci" | "inna"; // inna = firma spoza nieruchomości: bez bloga i fraz z tej branży
  status: "podglad" | "kupiona";
  previewDays: number;
  price: number; // zł, cena pakietu podstawowego (pakiety i abonament: lib/landing.ts PLANS)
  company: Company;
  theme: Theme;
  // Trzy krótkie fakty pod nagłówkiem (np. "Wycena" / "bezpłatna"). Tylko prawdziwe informacje z materiałów klienta, bez wymyślonych liczb.
  highlights: { label: string; value: string }[];
  seo: { title: string; description: string };
  blocks: Block[];
  // Zdjęcia wygenerowane (GPT Image), gdy biuro ma za mało własnych: okładki poradnika.
  extraPhotos?: string[];
};

export type BlogPost = {
  slug: string;
  title: string;
  lead: string;
  minutes: number;
  body: string; // prosty markdown: "## nagłówek", "- punkt", akapity oddzielone pustą linią
};

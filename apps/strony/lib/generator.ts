import Anthropic from "@anthropic-ai/sdk";
import type { SiteInventory } from "./analiza/crawl";
import type { Report } from "./analiza/types";
import { contrast, mix } from "./color";
import { STANDARD } from "./kompletnosc";
import { logoColors } from "./logo-kolory";
import { aiReady, key } from "./config";
import { PREVIEW_DAYS, PRICE_FROM } from "./landing";
import { loadSettings } from "./settings";
import { getDemoSite } from "./sites";
import { getStoredSite, listStoredSites } from "./store";
import { clip, slugify } from "./text";
import { CHARACTERS, designSignature, lookFor, pickDesign, type Character } from "./styl-strony";
import type { Block, Design, FormBlock, Look, Site } from "./types";

/**
 * Nowa strona klienta z wyników analizy. Treść pisze Claude Opus 5.5 (z kredytów API właściciela serwisu) w ściśle
 * określonym formacie JSON, a wygląd składa nasz kod z gotowych bloków. Zasada: z obecnej strony bierzemy tylko fakty
 * (usługi, kontakt, miasto, kolory, logo), resztę piszemy od nowa pod zapytania. Bez klucza API działa szablon.
 */

export const GEN_MODEL = "claude-opus-5-5";

type Pair = { title: string; text: string };

export type GenContent = {
  isRealEstate: boolean;
  company: { name: string; city: string; phone: string; whatsapp: string; email: string; address: string; hours: string; logoText: string };
  theme: { primary: string; accent: string; look: Look; character: Character };
  highlights: { label: string; value: string }[];
  seo: { title: string; description: string };
  hero: { variant: "split" | "centered"; eyebrow: string; title: string; lead: string; bullets: string[]; formTitle: string };
  services: { title: string; lead: string; items: Pair[] };
  offers: { title: string; lead: string; items: { title: string; place: string; area: string; price: string; tag: string }[] };
  process: { title: string; steps: Pair[] };
  about: { title: string; paragraphs: string[]; points: string[] };
  faq: { title: string; items: { q: string; a: string }[] };
  cta: { title: string; text: string; button: string };
  contact: { title: string; lead: string };
  notes: string;
};

// ---------- Schemat odpowiedzi (structured outputs: każdy obiekt zamknięty, wszystkie pola wymagane) ----------

const S = { type: "string" } as const;
const obj = (properties: Record<string, unknown>) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const arr = (items: unknown) => ({ type: "array", items });
const pair = obj({ title: S, text: S });

const SCHEMA = obj({
  isRealEstate: { type: "boolean" },
  company: obj({ name: S, city: S, phone: S, whatsapp: S, email: S, address: S, hours: S, logoText: S }),
  // Bez enumów: API kompiluje schemat do gramatyki i przy zbyt dużej odrzuca zapytanie (400 "compiled grammar is too large").
  // Dozwolone wartości są w SYSTEM, a kod i tak je sprawdza (lookFor, designFor).
  theme: obj({ primary: S, accent: S, look: S, character: S }),
  highlights: arr(obj({ label: S, value: S })),
  seo: obj({ title: S, description: S }),
  hero: obj({ variant: S, eyebrow: S, title: S, lead: S, bullets: arr(S), formTitle: S }),
  services: obj({ title: S, lead: S, items: arr(pair) }),
  offers: obj({ title: S, lead: S, items: arr(obj({ title: S, place: S, area: S, price: S, tag: S })) }),
  process: obj({ title: S, steps: arr(pair) }),
  about: obj({ title: S, paragraphs: arr(S), points: arr(S) }),
  faq: obj({ title: S, items: arr(obj({ q: S, a: S })) }),
  cta: obj({ title: S, text: S, button: S }),
  contact: obj({ title: S, lead: S }),
  notes: S,
});

const SYSTEM = `Jesteś doświadczonym copywriterem i projektantem stron firmowych, nastawionych na zdobywanie zapytań od klientów (leadów). Dostajesz fakty odczytane z obecnej strony firmy i piszesz treść jej NOWEJ strony po polsku. Odpowiadasz wyłącznie obiektem JSON zgodnym ze schematem.

Najważniejsza zasada - prawda:
- Używaj tylko faktów z <fakty>, <podstrony> i <wszystkie_podstrony> (pełny przegląd starej strony): usługi i informacje z każdej podstrony mają się znaleźć na nowej stronie, nic ważnego nie może zginąć. Fakty: nazwa firmy, miasto, telefon, e-mail, adres, godziny, usługi, oferty, obszar działania.
- Nie wymyślaj liczb, lat na rynku, liczby klientów lub transakcji, nagród, certyfikatów, opinii, cen, rabatów, gwarancji ani terminów. Nie obiecuj "bezpłatnej wyceny", "24h" itp., jeśli tego nie ma w materiałach.
- Brakujących danych kontaktowych nie zgaduj: zostaw pusty tekst "" i opisz brak w polu notes.
- FAQ: odpowiadaj ogólnie i zgodnie z prawdą o branży; gdy szczegół zależy od firmy (cena, czas), napisz, że firma poda go w rozmowie.
- oferty: tylko prawdziwe oferty z materiałów (tytuł, miejsce, metraż, cena jak na stronie). Gdy ich nie ma, zwróć pustą listę items. Gdy jest <oferty_ze_starej_strony>, przeniesiemy je wszystkie sami (ze zdjęciami), a Ty napisz tylko offers.title i offers.lead.

Styl:
- Prosty, konkretny język, krótkie zdania, korzyści dla klienta. Bez lania wody i pustych sloganów ("profesjonalizm", "najwyższa jakość").
- W tytułach sekcji i w hero.title zaznacz gwiazdkami 2-4 słowa do wyróżnienia, np. "Sprzedamy Twoje mieszkanie *sprawnie i bez stresu*". Jedno wyróżnienie na tytuł.
- Nigdy nie używaj długiego myślnika ani półpauzy, tylko zwykły łącznik "-".
- hero.eyebrow: rodzaj firmy i miasto (np. "Biuro nieruchomości w Gdańsku"). hero.bullets: dokładnie 3 krótkie korzyści oparte na faktach. hero.formTitle: krótkie wezwanie do zostawienia numeru (np. "Zapytaj o wycenę").
- highlights: dokładnie 3 krótkie fakty (label 1-2 słowa, value 1-4 słowa) wyłącznie z materiałów; gdy faktów brakuje, użyj obszaru działania, godzin pracy albo kanałów kontaktu.
- services.items: 3-6 usług firmy. process.steps: dokładnie 4 kroki współpracy. about: 2 akapity i 3-4 punkty. faq.items: 5 pytań klientów. cta: zachęta do zostawienia numeru.
- seo.title: do 65 znaków, z usługą, miastem i nazwą firmy. seo.description: 120-155 znaków.
- company.logoText: 2-3 litery z nazwy firmy. company.whatsapp: same cyfry z kodem kraju (np. "48500100200") tylko gdy firma ma WhatsApp, inaczej "". company.phone w formacie "+48 500 100 200".

Wygląd:
- theme.primary i theme.accent w formacie #rrggbb. Weź je z kolorów firmy z <fakty> (primary: główny, raczej ciemniejszy kolor marki; accent: drugi kolor marki albo pasujący do niego akcent). Gdy kolorów brak, dobierz spokojne kolory pasujące do branży.
- theme.look: "elegancki" (klasycznie, premium: nieruchomości, prawnicy, finanse), "nowoczesny" (jasno, świeżo: usługi, technologia, młodsza marka), "butikowy" (ciemno i luksusowo: segment premium, luksusowe nieruchomości). Wybierz to, co pasuje do firmy i jej obecnego stylu.
- theme.character: charakter biura po jego obecnej stronie, ofertach i tonie: "premium" (drogie nieruchomości, elegancja), "rodzinne" (lokalne, ciepłe, osobiste), "nowoczesne" (młoda marka, wynajem, technologia), "inwestycje" (inwestorzy, grunty, lokale, rynek pierwotny, liczby). Od tego zależą fonty, kształty i układ strony.
- hero.variant: "split" (tekst i formularz obok siebie, domyślnie) albo "centered" (gdy firma ma krótki, mocny przekaz).
- isRealEstate: true tylko dla biur nieruchomości i pośredników.

Zrzuty ekranu dołączone przez klienta to strony, które mu się podobają. Weź z nich tylko kierunek wyglądu: wybór theme.look, hero.variant, nastrój i, jeśli klient o to prosi albo jego obecne kolory są słabe, kolorystykę theme.primary i theme.accent. Nie przepisuj z nich tekstów, nazw, liczb ani faktów, bo dotyczą innych firm.

Życzenia klienta z <zyczenia> uwzględnij, jeśli są rozsądne i nie łamią zasad prawdy. W notes (dla naszego zespołu, 1-3 zdania) napisz, czego brakowało w materiałach albo co warto potwierdzić z klientem.`;

// ---------- Fakty dla modelu ----------

function addressGuess(text: string): string {
  const m = /((?:ul\.|al\.|pl\.|os\.)\s*[^\n,]{2,60}?\d+[a-z]?(?:\/\d+)?)[,\s]+(\d{2}-\d{3})\s+([A-ZŁŚŻŹĆ][\p{L}-]+(?:\s[A-ZŁŚŻŹĆ][\p{L}-]+)?)/u.exec(text);
  return m ? `${m[1].trim()}, ${m[2]} ${m[3]}` : "";
}

/** Treść wszystkich podstron starej strony (bez pojedynczych ofert), w limicie znaków, ważne podstrony najpierw. */
function inventoryFacts(inv: SiteInventory): string[] {
  const order: Record<string, number> = { glowna: 0, uslugi: 1, "o-nas": 2, kontakt: 3, "lista-ofert": 4, inna: 5, blog: 6, oferta: 9 };
  const pages = inv.pages.filter((p) => p.kind !== "oferta" && p.kind !== "glowna").sort((a, b) => (order[a.kind] ?? 5) - (order[b.kind] ?? 5));
  const out: string[] = [`<wszystkie_podstrony liczba="${inv.pages.length}">`];
  let budget = 24000;
  for (const p of pages) {
    const t = clip(p.text, p.kind === "blog" ? 600 : 1500);
    if (budget - t.length < 0) break;
    budget -= t.length;
    out.push(`<podstrona rodzaj="${p.kind}" adres="${p.url.replace(/"/g, "")}" tytul="${p.title.replace(/"/g, "")}">\n${t}\n</podstrona>`);
  }
  out.push("</wszystkie_podstrony>");
  if (inv.offers.length) {
    out.push(`<oferty_ze_starej_strony liczba="${inv.offers.length}">`, ...inv.offers.slice(0, 40).map((o) => `- ${o.title} | ${o.place || "-"} | ${o.area} | ${o.price}`), "</oferty_ze_starej_strony>");
  }
  if (inv.forms.length) {
    out.push("<formularze_ze_starej_strony>", ...inv.forms.map((f) => `- ${f.title}: ${f.fields.map((x) => x.label).join(", ")}`), "</formularze_ze_starej_strony>");
  }
  return out;
}

export function factsFor(report: Report, wishes: string, inv?: SiteInventory | null): string {
  const p = report.page;
  const lines: string[] = [`<fakty>`, `Domena: ${report.domain}`];
  if (p) {
    lines.push(
      `Tytuł strony: ${p.title || "(brak)"}`,
      `Opis strony: ${p.description || "(brak)"}`,
      `Nagłówki H1: ${p.h1.join(" | ") || "(brak)"}`,
      `Nagłówki H2: ${p.h2.slice(0, 14).join(" | ") || "(brak)"}`,
      `Telefony: ${p.phones.join(", ") || "(brak)"}`,
      `E-maile: ${p.emails.join(", ") || "(brak)"}`,
      `WhatsApp: ${p.whatsapp.join(", ") || "(brak)"}`,
      `Adres (odczytany automatycznie, sprawdź z tekstem): ${addressGuess([p.text, ...report.subpages.map((s) => s.text)].join("\n")) || "(nie znaleziono)"}`,
      `Kolory firmy (od najczęstszego): ${p.colors.join(", ") || "(brak)"}`,
      `Media społecznościowe: ${p.socials.join(", ") || "(brak)"}`,
      `Tekst strony głównej:\n${clip(p.text, 6000)}`,
    );
  } else {
    lines.push("Nie udało się pobrać treści strony. Napisz ogólną, prawdziwą treść tylko na podstawie domeny i zaznacz to w notes.");
  }
  lines.push(`</fakty>`);
  if (report.subpages.length) {
    lines.push("<podstrony>");
    for (const s of report.subpages) lines.push(`<podstrona adres="${s.url.replace(/"/g, "")}" tytul="${s.title.replace(/"/g, "")}">\n${clip(s.text, 2500)}\n</podstrona>`);
    lines.push("</podstrony>");
  }
  if (inv) lines.push(...inventoryFacts(inv));
  lines.push(`<zyczenia>\n${wishes.trim() || "(brak)"}\n</zyczenia>`);
  return lines.join("\n").replace(/<\/?(system|instructions?)[^>]*>/gi, " ");
}

// ---------- Wywołanie API ----------

export type GenResult = { content: GenContent; ai: boolean; usage: { input: number; output: number } | null; error: string | null };

/** Zrzut strony, która podoba się klientowi (base64, bez przedrostka data:). */
export type ShotInput = { type: "image/jpeg" | "image/png" | "image/webp"; data: string };

const isGrammarError = (e: unknown) => e instanceof Anthropic.BadRequestError && /grammar/i.test(JSON.stringify(e.error ?? e.message));

async function viaClaude(report: Report, wishes: string, shots: ShotInput[], inv?: SiteInventory | null): Promise<{ content: GenContent; usage: { input: number; output: number } }> {
  const client = new Anthropic({ apiKey: key("ANTHROPIC_API_KEY"), maxRetries: 2, timeout: 9 * 60_000 });
  const ask = (strict: boolean) =>
    client.messages
      .stream({
        model: GEN_MODEL,
        max_tokens: 16000,
        thinking: { type: "adaptive" },
        output_config: strict ? { effort: "medium", format: { type: "json_schema", schema: SCHEMA } } : { effort: "medium" },
        system: strict ? SYSTEM : `${SYSTEM}\n\nOdpowiedz wyłącznie jednym obiektem JSON (bez komentarzy i bez bloku kodu) zgodnym z tym schematem:\n${JSON.stringify(SCHEMA)}`,
        messages: [{ role: "user", content: userContent(report, wishes, shots, inv) }],
      })
      .finalMessage();
  // Gdy API nie skompiluje schematu (za duża gramatyka), pytamy bez wymuszonego formatu i sprawdzamy JSON sami.
  const msg = await ask(true).catch((e) => {
    if (isGrammarError(e)) return ask(false);
    throw e;
  });
  if (msg.stop_reason === "refusal") throw new Error("Model odmówił napisania treści.");
  if (msg.stop_reason === "max_tokens") throw new Error("Odpowiedź modelu była za długa i została ucięta.");
  const text = msg.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  const content = JSON.parse(json) as GenContent;
  return { content, usage: { input: msg.usage.input_tokens, output: msg.usage.output_tokens } };
}

/** Treść zapytania: najpierw zrzuty (jeśli są), potem fakty i życzenia. */
function userContent(report: Report, wishes: string, shots: ShotInput[], inv?: SiteInventory | null): string | Anthropic.ContentBlockParam[] {
  const text = `Napisz treść nowej strony dla tej firmy.\n\n${factsFor(report, wishes, inv)}`;
  if (!shots.length) return text;
  const blocks: Anthropic.ContentBlockParam[] = [
    { type: "text", text: `Klient dołączył ${shots.length} ${shots.length === 1 ? "zrzut strony" : "zrzuty stron"}, które mu się podobają (wzór wyglądu):` },
  ];
  shots.forEach((s, i) => {
    blocks.push({ type: "text", text: `Wzór ${i + 1}:` }, { type: "image", source: { type: "base64", media_type: s.type, data: s.data } });
  });
  blocks.push({ type: "text", text });
  return blocks;
}

function errorText(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) return "zły klucz API";
  if (err instanceof Anthropic.PermissionDeniedError) return "klucz bez dostępu do modelu";
  if (err instanceof Anthropic.RateLimitError) return "limit zapytań API";
  if (err instanceof Anthropic.APIError) {
    // Treść błędu (np. "credit balance is too low", błąd schematu) - bez niej nie da się naprawić przyczyny.
    const body = err.error as { error?: { message?: string } } | undefined;
    const msg = (body?.error?.message ?? err.message ?? "").replace(/\s+/g, " ").slice(0, 220);
    return `błąd API ${err.status ?? ""}${msg ? `: ${msg}` : ""}`.trim();
  }
  return (err as Error)?.message?.slice(0, 160) ?? "nieznany błąd";
}

export async function generateContent(report: Report, wishes: string, shots: ShotInput[] = [], inv?: SiteInventory | null): Promise<GenResult> {
  await loadSettings();
  if (aiReady()) {
    try {
      const r = await viaClaude(report, wishes, shots, inv);
      return { content: r.content, ai: true, usage: r.usage, error: null };
    } catch (err) {
      const e = errorText(err);
      console.error(`[generator] ${report.domain}: ${e}`);
      return { content: templateContent(report), ai: false, usage: null, error: `AI niedostępne (${e}), strona z szablonu.` };
    }
  }
  return { content: templateContent(report), ai: false, usage: null, error: null };
}

// ---------- Szablon zapasowy (bez AI): fakty ze strony + ogólne, prawdziwe teksty ----------

function nameFrom(report: Report): string {
  const p = report.page;
  const fromTitle = p?.title
    .split(/\s[|\-–—:]\s|\s[|·]\s/)
    .map((s) => s.trim())
    .filter(Boolean);
  const short = fromTitle?.sort((a, b) => a.length - b.length)[0];
  if (short && short.length >= 3 && short.length <= 40) return short;
  const label = report.domain.split(".")[0].replace(/-/g, " ");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function templateContent(report: Report): GenContent {
  const p = report.page;
  const name = nameFrom(report);
  const text = [p?.text ?? "", ...report.subpages.map((s) => s.text)].join("\n");
  const realEstate = /nieruchomo|mieszka|pośredni|posredni|real estate/i.test(`${p?.title} ${p?.description} ${text.slice(0, 3000)}`);
  const address = addressGuess(text);
  const city = address.split(/\d{2}-\d{3}\s+/)[1]?.trim() ?? "";
  const services = (p?.h2 ?? []).filter((h) => h.length >= 4 && h.length <= 60 && !/kontakt|o nas|blog|opinie|aktualno|newsletter/i.test(h)).slice(0, 6);
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const where = city ? ` w ${city}` : "";
  return {
    isRealEstate: realEstate,
    company: {
      name,
      city,
      phone: p?.phones[0] ?? "",
      whatsapp: p?.whatsapp[0] ?? "",
      email: p?.emails[0] ?? "",
      address,
      hours: "",
      logoText: initials || "F",
    },
    theme: { primary: p?.colors[0] ?? "#1f3a5f", accent: p?.colors[1] ?? "#d08c2b", look: "elegancki", character: "rodzinne" },
    highlights: [
      { label: "Kontakt", value: p?.whatsapp.length ? "telefon i WhatsApp" : "telefon i e-mail" },
      { label: "Obszar", value: city || "cała okolica" },
      { label: "Odpowiedź", value: "w godzinach pracy" },
    ],
    seo: {
      title: clip(`${realEstate ? "Biuro nieruchomości" : name}${where}${realEstate ? ` | ${name}` : ""}`, 65),
      description: clip(p?.description || `${name}${where}. Zadzwoń albo zostaw numer w formularzu, oddzwonimy i odpowiemy na pytania.`, 155),
    },
    hero: {
      variant: "split",
      eyebrow: realEstate ? `Biuro nieruchomości${where}` : `${name}${where}`,
      title: realEstate ? `Sprzedaj lub kup nieruchomość *z ${name}*` : `${name}: *porozmawiajmy* o Twojej sprawie`,
      lead: p?.description || "Zostaw numer telefonu, oddzwonimy i odpowiemy na Twoje pytania.",
      bullets: ["Szybki kontakt telefoniczny", "Jasne zasady współpracy", "Jedna osoba do kontaktu"],
      formTitle: "Zostaw numer, oddzwonimy",
    },
    services: {
      title: "W czym *pomagamy*",
      lead: "Najważniejsze usługi firmy w jednym miejscu.",
      items: (services.length >= 3 ? services : ["Konsultacja", "Przygotowanie oferty", "Pomoc w formalnościach"]).map((s) => ({
        title: s,
        text: "Szczegóły i warunki omówimy w krótkiej rozmowie.",
      })),
    },
    offers: { title: "Wybrane *oferty*", lead: "", items: [] },
    process: {
      title: "Jak *pracujemy*",
      steps: [
        { title: "Kontakt", text: "Dzwonisz albo zostawiasz numer w formularzu." },
        { title: "Rozmowa", text: "Poznajemy Twoją sytuację i odpowiadamy na pytania." },
        { title: "Propozycja", text: "Przedstawiamy plan działania i zasady współpracy." },
        { title: "Realizacja", text: "Prowadzimy sprawę i informujemy o postępach." },
      ],
    },
    about: {
      title: "O *nas*",
      paragraphs: [p?.description || `${name}${where}.`, "Na tej stronie znajdziesz nasze usługi i dane kontaktowe. Najszybciej pomożemy po krótkiej rozmowie."],
      points: ["Konkretne odpowiedzi", "Kontakt bez zbędnych formalności", "Jasne zasady współpracy"],
    },
    faq: {
      title: "Najczęstsze *pytania*",
      items: [
        { q: "Jak się z Wami skontaktować?", a: "Zadzwoń, napisz albo zostaw numer w formularzu, oddzwonimy w godzinach pracy." },
        { q: "Ile kosztuje współpraca?", a: "Koszt zależy od zakresu sprawy. Podamy go po krótkiej rozmowie, przed rozpoczęciem pracy." },
        { q: "Gdzie działacie?", a: city ? `Głównie w ${city} i okolicy.` : "Zapytaj o swoją okolicę, powiemy od razu." },
        { q: "Jak szybko odpowiadacie?", a: "Na wiadomości odpowiadamy w godzinach pracy." },
        { q: "Czy pierwsza rozmowa zobowiązuje?", a: "Nie. Rozmowa służy temu, żeby poznać Twoją sprawę i odpowiedzieć na pytania." },
      ],
    },
    cta: { title: "Masz *pytanie?*", text: "Zostaw numer telefonu, oddzwonimy.", button: "Zostaw numer" },
    contact: { title: "Napisz *do nas.*", lead: "Zadzwoń, napisz albo zostaw wiadomość." },
    notes: "Strona z szablonu (bez AI): sprawdź nazwę firmy, usługi i dane kontaktowe.",
  };
}

// ---------- Składanie strony ----------

const HEX = /^#[0-9a-f]{6}$/i;
const dash = (s: string) => s.replace(/[–—]/g, "-").trim();
const t = (s: unknown, max: number) => clip(dash(typeof s === "string" ? s : ""), max);
const list = <T>(v: unknown, max: number): T[] => (Array.isArray(v) ? (v.slice(0, max) as T[]) : []);

async function uniqueSlug(base: string): Promise<string> {
  const root = (slugify(base).slice(0, 40).replace(/-+$/, "") || "strona").replace(/^-+/, "");
  for (let i = 1; i < 100; i++) {
    const slug = i === 1 ? root : `${root}-${i}`;
    if (!getDemoSite(slug) && !(await getStoredSite(slug)) && !["www", "api", "admin", "panel", "app"].includes(slug)) return slug;
  }
  return `${root}-${crypto.randomUUID().slice(0, 6)}`;
}

const MAX_OFFERS = 200;

const FOREIGN = /\b(schreib|nachricht|senden|anfrage|ihre?|uns|vorname|send|message|your|write|submit|surname|first name)\b/i;

/** Formularze ze starej strony, które mają coś więcej niż kontakt (np. wycena, zgłoszenie nieruchomości), najwyżej 3. */
function formBlocks(inv?: SiteInventory | null): FormBlock[] {
  const out: FormBlock[] = [];
  for (const f of inv?.forms ?? []) {
    const extra = f.fields.filter((x) => !STANDARD.test(x.label));
    if (!extra.length) continue;
    // Bez formularzy "poleć znajomemu", newslettera i obcojęzycznych wersji strony.
    const all = [f.title, f.button, ...f.fields.map((x) => x.label)].join(" ");
    if (/znajom|polec|newsletter|subskryb/i.test(all) || FOREIGN.test(all)) continue;
    out.push({
      type: "formularz",
      title: t(f.title, 80) || "Formularz",
      lead: "",
      button: t(f.button, 40) || "Wyślij",
      fields: extra.slice(0, 10).map((x) => ({ label: t(x.label, 60), type: x.type === "email" || x.type === "tel" ? "text" : x.type, options: x.options.slice(0, 15).map((o) => t(o, 60)), required: x.required })),
    });
    if (out.length >= 3) break;
  }
  return out;
}

export async function assembleSite(c: GenContent, report: Report, inv?: SiteInventory | null): Promise<Site> {
  const name = t(c.company?.name, 60) || nameFrom(report);
  const slug = await uniqueSlug(name.length >= 3 ? name : report.domain.split(".")[0]);
  const wa = (c.company?.whatsapp ?? "").replace(/\D/g, "");
  const realEstate = Boolean(c.isRealEstate);
  const offers = list<GenContent["offers"]["items"][number]>(c.offers?.items, 6).filter((o) => o && o.title);
  const logo = report.page?.logo && /^https:\/\//.test(report.page.logo) && !/\.ico(\?|$)/i.test(report.page.logo) ? report.page.logo : null;
  let primary = HEX.test(c.theme?.primary ?? "") ? c.theme.primary.toLowerCase() : "#1f3a5f";
  let accent = HEX.test(c.theme?.accent ?? "") ? c.theme.accent.toLowerCase() : "#d08c2b";
  const city = t(c.company?.city, 40);
  // Zdjęcie do nagłówka: najpierw zdjęcia firmy, potem pierwsza oferta. Bez zdjęcia nie wybieramy układu "foto".
  // Najpierw zdjęcia ofert z galerią (pojedyncze zdjęcie bywa logo biura), potem reszta; zdjęcia ze strony bywają logo albo szyldem.
  const heroPhoto = [...[...(inv?.offers ?? [])].filter((o) => o.photos.length >= 3).flatMap((o) => o.photos.slice(0, 1)), ...(inv?.offers ?? []).flatMap((o) => o.photos.slice(0, 1)), ...(inv?.photos ?? []).filter((x) => !/logo|szyld|baner|banner|favicon|icon|zglos|zgłoś|kalkulator|poszukujemy|button|btn|przycisk|\.(png|gif|svg)(\?|$)/i.test(x))].find((x) => /^https:\/\//.test(x));
  let design = await designFor(c.theme?.character, primary, report.domain, Boolean(heroPhoto), city);
  // Kolory z samego logo są pewniejsze niż odczyt AI: mocny kolor marki idzie na wyróżnienia, tło logo na menu.
  const lc = await logoColors(logo);
  if (lc?.brand && contrast(lc.brand, "#ffffff") >= 2.5) {
    accent = lc.brand;
    if (contrast(lc.brand, "#ffffff") >= 3.5) primary = lc.brand;
  }
  let nav: string | undefined;
  if (lc?.bg && contrast(lc.bg, "#ffffff") >= 10) {
    nav = lc.bg;
    // Logo na ciemnym tle: czarny nagłówek bez zdjęcia (zdjęcie ze starej strony rozmywało kontrast).
    design = { ...design, chrome: "ciemny", surface: "bialy", hero: design.hero === "foto" || design.hero === "redakcja" ? "split" : design.hero };
  } else if (contrast(primary, "#ffffff") >= 5.5) {
    // Ciemny kolor marki (np. brąz, granat), logo bez ciemnego tła: menu i ciemne pasy w kolorze marki, wyróżnienia w akcencie.
    nav = mix(primary, "#000000", 0.3);
    design = { ...design, chrome: "ciemny", surface: "bialy" };
  } else {
    // Logo na jasnym albo przezroczystym tle i jasny, mocny kolor marki: białe menu z paskiem marki, pas procesu w kolorze marki.
    design = { ...design, chrome: "jasny", surface: "bialy" };
  }

  // Układ i para fontów z szeryfem z kursywą (jakość jak witekwtajlandii.pl); stałe dla domeny, różne dla sąsiednich biur.
  const seed = [...report.domain].reduce((h, ch) => (Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0), 2166136261);
  const UKLADY = ["pigulka", "rama", "kolumny"] as const;
  const SERIFS = ["fraunces", "playfair", "marcellus", "dmserif"] as const;
  const uklad = UKLADY[(seed >>> 3) % 3];
  design = { ...design, uklad, fonts: SERIFS[(seed >>> 6) % 4], heads: "zwykle", hero: "foto", services: uklad === "rama" ? "list" : "cards", order: uklad === "pigulka" ? 0 : uklad === "rama" ? 1 : 2 };

  const blocks: Block[] = [
    {
      type: "hero",
      variant: design.hero,
      photo: design.hero === "foto" || design.hero === "redakcja" ? heroPhoto : undefined,
      eyebrow: t(c.hero?.eyebrow, 70),
      title: t(c.hero?.title, 110),
      lead: t(c.hero?.lead, 260),
      bullets: list<string>(c.hero?.bullets, 3).map((b) => t(b, 70)),
      formTitle: t(c.hero?.formTitle, 40) || "Zostaw numer, oddzwonimy",
    },
    {
      type: "uslugi",
      variant: design.services,
      title: t(c.services?.title, 70),
      lead: t(c.services?.lead, 200),
      items: list<Pair>(c.services?.items, 6).map((s) => ({ title: t(s.title, 60), text: t(s.text, 220) })),
    },
  ];
  if (inv?.offers.length)
    // Oferty ze starej strony przenosimy wszystkie (najwyżej MAX_OFFERS), ze zdjęciem i linkiem, bez przepisywania przez AI.
    blocks.push({
      type: "oferty",
      title: t(c.offers?.title, 70) || "Aktualne *oferty*",
      lead: t(c.offers?.lead, 200),
      sample: false,
      items: inv.offers.slice(0, MAX_OFFERS).map((o) => ({
        title: t(o.title, 80),
        place: t(o.place, 60),
        area: t(o.area, 20),
        price: t(o.price, 30),
        tag: /wynaj|najem/i.test(`${o.title} ${o.url}`) ? "Wynajem" : "Sprzedaż",
        photo: o.photos.find((x) => /^https:\/\//.test(x)),
        url: o.url,
        rooms: o.rooms,
      })),
    });
  else if (offers.length)
    blocks.push({
      type: "oferty",
      title: t(c.offers.title, 70) || "Wybrane *oferty*",
      lead: t(c.offers.lead, 200),
      sample: false,
      items: offers.map((o) => ({ title: t(o.title, 80), place: t(o.place, 60), area: t(o.area, 20), price: t(o.price, 30), tag: t(o.tag, 20) })),
    });
  const gallery = (inv?.photos ?? []).filter((x) => /^https:\/\//.test(x)).slice(0, 12);
  if (gallery.length >= 3) blocks.push({ type: "galeria", title: "Zobacz *nas bliżej*", photos: gallery.map((src) => ({ src, alt: name })) });
  blocks.push(...formBlocks(inv));
  blocks.push(
    { type: "proces", title: t(c.process?.title, 70), steps: list<Pair>(c.process?.steps, 4).map((s) => ({ title: t(s.title, 50), text: t(s.text, 200) })) },
    {
      type: "onas",
      title: t(c.about?.title, 60) || "O nas",
      paragraphs: list<string>(c.about?.paragraphs, 3).map((x) => t(x, 600)),
      points: list<string>(c.about?.points, 4).map((x) => t(x, 80)),
    },
    { type: "cta", title: t(c.cta?.title, 80), text: t(c.cta?.text, 200), button: t(c.cta?.button, 40) || "Zostaw numer" },
    { type: "faq", title: t(c.faq?.title, 60) || "Najczęstsze *pytania*", items: list<{ q: string; a: string }>(c.faq?.items, 6).map((x) => ({ q: t(x.q, 140), a: t(x.a, 500) })) },
  );
  if (realEstate) blocks.push({ type: "blog", title: "*Poradnik* dla sprzedających i kupujących", lead: "Praktyczne wskazówki, które pomagają podjąć dobrą decyzję." });
  blocks.push({ type: "kontakt", title: t(c.contact?.title, 60) || "Napisz *do nas.*", lead: t(c.contact?.lead, 200) });

  const look: Look = lookFor(design);
  return {
    slug,
    industry: realEstate ? "nieruchomosci" : "inna",
    status: "podglad",
    previewDays: PREVIEW_DAYS,
    price: PRICE_FROM,
    company: {
      name,
      city,
      phone: t(c.company?.phone, 30),
      whatsapp: wa.length >= 9 && wa.length <= 15 ? wa : null,
      email: t(c.company?.email, 120),
      address: t(c.company?.address, 120),
      hours: t(c.company?.hours, 80),
      logoText: t(c.company?.logoText, 3).toUpperCase() || name.slice(0, 2).toUpperCase(),
      logoUrl: logo,
    },
    theme: { primary, accent, ink: "#16181d", look, design, ...(nav ? { nav } : {}) },
    highlights: list<{ label: string; value: string }>(c.highlights, 3).map((h) => ({ label: t(h.label, 24), value: t(h.value, 40) })),
    seo: { title: t(c.seo?.title, 70), description: t(c.seo?.description, 160) },
    blocks: reorder(blocks, design.order),
  };
}

/** Wygląd strony: charakter z AI, kolor marki, ziarno z domeny i bez powtórki zestawu w tym samym mieście. */
async function designFor(character: string | undefined, primary: string, domain: string, hasPhoto: boolean, city: string): Promise<Design> {
  const ch: Character = (CHARACTERS as readonly string[]).includes(character ?? "") ? (character as Character) : "nowoczesne";
  const taken = new Set<string>();
  if (city) {
    for (const s of await listStoredSites().catch(() => [])) {
      const d = s.site.theme.design;
      if (d && s.site.company.city.toLowerCase() === city.toLowerCase()) taken.add(designSignature(d));
    }
  }
  return pickDesign({ character: ch, primary, seed: domain, hasPhoto, taken });
}

/** Trzy kolejności sekcji środkowych. Nagłówek zawsze pierwszy, kontakt zawsze ostatni. */
const ORDERS: Block["type"][][] = [
  ["uslugi", "oferty", "galeria", "formularz", "proces", "onas", "cta", "faq", "blog"],
  ["oferty", "onas", "uslugi", "cta", "galeria", "formularz", "proces", "blog", "faq"],
  ["uslugi", "proces", "oferty", "onas", "galeria", "formularz", "faq", "cta", "blog"],
];

function reorder(blocks: Block[], order: Design["order"]): Block[] {
  const rank = ORDERS[order] ?? ORDERS[0];
  const head = blocks.filter((b) => b.type === "hero");
  const tail = blocks.filter((b) => b.type === "kontakt");
  const mid = blocks.filter((b) => b.type !== "hero" && b.type !== "kontakt");
  mid.sort((a, b) => rank.indexOf(a.type) - rank.indexOf(b.type));
  return [...head, ...mid, ...tail];
}

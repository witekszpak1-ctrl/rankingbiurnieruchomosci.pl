import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { key, keySource, panelKeys, setPanelKeys, smtpConfig } from "./config";
import { db } from "./db";
import { serverKey } from "./secret";
import { SmtpError, smtpVerify } from "./smtp";

/**
 * Klucze API wpisywane w panelu operatora (/admin/ustawienia), żeby nie trzeba było grzebać w Coolify.
 * Zapis w bazie (rekord "setting/klucze"), zaszyfrowany AES-256-GCM kluczem z sekretu serwera.
 * Wartości nie wracają do przeglądarki: panel pokazuje tylko, czy klucz jest, skąd i kiedy go zmieniono.
 */

export type KeyName =
  | "PAGESPEED_API_KEY"
  | "LITESCRAPE_API_KEY"
  | "SERPER_API_KEY"
  | "ANTHROPIC_API_KEY"
  | "OPENAI_API_KEY"
  | "SMTP_HOST"
  | "SMTP_PORT"
  | "SMTP_USER"
  | "SMTP_PASS"
  | "MAIL_FROM"
  | "IMAP_HOST"
  | "IMAP_PORT"
  | "STRONY_OPERATORS"
  | "STRIPE_SECRET_KEY"
  | "STRIPE_WEBHOOK_SECRET";

export type KeyDef = {
  name: KeyName;
  label: string;
  what: string;
  /** Wartość tajna (pole hasła, nigdy nie pokazujemy). Jawne (np. serwer SMTP, nadawca) panel pokazuje w całości. */
  secret: boolean;
  prefixes?: string[];
  placeholder: string;
  how?: { text: string; href: string };
  testable: boolean;
};

export const KEY_GROUPS: { title: string; keys: KeyDef[] }[] = [
  {
    title: "Google",
    keys: [
      {
        name: "PAGESPEED_API_KEY",
        label: "Google PageSpeed Insights",
        what: "Pomiar szybkości, SEO i zrzuty ekranu w analizie strony. Bezpłatny, bez klucza Google pozwala na kilka pomiarów dziennie.",
        secret: true,
        prefixes: ["AIza"],
        placeholder: "AIza...",
        how: { text: "Google Cloud: włącz PageSpeed Insights API i utwórz klucz API", href: "https://console.cloud.google.com/apis/library/pagespeedonline.googleapis.com" },
        testable: true,
      },
    ],
  },
  {
    title: "Skrapery i wyszukiwanie",
    keys: [
      {
        name: "LITESCRAPE_API_KEY",
        label: "LiteScrape",
        what: "W analizie strony: pobiera strony, które blokują zwykłe pobieranie, sprawdza wizytówkę firmy w Mapach Google (ocena, liczba opinii) i czy Google w ogóle pokazuje stronę. Ok. 0,15 USD za 1000 zapytań, analiza zużywa 2-4.",
        secret: true,
        placeholder: "klucz z panelu LiteScrape",
        how: { text: "LiteScrape: panel, API keys", href: "https://litescrape.com/" },
        testable: true,
      },
      {
        name: "SERPER_API_KEY",
        label: "Serper (zapas)",
        what: "Wyniki Google i Map, gdy LiteScrape nie działa albo skończy się saldo. Ok. 1 USD za 1000 zapytań. Sprawdzenie klucza zużywa 1 zapytanie.",
        secret: true,
        placeholder: "klucz API z serper.dev",
        how: { text: "Serper: Dashboard, API Key", href: "https://serper.dev/api-key" },
        testable: true,
      },
    ],
  },
  {
    title: "AI",
    keys: [
      {
        name: "ANTHROPIC_API_KEY",
        label: "Claude (Anthropic)",
        what: "Pisanie treści stron i czat AI na stronach klientów. Bez klucza strony powstają z szablonu.",
        secret: true,
        prefixes: ["sk-ant-"],
        placeholder: "sk-ant-...",
        how: { text: "Claude Console: Settings, API keys", href: "https://console.anthropic.com/settings/keys" },
        testable: true,
      },
      {
        name: "OPENAI_API_KEY",
        label: "OpenAI (GPT Image)",
        what: "Zdjęcia nieruchomości, gdy biuro nie ma własnych (nagłówek, oferty bez zdjęć, poradnik). Ten sam klucz co w CRM.",
        secret: true,
        prefixes: ["sk-"],
        placeholder: "sk-...",
        how: { text: "OpenAI: API keys", href: "https://platform.openai.com/api-keys" },
        testable: false,
      },
    ],
  },
  {
    title: "Poczta",
    keys: [
      {
        name: "SMTP_HOST",
        label: "Serwer SMTP",
        what: "Serwer poczty wychodzącej z ustawień skrzynki u dostawcy poczty, np. smtp.twojadomena.pl, ssl0.ovh.net albo smtp.gmail.com.",
        secret: false,
        placeholder: "smtp.twojadomena.pl",
        testable: false,
      },
      {
        name: "SMTP_PORT",
        label: "Port SMTP",
        what: "465 (szyfrowanie SSL/TLS, zalecany) albo 587 (STARTTLS). Bez wpisu używamy 465. Połączenie zawsze jest szyfrowane.",
        secret: false,
        placeholder: "465",
        testable: false,
      },
      {
        name: "SMTP_USER",
        label: "Login SMTP",
        what: "Zwykle pełny adres skrzynki, np. biuro@twojadomena.pl.",
        secret: false,
        placeholder: "biuro@twojadomena.pl",
        testable: false,
      },
      {
        name: "SMTP_PASS",
        label: "Hasło SMTP",
        what: "Hasło do skrzynki albo hasło aplikacji (Gmail i Google Workspace z weryfikacją dwuetapową). Po zapisaniu sprawdzamy połączenie i logowanie, bez wysyłania maila.",
        secret: true,
        placeholder: "hasło skrzynki",
        how: { text: "Gmail: hasło aplikacji", href: "https://myaccount.google.com/apppasswords" },
        testable: true,
      },
      {
        name: "MAIL_FROM",
        label: "Nadawca maili",
        what: "Nazwa i adres nadawcy, zwykle ten sam adres co login, np. Strona w 3 godziny <biuro@twojadomena.pl>. Serwer może odrzucić adres inny niż skrzynka, na którą się logujesz.",
        secret: false,
        placeholder: "Strona w 3 godziny <biuro@twojadomena.pl>",
        testable: false,
      },
      {
        name: "IMAP_HOST",
        label: "Serwer poczty przychodzącej (IMAP)",
        what: "Odbiór maili do zakładki Poczta (odpowiedzi firm). Bez wpisu używamy serwera SMTP; login i hasło są te same co przy wysyłce.",
        secret: false,
        placeholder: "jak serwer SMTP",
        testable: false,
      },
      {
        name: "IMAP_PORT",
        label: "Port IMAP",
        what: "Zwykle 993 (SSL/TLS). Bez wpisu używamy 993.",
        secret: false,
        placeholder: "993",
        testable: false,
      },
      {
        name: "STRONY_OPERATORS",
        label: "Twój e-mail (operator)",
        what: "Na ten adres idą powiadomienia o zgłoszeniach i płatnościach oraz próbne maile do firm. Kilka adresów oddziel przecinkiem. Te adresy mogą też logować się do panelu kodem z maila.",
        secret: false,
        placeholder: "ty@twojadomena.pl",
        testable: false,
      },
    ],
  },
  {
    title: "Płatności",
    keys: [
      {
        name: "STRIPE_SECRET_KEY",
        label: "Stripe: klucz tajny",
        what: "Płatności za strony i abonamenty. Klucz sk_test_ to tryb testowy Stripe, sk_live_ to prawdziwe płatności.",
        secret: true,
        prefixes: ["sk_", "rk_"],
        placeholder: "sk_live_... albo sk_test_...",
        how: { text: "Stripe: Developers, API keys", href: "https://dashboard.stripe.com/apikeys" },
        testable: true,
      },
      {
        name: "STRIPE_WEBHOOK_SECRET",
        label: "Stripe: sekret webhooka",
        what: "Potwierdzenia płatności. W Stripe dodaj adres <adres serwisu>/api/stripe/webhook i skopiuj sekret podpisu.",
        secret: true,
        prefixes: ["whsec_"],
        placeholder: "whsec_...",
        how: { text: "Stripe: Developers, Webhooks", href: "https://dashboard.stripe.com/webhooks" },
        testable: false,
      },
    ],
  },
];

export const KEY_DEFS: KeyDef[] = KEY_GROUPS.flatMap((g) => g.keys);
export const keyDef = (name: string) => KEY_DEFS.find((k) => k.name === name) ?? null;

type Item = { enc: string; setAt: number; by: string };
type Stored = { items: Partial<Record<KeyName, Item>> };
const REC = "klucze";
const TTL = 60_000;

const gl = globalThis as unknown as { __stronyKluczeLoad?: Promise<void> | null; __stronyKluczeBad?: string[] };

async function cryptoKey(): Promise<Buffer | null> {
  return serverKey("klucze-api");
}

function encrypt(k: Buffer, text: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", k, iv);
  const ct = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), ct.toString("base64url")].join(":");
}

function decrypt(k: Buffer, enc: string): string | null {
  try {
    const [v, iv, tag, ct] = enc.split(":");
    if (v !== "v1") return null;
    const d = createDecipheriv("aes-256-gcm", k, Buffer.from(iv, "base64url"));
    d.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([d.update(Buffer.from(ct, "base64url")), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

async function readStored(): Promise<Stored> {
  const row = await db.get<Stored>("setting", REC);
  return { items: row?.data?.items ?? {} };
}

/** Wczytuje klucze z bazy do pamięci serwera (co najwyżej raz na minutę, force = od razu). */
export async function loadSettings(force = false): Promise<void> {
  const cur = panelKeys();
  if (!force && cur && Date.now() - cur.at < TTL) return;
  if (gl.__stronyKluczeLoad) return gl.__stronyKluczeLoad;
  gl.__stronyKluczeLoad = (async () => {
    try {
      const [stored, k] = await Promise.all([readStored(), cryptoKey()]);
      const values: Record<string, string> = {};
      const bad: string[] = [];
      for (const [name, item] of Object.entries(stored.items)) {
        if (!item || !keyDef(name)) continue;
        const v = k ? decrypt(k, item.enc) : null;
        if (v) values[name] = v;
        else bad.push(name);
      }
      gl.__stronyKluczeBad = bad;
      setPanelKeys({ values, at: Date.now() });
    } catch (err) {
      // Baza chwilowo niedostępna: zostają poprzednie klucze, kolejna próba za kilka sekund.
      console.error(`[ustawienia] nie udało się wczytać kluczy: ${(err as Error).message.slice(0, 200)}`);
      setPanelKeys({ values: cur?.values ?? {}, at: Date.now() - TTL + 10_000 });
    } finally {
      gl.__stronyKluczeLoad = null;
    }
  })();
  return gl.__stronyKluczeLoad;
}

export type SaveError = "pusty" | "format" | "dlugi" | "sekret" | "nieznany";

/** Porządkuje wklejoną wartość: klucze bez spacji i nowych linii, nadawca maila tylko przycięty. */
export function cleanValue(def: KeyDef, raw: string): { value: string } | { error: SaveError } {
  let value = def.secret ? raw.replace(/\s+/g, "") : raw.trim().replace(/\s+/g, " ");
  // Hasło do poczty może mieć spacje w środku; hasło aplikacji Google ("abcd efgh ijkl mnop") działa bez nich.
  if (def.name === "SMTP_PASS") value = /^\s*([a-z]{4} ){3}[a-z]{4}\s*$/.test(raw) ? raw.replace(/\s+/g, "") : raw.replace(/[\r\n]+/g, "").trim();
  if (!value) return { error: "pusty" };
  if (value.length > 400) return { error: "dlugi" };
  if (def.prefixes && !def.prefixes.some((p) => value.startsWith(p))) return { error: "format" };
  if ((def.name === "SMTP_HOST" || def.name === "IMAP_HOST") && !/^([a-z0-9-]+\.)+[a-z]{2,}$|^\d{1,3}(\.\d{1,3}){3}$/i.test(value)) return { error: "format" };
  if ((def.name === "SMTP_PORT" || def.name === "IMAP_PORT") && !(/^\d{1,5}$/.test(value) && Number(value) > 0 && Number(value) < 65536)) return { error: "format" };
  if (def.name === "SMTP_USER" && /\s/.test(value)) return { error: "format" };
  if (def.name === "SMTP_HOST" || def.name === "IMAP_HOST") return { value: value.toLowerCase() };
  if (def.name === "STRONY_OPERATORS" && !value.split(/[,;\s]+/).filter(Boolean).every((e) => /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(e))) return { error: "format" };
  if (def.name === "MAIL_FROM" && !/^([^<>@]{0,80}<)?[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}>?$/i.test(value)) return { error: "format" };
  return { value };
}

/** Zapis albo usunięcie (value = null) klucza z panelu. */
export async function saveKey(name: KeyName, value: string | null, by: string): Promise<SaveError | null> {
  const k = await cryptoKey();
  if (!k) return "sekret";
  const stored = await readStored();
  if (value === null) delete stored.items[name];
  else stored.items[name] = { enc: encrypt(k, value), setAt: Date.now(), by };
  await db.put("setting", REC, null, stored);
  await loadSettings(true);
  return null;
}

export type KeyStatus = KeyDef & {
  source: "panel" | "serwer" | null;
  inPanel: boolean;
  unreadable: boolean;
  setAt: number | null;
  by: string | null;
  /** Bezpieczny opis wartości: nadawca maila w całości, przy Stripe tryb (testowy/prawdziwy), poza tym nic. */
  shown: string | null;
};

export async function keyStatuses(): Promise<KeyStatus[]> {
  await loadSettings(true);
  const stored = await readStored().catch((): Stored => ({ items: {} }));
  const bad = new Set(gl.__stronyKluczeBad ?? []);
  return KEY_DEFS.map((d) => {
    const item = stored.items[d.name];
    const v = key(d.name);
    let shown: string | null = null;
    if (!d.secret && v) shown = v;
    if (d.name === "STRIPE_SECRET_KEY" && v) shown = /_test_/.test(v) ? "tryb testowy Stripe" : "prawdziwe płatności";
    return { ...d, source: keySource(d.name), inPanel: Boolean(item), unreadable: bad.has(d.name), setAt: item?.setAt ?? null, by: item?.by ?? null, shown };
  });
}

export type TestResult = "ok" | "zly" | "dostep" | "limit" | "siec" | "brak" | "szyfrowanie" | "smtp-brak";

/** Bezpłatne sprawdzenie, czy klucz działa (bez wysyłania maili i bez płatnych zapytań). */
export async function testKey(name: KeyName): Promise<TestResult> {
  await loadSettings();
  if (name.startsWith("SMTP_")) return testSmtp();
  const v = key(name);
  if (!v) return "brak";
  const byStatus = (s: number): TestResult => (s === 401 || s === 400 ? "zly" : s === 403 ? "dostep" : s === 429 ? "limit" : "siec");
  try {
    if (name === "PAGESPEED_API_KEY") {
      const q = new URLSearchParams({ url: "https://example.com/", strategy: "mobile", category: "PERFORMANCE", key: v });
      const res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${q}`, { signal: AbortSignal.timeout(90_000) });
      return res.ok ? "ok" : byStatus(res.status);
    }
    if (name === "LITESCRAPE_API_KEY") {
      // Stan klucza i saldo: bez kosztu.
      const res = await fetch("https://api.litescrape.com/api/keys/status", { headers: { Authorization: `Bearer ${v}` }, signal: AbortSignal.timeout(15_000) });
      if (res.status === 402) return "limit";
      return res.ok ? "ok" : byStatus(res.status);
    }
    if (name === "SERPER_API_KEY") {
      const res = await fetch("https://google.serper.dev/search", {
        method: "POST",
        headers: { "X-API-KEY": v, "Content-Type": "application/json" },
        body: JSON.stringify({ q: "strona internetowa", gl: "pl", hl: "pl", num: 1 }),
        signal: AbortSignal.timeout(20_000),
      });
      return res.ok ? "ok" : byStatus(res.status);
    }
    if (name === "ANTHROPIC_API_KEY") {
      const client = new Anthropic({ apiKey: v, maxRetries: 0, timeout: 20_000 });
      try {
        await client.models.list({ limit: 1 });
        return "ok";
      } catch (err) {
        if (err instanceof Anthropic.AuthenticationError) return "zly";
        if (err instanceof Anthropic.PermissionDeniedError) return "dostep";
        if (err instanceof Anthropic.RateLimitError) return "limit";
        return "siec";
      }
    }
    if (name === "STRIPE_SECRET_KEY") {
      const res = await fetch("https://api.stripe.com/v1/balance", { headers: { Authorization: `Bearer ${v}` }, signal: AbortSignal.timeout(15_000) });
      return res.ok ? "ok" : byStatus(res.status);
    }
    return "brak";
  } catch {
    return "siec";
  }
}

/** Poczta: połączenie, szyfrowanie i logowanie na serwer SMTP, bez wysyłania maila. */
async function testSmtp(): Promise<TestResult> {
  const cfg = smtpConfig();
  if (!cfg) return "smtp-brak";
  try {
    await smtpVerify(cfg);
    return "ok";
  } catch (err) {
    if (!(err instanceof SmtpError)) return "siec";
    if (err.stage === "logowanie") return err.code === 534 ? "dostep" : "zly";
    if (err.stage === "szyfrowanie") return "szyfrowanie";
    return "siec";
  }
}

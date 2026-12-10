import type { SmtpConfig } from "./smtp";
/**
 * Ustawienia serwisu: zmienne środowiskowe i klucze API wpisane w panelu operatora (/admin/ustawienia, lib/settings.ts).
 * Klucz z panelu ma pierwszeństwo, zmienna serwera jest zapasem. Wartości kluczy nigdy nie trafiają do przeglądarki ani logów;
 * panel pokazuje tylko, czy dany klucz jest ustawiony i skąd pochodzi.
 */

export const isProd = process.env.NODE_ENV === "production";

function env(name: string): string {
  return (process.env[name] ?? "").trim();
}

/** Klucze z panelu operatora, odszyfrowane w pamięci serwera (wczytuje je lib/settings.ts). */
type PanelKeys = { values: Record<string, string>; at: number };
const gk = globalThis as unknown as { __stronyKlucze?: PanelKeys };

export function panelKeys(): PanelKeys | undefined {
  return gk.__stronyKlucze;
}

export function setPanelKeys(v: PanelKeys): void {
  gk.__stronyKlucze = v;
}

/** Klucz API: najpierw z panelu, potem ze zmiennej serwera. */
export function key(name: string): string {
  return (gk.__stronyKlucze?.values[name] ?? "").trim() || env(name);
}

export function keySource(name: string): "panel" | "serwer" | null {
  if ((gk.__stronyKlucze?.values[name] ?? "").trim()) return "panel";
  return env(name) ? "serwer" : null;
}

export function operators(): string[] {
  // Z panelu (/admin/ustawienia) albo ze zmiennej serwera.
  return key("STRONY_OPERATORS")
    .split(/[,;\s]+/)
    .map((e) => e.toLowerCase())
    .filter((e) => e.includes("@"));
}

/** Ustawienia serwera poczty (SMTP) z panelu albo serwera. Port domyślnie 465 (TLS od początku). */
export function smtpConfig(): SmtpConfig | null {
  const host = key("SMTP_HOST");
  const user = key("SMTP_USER");
  const pass = key("SMTP_PASS");
  if (!host || !user || !pass) return null;
  const port = Number(key("SMTP_PORT") || 465);
  return { host, user, pass, port: Number.isInteger(port) && port > 0 && port < 65536 ? port : 465 };
}

/**
 * Poczta przychodząca (IMAP): domyślnie ta sama skrzynka co wysyłka (serwer, login i hasło SMTP), port 993 (TLS).
 * IMAP_HOST i IMAP_PORT tylko, gdy dostawca ma osobny serwer odbioru.
 */
export function imapConfig(): { host: string; port: number; user: string; pass: string } | null {
  const host = key("IMAP_HOST") || key("SMTP_HOST");
  const user = key("SMTP_USER");
  const pass = key("SMTP_PASS");
  if (!host || !user || !pass) return null;
  const port = Number(key("IMAP_PORT") || 993);
  return { host, user, pass, port: Number.isInteger(port) && port > 0 && port < 65536 ? port : 993 };
}

export const mailReady = () => Boolean(smtpConfig() && key("MAIL_FROM"));
export const aiReady = () => Boolean(key("ANTHROPIC_API_KEY"));
export const stripeReady = () => Boolean(key("STRIPE_SECRET_KEY"));
export const stripeWebhookReady = () => Boolean(key("STRIPE_WEBHOOK_SECRET"));
export const pagespeedKey = () => key("PAGESPEED_API_KEY");
export const domain = () => env("STRONY_DOMENA").toLowerCase();

/** Ile nowych stron dziennie może zrobić AI (ochrona kredytów API). Domyślnie 30. */
export function dailyGenerationLimit(): number {
  // Pusta albo brakująca zmienna = domyślnie 30 (Number("") to 0 i blokowało wszystkie strony).
  const raw = (env("STRONY_LIMIT_DZIENNY") ?? "").trim();
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 30;
}

export const liteScrapeKey = () => key("LITESCRAPE_API_KEY");
export const serperKey = () => key("SERPER_API_KEY");
export const scrapersReady = () => Boolean(liteScrapeKey() || serperKey());

/** Ile płatnych zapytań do skraperów (LiteScrape, Serper) dziennie może zrobić serwis. Domyślnie 300 (ok. 0,05 USD w LiteScrape). */
export function dailyScraperLimit(): number {
  const raw = env("STRONY_LIMIT_SKRAPERY");
  const n = Number(raw);
  return raw !== "" && Number.isFinite(n) && n >= 0 ? Math.floor(n) : 300;
}

/** Tryb testowy płatności: bez kluczy Stripe i tylko poza produkcją. */
export const paymentSimulation = () => !stripeReady() && !isProd;

/** Tryb testowy poczty: bez ustawień SMTP i poza produkcją kod logowania widać od razu na stronie. */
export const mailPreview = () => !mailReady() && !isProd;

/**
 * Adres serwisu do linków w mailach i powrotów ze Stripe. Najpierw STRONY_URL, potem nagłówki zapytania
 * (Coolify ustawia x-forwarded-host i x-forwarded-proto).
 */
export function originFrom(req: Request): string {
  const fixed = env("STRONY_URL").replace(/\/+$/, "");
  if (fixed) return fixed;
  const h = req.headers;
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3200";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") || /^\d+\.\d+\.\d+\.\d+/.test(host) ? "http" : "https");
  return `${proto.split(",")[0].trim()}://${host.split(",")[0].trim()}`;
}

/** Publiczny adres strony klienta: subdomena, gdy jest STRONY_DOMENA, inaczej podgląd pod /s/<slug>. */
export function siteUrl(origin: string, slug: string): string {
  const d = domain();
  if (d) return `https://${slug}.${d}`;
  return `${origin}/s/${slug}`;
}

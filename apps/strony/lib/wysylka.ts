import { createHmac, timingSafeEqual } from "node:crypto";
import { Pool } from "pg";
import { mailReady, siteUrl } from "./config";
import { db } from "./db";
import { katalogReady } from "./katalog";
import { mails, notifyOperators, sendMail } from "./mail";
import { loadSettings } from "./settings";
import { trackedLinks } from "./klik";
import { demoFor } from "./stara-strona";
import { serverKey } from "./secret";
import { getAnalysis, getStoredSite, listAnalyses, patchAnalysis } from "./store";

/**
 * Mail do firmy z linkiem do jej nowej strony (strony zrobione z bazy firm, /admin/baza -> "Zrób stronę").
 * Dwie drogi: przycisk "Akceptuję, wyślij" w /admin/produkcja albo automat zaraz po zrobieniu strony.
 * Automat jest domyślnie WYŁĄCZONY, włącza go Witek przełącznikiem w panelu (wysyłka do klientów = jego decyzja).
 * Zawsze: jeden mail na firmę, tylko gdy poczta (SMTP) działa, bez adresów wypisanych (nasza lista i mail_suppressions
 * katalogu), automat tylko dla stron napisanych przez AI i najwyżej AUTO_DAILY_LIMIT maili dziennie.
 */

export const AUTO_DAILY_LIMIT = 20;

type Config = { auto: boolean; changedAt: number; by: string | null };
const CFG_ID = "wysylka";

export async function outreachConfig(): Promise<Config> {
  return (await db.get<Config>("setting", CFG_ID))?.data ?? { auto: false, changedAt: 0, by: null };
}

export async function setAuto(auto: boolean, by: string): Promise<void> {
  await db.put<Config>("setting", CFG_ID, null, { auto, changedAt: Date.now(), by });
}

export const normEmail = (e: string) => e.trim().toLowerCase();

// ---------- Wypisani ----------

type Suppression = { email: string; reason: "wypisanie" | "recznie"; at: number };

export async function isSuppressed(email: string): Promise<boolean> {
  const e = normEmail(email);
  if (e.length > 120 || (await db.get<Suppression>("suppression", e))) return true;
  return katalogSuppressed(e);
}

export async function suppress(email: string, reason: Suppression["reason"]): Promise<void> {
  const e = normEmail(email);
  if (!e.includes("@") || e.length > 120) return;
  await db.put<Suppression>("suppression", e, null, { email: e, reason, at: Date.now() });
}

const g = globalThis as unknown as { __katalogSupp?: Pool };

/** Lista "nie pisać" katalogu rankingu (wypisani z maili rankingu, odbicia, prośby o usunięcie). Błąd bazy = nie wysyłamy. */
async function katalogSuppressed(e: string): Promise<boolean> {
  if (!katalogReady()) return false;
  g.__katalogSupp ??= new Pool({ connectionString: process.env.KATALOG_DATABASE_URL, max: 1 });
  try {
    const r = await g.__katalogSupp.query("select 1 from mail_suppressions where email_norm = $1 limit 1", [e]);
    return (r.rowCount ?? 0) > 0;
  } catch (err) {
    console.error(`[wysylka] mail_suppressions: ${(err as Error).message}`);
    return true;
  }
}

async function tokenKey(): Promise<Buffer | null> {
  return serverKey("wypisz");
}

export async function unsubscribeToken(email: string): Promise<string | null> {
  const k = await tokenKey();
  return k ? createHmac("sha256", k).update(normEmail(email)).digest("base64url").slice(0, 32) : null;
}

export async function verifyUnsubscribe(email: string, token: string): Promise<boolean> {
  const t = await unsubscribeToken(email);
  if (!t || token.length !== t.length) return false;
  return timingSafeEqual(Buffer.from(t), Buffer.from(token));
}

export async function unsubscribeUrl(origin: string, email: string): Promise<string> {
  const e = Buffer.from(normEmail(email)).toString("base64url");
  return `${origin}/wypisz?e=${e}&t=${(await unsubscribeToken(email)) ?? ""}`;
}

export function decodeEmail(e: string): string | null {
  try {
    const s = Buffer.from(e, "base64url").toString("utf8");
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 254 ? normEmail(s) : null;
  } catch {
    return null;
  }
}

// ---------- Wysyłka ----------

export type SendResult = { ok: true } | { ok: false; why: string };

async function sentToday(): Promise<number> {
  const since = Date.now() - 24 * 3600_000;
  return (await listAnalyses(1000)).filter((a) => a.outreach?.sentAt && a.outreach.by === "auto" && a.outreach.sentAt >= since).length;
}

/** Czy da się wysłać (bez wysyłania): powód odmowy albo null. Te same warunki dla przycisku i automatu. */
export async function cannotSend(analysisId: string): Promise<string | null> {
  const a = await getAnalysis(analysisId);
  if (!a) return "Nie ma takiej strony.";
  if (a.contact?.source !== "ranking") return "To nie jest strona z bazy firm (klient sam zamówił, mail już dostał).";
  if (a.gen.status !== "gotowa" || !a.gen.slug) return "Strona nie jest jeszcze gotowa.";
  if (a.outreach?.sentAt) return "Mail do tej firmy już poszedł.";
  if (!a.contact.email) return "Firma nie ma maila.";
  if (!mailReady()) return "Poczta (SMTP) nie jest ustawiona w /admin/ustawienia.";
  if (await isSuppressed(a.contact.email)) return "Firma wypisała się z maili albo prosiła o usunięcie.";
  return null;
}

export async function sendSiteToFirm(analysisId: string, origin: string, by: "auto" | "operator", operator: string | null = null): Promise<SendResult> {
  await loadSettings();
  const why = await cannotSend(analysisId);
  if (why) return { ok: false, why };
  const a = (await getAnalysis(analysisId))!;
  const stored = await getStoredSite(a.gen.slug!);
  if (!stored) return { ok: false, why: "Nie ma zapisanej strony." };
  if (by === "auto") {
    if (!a.gen.ai) return { ok: false, why: "Strona z szablonu (bez AI) - czeka na Twoją akceptację." };
    if ((await sentToday()) >= AUTO_DAILY_LIMIT) return { ok: false, why: `Automat wysłał już ${AUTO_DAILY_LIMIT} maili w ciągu doby - reszta czeka.` };
  }
  const to = a.contact!.email;
  // Znacznik przed wysyłką: dwa kliknięcia naraz nie wyślą dwóch maili.
  let first = false;
  await patchAnalysis(analysisId, (x) => {
    if (x.outreach?.sentAt) return;
    first = true;
    x.outreach = { sentAt: Date.now(), to, by, error: null, operator };
  });
  if (!first) return { ok: false, why: "Mail do tej firmy już poszedł." };
  // Firma z ręcznie dopracowanym demem (lib/dema.json): w mailu link do dema, panel jak zawsze na /s/<slug>/panel.
  const demo = demoFor(analysisId);
  const url = demo ? origin + demo : siteUrl(origin, stored.site.slug);
  const panel = `${siteUrl(origin, stored.site.slug)}/panel`;
  // Linki w HTML idą przez /k/<token> (lib/klik.ts), żeby było widać kliknięcia z maila.
  const track = await trackedLinks(origin, analysisId);
  const m = await sendMail(mails.siteForFirm(to, stored.site.company.name, stored.site.company.city, url, stored.site.previewDays, await unsubscribeUrl(origin, to), track, panel));
  if (m.status !== "wyslany") {
    await patchAnalysis(analysisId, (x) => {
      x.outreach = { sentAt: null, to, by, error: m.error ?? "Mail nie wyszedł.", operator };
    });
    return { ok: false, why: m.error ?? "Mail nie wyszedł." };
  }
  return { ok: true };
}

/** Wołane po zrobieniu strony: gdy automat jest włączony, wysyła; gdy nie wyszło, zapisuje powód (widać go w panelu). */
export async function autoSendAfterGeneration(analysisId: string, origin: string): Promise<void> {
  if (!(await outreachConfig()).auto) return;
  const r = await sendSiteToFirm(analysisId, origin, "auto");
  if (r.ok) return;
  await patchAnalysis(analysisId, (x) => {
    if (!x.outreach?.sentAt) x.outreach = { sentAt: null, to: x.contact?.email ?? "", by: "auto", error: r.why, operator: null };
  });
  if (/SMTP|Poczta/.test(r.why)) await notifyOperators("Automat nie wysłał maila do firmy", `${r.why}\n\n${origin}/admin/produkcja`).catch(() => {});
}

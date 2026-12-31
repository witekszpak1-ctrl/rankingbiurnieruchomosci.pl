import nodemailer from "nodemailer";

import { mailContent } from "./zgloszenia";
import { claimUnmailed, releaseUnmailed } from "./zgloszenia-repo";

/**
 * E-mail o nowych zgłoszeniach z portali. Co 2 minuty sprawdzamy bazę i wysyłamy jeden mail o wszystkim, co doszło.
 * Zmienne jak w robocie (apps/worker/katalog_worker/balance.py): SMTP_HOST, SMTP_PORT (465), SMTP_USER, SMTP_PASSWORD,
 * ALERT_EMAIL (odbiorca) i ALERT_FROM (nadawca). Bez kompletu zmiennych nic nie wysyłamy i niczego nie oznaczamy.
 */

const EVERY_MS = 2 * 60_000;

export type MailConfig = { host: string; port: number; user: string; pass: string; to: string; from: string };

export function mailConfig(env: Record<string, string | undefined> = process.env): MailConfig | null {
  const v = (n: string) => env[n]?.trim() ?? "";
  const [host, user, pass, to] = [v("SMTP_HOST"), v("SMTP_USER"), v("SMTP_PASSWORD"), v("ALERT_EMAIL")];
  if (!host || !user || !pass || !to) return null;
  return { host, port: Number(v("SMTP_PORT")) || 465, user, pass, to, from: v("ALERT_FROM") || user };
}

export type SendFn = (c: MailConfig, subject: string, text: string) => Promise<void>;

const smtpSend: SendFn = async (c, subject, text) => {
  const transport = nodemailer.createTransport({
    host: c.host, port: c.port, secure: c.port === 465, requireTLS: true, auth: { user: c.user, pass: c.pass },
    connectionTimeout: 20_000, greetingTimeout: 20_000, socketTimeout: 30_000,
  });
  await transport.sendMail({ from: { name: "AI Stats", address: c.from }, to: c.to, subject, text });
};

/** Jedna runda: zwraca liczbę zgłoszeń, o których poszedł mail. */
export async function sendNewZgloszenia(config = mailConfig(), send: SendFn = smtpSend): Promise<number> {
  if (!config) return 0;
  const items = await claimUnmailed();
  if (!items.length) return 0;
  const { subject, text } = mailContent(items, "https://aistats.pl");
  try {
    await send(config, subject, text);
  } catch (e) {
    await releaseUnmailed(items);
    throw e;
  }
  return items.length;
}

const g = globalThis as unknown as { __zgloszeniaTimer?: NodeJS.Timeout };

/** Uruchamiane raz przy starcie serwera (instrumentation.ts). Kolejna runda rusza dopiero po końcu poprzedniej. */
export function startZgloszeniaMail(): void {
  if (g.__zgloszeniaTimer || !mailConfig()) return;
  const round = async () => {
    try {
      const n = await sendNewZgloszenia();
      if (n) console.log(`[zgloszenia] e-mail o ${n} zgłoszeniach wysłany`);
    } catch (e) {
      const code = e && typeof e === "object" && "code" in e ? String((e as { code?: unknown }).code) : "";
      console.error("[zgloszenia] e-mail nie wyszedł", code || (e instanceof Error ? e.name : "błąd"));
    }
    g.__zgloszeniaTimer = setTimeout(round, EVERY_MS);
  };
  g.__zgloszeniaTimer = setTimeout(round, 20_000);
}

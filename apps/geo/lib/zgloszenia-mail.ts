import { crmStatsConfig } from "./crm-traffic";
import { mailContent } from "./zgloszenia";
import { claimUnmailed, releaseUnmailed } from "./zgloszenia-repo";

/**
 * E-mail o nowych zgłoszeniach z portali. Co 2 minuty sprawdzamy bazę i wysyłamy jeden mail o wszystkim, co doszło.
 * Pocztę ma Witek CRM (POST /api/webhooks/aistats/zgloszenia, ten sam CRM_STATS_TOKEN co „Ruch i boty”), więc AI Stats nie trzyma
 * haseł do skrzynki, a odbiorcę zna tylko CRM. Bez tokenu nic nie wysyłamy i niczego nie oznaczamy.
 */

const EVERY_MS = 2 * 60_000;

export type CrmConfig = { base: string; token: string };
export type SendFn = (c: CrmConfig, subject: string, lines: string[]) => Promise<void>;

export const crmSend: SendFn = async (c, subject, lines) => {
  const res = await fetch(`${c.base}/api/webhooks/aistats/zgloszenia`, {
    method: "POST",
    headers: { Authorization: `Bearer ${c.token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ subject, lines }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw Object.assign(new Error("CRM"), { code: `CRM ${res.status}` });
};

/** Jedna runda: zwraca liczbę zgłoszeń, o których poszedł mail. */
export async function sendNewZgloszenia(config = crmStatsConfig(), send: SendFn = crmSend): Promise<number> {
  if (!config) return 0;
  const items = await claimUnmailed();
  if (!items.length) return 0;
  const { subject, lines } = mailContent(items);
  try {
    await send(config, subject, lines);
  } catch (e) {
    await releaseUnmailed(items);
    throw e;
  }
  return items.length;
}

const g = globalThis as unknown as { __zgloszeniaTimer?: NodeJS.Timeout };

/** Uruchamiane raz przy starcie serwera (instrumentation.ts). Kolejna runda rusza dopiero po końcu poprzedniej. */
export function startZgloszeniaMail(): void {
  if (g.__zgloszeniaTimer || !crmStatsConfig()) return;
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

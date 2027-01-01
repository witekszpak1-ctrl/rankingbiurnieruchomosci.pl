import { mailWorks, sendPortalMail } from "@/lib/poczta-serwer";
import { listMailPortals } from "@/lib/poczta-repo";

/**
 * Maile z odznaką dla biur (wysyłkę prowadzi flyilo, lib/laureaci.ts) wychodzą z adresu rankingu, nie z flyilo (Witek 1.01.2027).
 * Zamiast wspólnego hasła: flyilo podaje jednorazowy numer, a treść i odbiorcę pobieramy sami z flyilo.com. Zmyślony numer nic nie da.
 */
export const dynamic = "force-dynamic";

const SOURCE = "https://flyilo.com/api/odznaka-mail/";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Czy skrzynka portali działa. Bez szczegółów, bo adres jest publiczny. */
export async function GET(): Promise<Response> {
  return json({ gotowe: await mailWorks().catch(() => false) });
}

export async function POST(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => null)) as { numer?: unknown } | null;
  const id = typeof body?.numer === "string" && /^[0-9a-f]{48}$/.test(body.numer) ? body.numer : null;
  if (!id) return json({ blad: "Zły numer." }, 400);
  const r = await fetch(SOURCE + id, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15_000) }).catch(() => null);
  const m = r?.ok ? ((await r.json().catch(() => null)) as Record<string, unknown> | null) : null;
  const text = (k: string, max: number) => (typeof m?.[k] === "string" && (m[k] as string).length <= max ? (m[k] as string) : "");
  const mail = { to: text("to", 200), subject: text("subject", 400), text: text("text", 20_000), html: text("html", 60_000), unsubscribe: text("unsubscribe", 600), fromName: text("fromName", 100) };
  if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[a-z]{2,}$/i.test(mail.to) || Object.values(mail).some((v) => !v) || /[<>"\r\n]/.test(mail.fromName)) return json({ blad: "Nie ma takiego maila." }, 404);
  const portal = (await listMailPortals()).find((p) => p.slug === "nieruchomosci");
  if (!portal) return json({ blad: "Nie ma portalu biur nieruchomości." }, 503);
  return json({ blad: await sendPortalMail({ portal, kind: "mail", actor: "flyilo", ...mail }) });
}

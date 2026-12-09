import { createHmac, timingSafeEqual } from "node:crypto";
import { serverKey } from "./secret";
import { getAnalysis, patchAnalysis } from "./store";

/**
 * Śledzenie maila do firmy (Witek 9.12.2026: "możemy śledzić kliki z emaila"): linki w mailu idą przez /k/<token>,
 * który zapisuje kliknięcie w analizie (outreach.clicks) i przekierowuje na stronę albo panel. Otwarcia liczy
 * niewidoczny obrazek (?c=o) - mniej pewne: część programów blokuje obrazki, a Gmail pobiera je przez swój serwer.
 * Token = id analizy + podpis HMAC, więc nikt nie dopisze kliknięć innej firmie.
 */
export type Cel = "strona" | "panel" | "o";
export type Clicks = { strona: number; panel: number; otwarcia: number; first: number | null; last: number | null };

async function sig(id: string): Promise<string | null> {
  const k = await serverKey("klik");
  return k ? createHmac("sha256", k).update(id).digest("base64url").slice(0, 16) : null;
}

export async function trackToken(id: string): Promise<string | null> {
  const s = await sig(id);
  return s ? `${id}.${s}` : null;
}

export async function readToken(t: string): Promise<string | null> {
  const i = t.lastIndexOf(".");
  if (i < 1) return null;
  const id = t.slice(0, i);
  const s = await sig(id);
  const got = t.slice(i + 1);
  if (!s || got.length !== s.length || !timingSafeEqual(Buffer.from(s), Buffer.from(got))) return null;
  return id;
}

/** Linki do maila: strona, panel i obrazek otwarcia; null, gdy serwer nie ma klucza (wtedy zwykłe linki). */
export async function trackedLinks(origin: string, id: string): Promise<{ site: string; panel: string; pixel: string } | null> {
  const t = await trackToken(id);
  if (!t) return null;
  const base = `${origin}/k/${encodeURIComponent(t)}`;
  return { site: `${base}?c=strona`, panel: `${base}?c=panel`, pixel: `${base}?c=o` };
}

export async function recordClick(id: string, c: Cel): Promise<string | null> {
  const a = await getAnalysis(id);
  if (!a?.outreach?.sentAt) return a?.gen.slug ?? null;
  await patchAnalysis(id, (x) => {
    if (!x.outreach) return;
    const k: Clicks = x.outreach.clicks ?? { strona: 0, panel: 0, otwarcia: 0, first: null, last: null };
    if (c === "o") k.otwarcia += 1;
    else {
      k[c] += 1;
      k.first ??= Date.now();
      k.last = Date.now();
    }
    x.outreach.clicks = k;
  });
  return a.gen.slug ?? null;
}

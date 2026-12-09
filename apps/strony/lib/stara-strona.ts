import type { Analysis } from "./store";
import type { FindingArea, FindingLevel, Report } from "./analiza/types";
import { getAnalysis, getStoredSite } from "./store";
import { readShot } from "./wyglad";
import type { NewSpeed } from "./nowa-szybkosc";
import { demoSpeed } from "./demo-szybkosc";
import DEMA from "./dema.json";

/** Analiza -> główna strona dema dla tej firmy (plik generuje scripts/demo-wspolne/zamow.py). */
export const demoFor = (id: string): string | null => (DEMA as Record<string, string>)[id] ?? null;

const lvlN = (v: number): FindingLevel => (v >= 90 ? "ok" : v >= 50 ? "uwaga" : "zle");
/** Kółka naszej nowej strony: tylko z prawdziwego pomiaru Google. SEO bez blokady podglądu (noindex). */
export function newRings(n: NewSpeed | null | undefined): Ring[] | null {
  const m = n?.mobile;
  const d = n?.desktop;
  if (m?.performance == null && d?.performance == null) return null;
  const out: Ring[] = [];
  if (m?.performance != null) out.push({ label: "Telefon", p: m.performance, text: String(m.performance), level: lvlN(m.performance) });
  if (d?.performance != null) out.push({ label: "Komputer", p: d.performance, text: String(d.performance), level: lvlN(d.performance) });
  const seo = m?.seoPub ?? d?.seoPub ?? m?.seo ?? d?.seo;
  if (seo != null) out.push({ label: "SEO", p: seo, text: String(seo), level: lvlN(seo) });
  out.push({ label: "AI (GEO)", p: 100, text: "✓", level: "ok" });
  return out;
}

/**
 * Podsumowanie starej strony firmy do belki i panelu "Zamów tę stronę" (Witek 9.12.2026): zrzut starej strony,
 * najważniejsze parametry (szybkość, SEO, widoczność w AI, telefon, wygląd) i link do pełnego raportu analizy.
 * Tylko liczby i oceny z analizy, bez danych osobowych - dlatego endpoint z tym podsumowaniem może być publiczny.
 */
export type Param = { label: string; value: string; level: FindingLevel };
/** Kółko oceny w panelu (Witek 9.12.2026: "kółka takie wyraźne"): p = wypełnienie 0-100, text = liczba albo słowo w środku. */
export type Ring = { label: string; p: number; text: string; level: FindingLevel };
export type OldSite = {
  domain: string;
  reportUrl: string;
  shotUrl: string | null;
  /** Jedno zdanie do panelu, np. "Twoja obecna strona ładuje się wolno, więc klienci odchodzą, zanim zobaczą ofertę." */
  headline: string;
  /** Ocena jednym-dwoma słowami do belki, np. "bardzo wolna". */
  tag: string;
  /** Krótki tekst do belki na komputerze, np. "Telefon 34/100 · 7,2 s · AI słabo". */
  short: string;
  params: Param[];
  bad: number;
  /** Do 4 kółek: telefon, komputer, SEO, AI. */
  rings: Ring[];
  /** Ocena całości jednym słowem: "słaba" albo "do poprawy". */
  grade: string;
  /** Kółka naszej nowej strony (z pomiaru Google), null gdy jeszcze nie zmierzona. */
  neu?: Ring[] | null;
  /** Jedno krótkie zdanie pod kółkami, np. "Strona jest bardzo wolna: ładuje się 7,6 s na telefonie." */
  verdict: string;
};

const ORDER: FindingLevel[] = ["ok", "uwaga", "zle"];
const worse = (a: FindingLevel, b: FindingLevel) => (ORDER.indexOf(a) >= ORDER.indexOf(b) ? a : b);
const WORD: Record<FindingLevel, string> = { ok: "dobrze", uwaga: "średnio", zle: "słabo" };
const sec = (ms: number) => (ms / 1000).toLocaleString("pl-PL", { maximumFractionDigits: 1 });
const lvl100 = (v: number, good = 90, mid = 50): FindingLevel => (v >= good ? "ok" : v >= mid ? "uwaga" : "zle");

function areaLevel(r: Report, area: FindingArea): FindingLevel | null {
  let out: FindingLevel | null = null;
  for (const f of r.findings) if (f.area === area) out = out ? worse(out, f.level) : f.level;
  return out;
}

export function summarize(a: Analysis, design: number | null = null, shotQuery: string | null = null): OldSite | null {
  const r = a.report;
  if (!r) return null;
  const params: Param[] = [];
  const m = r.speed.mobile;
  const d = r.speed.desktop;
  if (m?.performance != null) params.push({ label: "Szybkość na telefonie", value: `${m.performance}/100`, level: lvl100(m.performance) });
  if (m?.lcpMs != null) params.push({ label: "Czas ładowania", value: `${sec(m.lcpMs)} s`, level: m.lcpMs <= 2500 ? "ok" : m.lcpMs <= 4000 ? "uwaga" : "zle" });
  if (d?.performance != null) params.push({ label: "Szybkość na komputerze", value: `${d.performance}/100`, level: lvl100(d.performance) });
  const g = areaLevel(r, "google");
  const seo = m?.seo ?? d?.seo ?? null;
  if (g || seo != null) {
    // Wynik Google SEO bywa 100, choć brakuje tytułu albo opisu: wtedy pokazujemy słowo z naszej analizy, nie liczbę.
    if (g === "zle" || seo == null) params.push({ label: "SEO (Google)", value: WORD[g ?? "ok"], level: g ?? "ok" });
    else params.push({ label: "SEO (Google)", value: `${seo}/100`, level: lvl100(seo, 95, 80) });
  }
  const ai = areaLevel(r, "ai");
  if (ai) params.push({ label: "Widoczność w AI (GEO)", value: WORD[ai], level: ai });
  const tel = areaLevel(r, "telefon");
  if (tel) params.push({ label: "Wygoda na telefonie", value: WORD[tel], level: tel });
  const ds = design ?? r.design?.score ?? null;
  if (ds != null) params.push({ label: "Wygląd", value: `${ds}/5`, level: ds >= 4 ? "ok" : ds === 3 ? "uwaga" : "zle" });
  if (!params.length) return null;

  const slow = (m?.performance != null && m.performance < 50) || (m?.lcpMs != null && m.lcpMs > 4000);
  const old = ds != null && ds <= 2;
  const headline = slow
    ? "Twoja obecna strona ładuje się wolno, więc jest mało atrakcyjna: klienci odchodzą, zanim zobaczą ofertę, a Google pokazuje ją niżej."
    : old
      ? "Twoja obecna strona wygląda przestarzale, więc klienci ufają jej mniej i częściej wybierają konkurencję."
      : ai === "zle" || ai === "uwaga"
        ? "Twoja obecna strona jest słabo widoczna dla czatów AI i Google, więc trafia do niej mniej klientów."
        : "Nowa strona jest szybsza i lepiej przygotowana pod Google i czaty AI niż obecna.";
  const verySlow = (m?.performance != null && m.performance < 50) || (m?.lcpMs != null && m.lcpMs > 4000);
  const tag = verySlow
    ? "bardzo wolna"
    : (m?.performance != null && m.performance < 70) || (m?.lcpMs != null && m.lcpMs > 2500)
      ? "wolna"
      : old
        ? "przestarzała"
        : ai === "zle"
          ? "niewidoczna dla AI"
          : "do poprawy";
  const short = [
    m?.performance != null ? `Google ${m.performance}/100` : null,
    m?.lcpMs != null ? `${sec(m.lcpMs)} s` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  // Kółka: liczba, gdy jest wynik Google; dla ocen słownych wypełnienie wg poziomu (słabo 25, średnio 55, dobrze 90).
  const FILL: Record<FindingLevel, number> = { zle: 25, uwaga: 55, ok: 90 };
  const rings: Ring[] = [];
  if (m?.performance != null) rings.push({ label: "Telefon", p: m.performance, text: String(m.performance), level: lvl100(m.performance) });
  if (d?.performance != null) rings.push({ label: "Komputer", p: d.performance, text: String(d.performance), level: lvl100(d.performance) });
  const seoP = params.find((x) => x.label === "SEO (Google)");
  if (seoP) {
    const n = parseInt(seoP.value, 10);
    rings.push({ label: "SEO", p: Number.isNaN(n) ? FILL[seoP.level] : n, text: Number.isNaN(n) ? seoP.value : String(n), level: seoP.level });
  }
  if (ai) rings.push({ label: "AI (GEO)", p: FILL[ai], text: WORD[ai], level: ai });
  const bad = params.filter((p) => p.level === "zle").length;
  const grade = verySlow || bad >= 2 ? "słaba" : "do poprawy";
  const verdict =
    `Strona jest ${tag}` + (m?.lcpMs != null && m.lcpMs > 2500 ? `: ładuje się ${sec(m.lcpMs)}\u00a0s na telefonie.` : ".");
  return {
    domain: a.domain,
    reportUrl: `/analiza/${a.id}`,
    shotUrl: shotQuery ? `/api/stara-strona/zrzut?${shotQuery}` : null,
    headline,
    tag,
    short: short || params.map((p) => `${p.label.toLowerCase()} ${p.value}`).slice(0, 2).join(" · "),
    params,
    bad,
    rings,
    grade,
    verdict,
  };
}

/** Klucz strony: slug strony z generatora (analiza z jej zapisu) albo wprost id analizy (dema statyczne). */
export type OldSiteKey = { slug?: string | null; id?: string | null };

async function analysisFor(k: OldSiteKey): Promise<Analysis | null> {
  if (k.id) return getAnalysis(k.id);
  const s = k.slug ? await getStoredSite(k.slug) : null;
  return s?.analysisId ? getAnalysis(s.analysisId) : null;
}

const keyQuery = (k: OldSiteKey) => (k.id ? `analiza=${encodeURIComponent(k.id)}` : `slug=${encodeURIComponent(k.slug ?? "")}`);

/** Zrzut starej strony: najpierw zrzut z komputera z oceny wyglądu (/data/wyglad), potem zrzut z pomiaru Google. */
export async function oldSiteShot(k: OldSiteKey, nowa = false): Promise<{ bytes: Uint8Array; type: string } | null> {
  const a = await analysisFor(k);
  if (!a?.report) return null;
  if (nowa) {
    // Zrzut naszej nowej strony z pomiaru Google (lib/nowa-szybkosc.ts).
    const dp = k.id ? demoFor(k.id) : null;
    const shot = dp ? (await demoSpeed(dp))?.desktop?.screenshot : a.newSpeed?.desktop?.screenshot;
    const mm = shot?.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
    return mm ? { bytes: new Uint8Array(Buffer.from(mm[2], "base64")), type: mm[1] } : null;
  }
  const host = a.domain.replace(/^www\./, "");
  const own = (await readShot(host)) ?? (await readShot(`www.${host}`));
  if (own) return { bytes: own, type: "image/jpeg" };
  const data = a.report.speed.desktop?.screenshot ?? a.report.speed.mobile?.screenshot ?? null;
  const mm = data?.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  return mm ? { bytes: new Uint8Array(Buffer.from(mm[2], "base64")), type: mm[1] } : null;
}

export async function oldSiteFor(k: OldSiteKey): Promise<OldSite | null> {
  try {
    const a = await analysisFor(k);
    if (!a?.report) return null;
    const host = a.domain.replace(/^www\./, "").toLowerCase();
    const hasShot = !!(a.report.speed.desktop?.screenshot || a.report.speed.mobile?.screenshot) || !!(await readShot(host));
    // Ocena z wyglad.json jest tylko dla operatora, klientowi pokazujemy ocenę wyglądu z analizy (jest w raporcie).
    const o = summarize(a, null, hasShot ? keyQuery(k) : null);
    if (o) {
      const dp = k.id ? demoFor(k.id) : null;
      o.neu = newRings(dp ? await demoSpeed(dp) : a.newSpeed);
    }
    return o;
  } catch {
    return null;
  }
}

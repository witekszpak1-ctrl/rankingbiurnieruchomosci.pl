import { after, NextResponse, type NextRequest } from "next/server";

import { normalizeDomain } from "@/lib/audit";
import { findFirmByDomain } from "@/lib/audit-repo";
import { demoChoose, demoStart, demoState, isLiveDemo } from "@/lib/live/demo";
import { industryBySlug } from "@/lib/live/prompts";
import { catalogCities, latestLive, liveById, loadKeys, PER_SITE_PER_DAY, PER_VISITOR_PER_DAY, resumeLive, startLive, visitorHash, type LiveRow } from "@/lib/live/repo";
import { canRun, runLive } from "@/lib/live/run";
import { fold } from "@/lib/live/text";

/**
 * Darmowa analiza na żywo bez konta. POST uruchamia (albo wznawia) analizę i od razu odpowiada, a sama analiza
 * biegnie w tle po odpowiedzi (after). GET podaje stan do paska postępu. Pytania do AI odpala tylko POST z przeglądarki
 * (skrypt strony), więc roboty wyszukiwarek otwierające /audyt/... niczego nie kosztują.
 */

export const dynamic = "force-dynamic";
export const maxDuration = 300;

type State = {
  status: "none" | "running" | "needs_input" | "done" | "failed" | "limit" | "unavailable";
  stage?: string | null;
  firmName?: string | null;
  city?: string | null;
  industry?: string | null;
  detected?: { city?: string | null; industry?: string | null; citySource?: string | null; nameSource?: string };
  callsTotal?: number;
  callsDone?: number;
  error?: string | null;
  message?: string;
};

function view(row: LiveRow | null): State {
  if (!row) return { status: "none" };
  return {
    status: row.status,
    stage: row.stage,
    firmName: row.firmName,
    city: row.city,
    industry: row.industry,
    detected: { city: row.detected.city ?? null, industry: row.detected.industry ?? null, citySource: row.detected.citySource ?? null, nameSource: row.detected.nameSource },
    callsTotal: row.callsTotal,
    callsDone: row.callsDone,
    error: row.status === "failed" ? row.error : null,
  };
}

function json(state: State, status = 200) {
  return NextResponse.json(state, { status, headers: { "Cache-Control": "no-store" } });
}

function clientIp(req: NextRequest): string | null {
  return req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}

/** Zapytania tylko z naszej strony (nagłówek Origin, gdy przeglądarka go wysyła). */
function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const domain = normalizeDomain(req.nextUrl.searchParams.get("domena"));
  if (!domain) return json({ status: "failed", error: "Niepoprawny adres strony." }, 400);
  if (isLiveDemo()) return json(demoState(domain) as State);
  try {
    return json(view(await latestLive(domain)));
  } catch {
    return json({ status: "unavailable", message: "Analiza jest chwilowo niedostępna." }, 503);
  }
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ status: "failed", error: "Niedozwolone źródło zapytania." }, 403);
  const body = (await req.json().catch(() => ({}))) as { domain?: unknown; city?: unknown; industry?: unknown; retry?: unknown };
  const domain = normalizeDomain(typeof body.domain === "string" ? body.domain : null);
  if (!domain) return json({ status: "failed", error: "To nie wygląda na adres strony firmy. Wpisz zwykłą domenę, np. mojafirma.pl." }, 400);
  if (isLiveDemo()) {
    const choice = typeof body.city === "string" && typeof body.industry === "string";
    return json((choice ? demoChoose(domain, String(body.city), String(body.industry)) : demoStart(domain)) as State);
  }

  try {
    // Wybór miasta i branży dla przebiegu, który na nie czeka: bez nowego limitu i bez ponownego czytania strony.
    if (typeof body.city === "string" || typeof body.industry === "string") {
      const current = await latestLive(domain);
      const city = typeof body.city === "string" ? body.city.replace(/\s+/g, " ").trim().slice(0, 80) : "";
      const industry = industryBySlug(typeof body.industry === "string" ? body.industry : null);
      if (!current || current.status !== "needs_input") return json(view(current));
      if (city.length < 2 || !/^[\p{L}][\p{L} .'-]*$/u.test(city)) return json({ ...view(current), error: "Wpisz nazwę miasta." }, 400);
      if (!industry) return json({ ...view(current), error: "Wybierz branżę." }, 400);
      // Ręcznie wpisane miasto musi być z naszej listy (pytanie trafia do wspólnej biblioteki pomiarów).
      const cities = await catalogCities();
      const known = cities.length ? cities.find((c) => fold(c) === fold(city)) : city;
      if (!known) return json({ ...view(current), error: "Wybierz miasto z listy podpowiedzi (analizujemy ok. 300 największych miast w Polsce)." }, 400);
      if (await resumeLive(current.id, known, industry.slug)) after(() => runLive(current.id, { skipSite: true }));
      return json(view(await liveById(current.id)));
    }

    const keys = await loadKeys();
    // Firma z katalogu: nazwę, miasto i branżę znamy, więc strony nie czytamy.
    const firm = await findFirmByDomain(domain);
    if (!canRun(keys, !firm)) return json({ status: "unavailable", message: "Analiza na żywo jest chwilowo niedostępna. Spróbuj ponownie później." });

    const outcome = await startLive(domain, visitorHash(clientIp(req)), firm ? { firmName: firm.brandName, brandId: firm.brandId, city: firm.city.name, industry: firm.industry } : {});
    if (outcome.kind === "limit_visitor") {
      return json({ status: "limit", message: `Z jednego adresu można zrobić ${PER_VISITOR_PER_DAY} darmowe analizy na dobę. Wróć jutro albo sprawdź wyniki, które już masz.` }, 429);
    }
    if (outcome.kind === "limit_site") {
      return json({ status: "limit", message: `Na dziś wyczerpał się dzienny limit darmowych analiz (${PER_SITE_PER_DAY}). Wróć jutro.` }, 429);
    }
    if (outcome.kind === "started") {
      const id = outcome.row.id;
      after(() => runLive(id, { skipSite: Boolean(firm) }));
    }
    return json(view(outcome.row));
  } catch {
    return json({ status: "unavailable", message: "Analiza jest chwilowo niedostępna. Spróbuj ponownie za kilka minut." }, 503);
  }
}

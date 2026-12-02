import { buildAudit, type AuditMeasurement } from "../audit";
import { industryBySlug, libraryPrompts, LIVE_PLATFORMS, platformCacheKey, type LibraryPrompt, type LivePlatform } from "./prompts";
import { ask, fetchHomepage, platformAvailable, ProviderError, type Keys } from "./providers";
import { catalogCities, commonWords, knownBrandsForCity, liveById, loadKeys, saveMeasurement, updateLive, type Detected } from "./repo";
import { detectCity, detectIndustry, detectName, domainLabel } from "./site";
import { addCardMentions, extractMentions, fold, geoStems, significantTokens, type KnownBrand, type Mention } from "./text";

/**
 * Przebieg analizy na żywo: strona główna -> nazwa, miasto, branża -> pytania biblioteki dla miasta do wszystkich
 * asystentów, dla których mamy klucz -> zapis odpowiedzi -> audyt (lib/audit.ts, te same wzory co dla katalogu).
 * Działa w tle po odpowiedzi serwera (after() w app/api/analiza/route.ts), stan widać w geo.live_audits.
 */

export const OWN_ID = "__own__";
/**
 * Termin całego przebiegu liczony od startu funkcji, z zapasem przed jej limitem (maxDuration 300 s) na zapis wyniku.
 * Pytania, które nie zdążą, liczymy jako nieudane; czasy pojedynczych zapytań przycinamy do pozostałego czasu.
 */
const RUN_BUDGET_MS = 270_000;
const CONCURRENCY: Record<LivePlatform["provider"], number> = { litescrape: 4, dataforseo: 4, anthropic: 3 };

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/ł/g, "l")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Czy przy tych kluczach analiza w ogóle ruszy (strona i pytania idą przez LiteScrape). */
export function canRun(keys: Keys, needsSite: boolean): boolean {
  if (needsSite && !keys.litescrape) return false;
  return LIVE_PLATFORMS.some((p) => platformAvailable(p, keys));
}

/** Błąd z komunikatem dla odwiedzającego; szczegół (np. kod dostawcy) widzi tylko admin. */
class PublicError extends Error {
  constructor(
    message: string,
    readonly detail: string | null = null,
  ) {
    super(message);
  }
}

const UNAVAILABLE = "Analiza na żywo jest chwilowo niedostępna. Spróbuj ponownie później.";

/** Krok 1: strona główna i rozpoznanie firmy. Zwraca false, gdy trzeba zapytać odwiedzającego o miasto lub branżę. */
async function detectFirm(id: string, domain: string, keys: Keys, deadline: number): Promise<boolean> {
  let page: { html: string; finalUrl: string };
  try {
    page = await fetchHomepage(keys.litescrape as string, domain, deadline);
  } catch (e) {
    const detail = e instanceof Error ? e.message : "błąd pobierania";
    if (e instanceof ProviderError && e.fatal) throw new PublicError(UNAVAILABLE, detail);
    throw new PublicError("Nie udało się otworzyć strony głównej pod tym adresem. Sprawdź adres i spróbuj ponownie.", detail);
  }
  const { html, finalUrl } = page;
  const cities = await catalogCities();
  const name = detectName(html, domain);
  const city = detectCity(html, cities);
  const industry = detectIndustry(html);
  const detected: Detected = {
    name: name.name,
    nameSource: name.source,
    city: city?.city ?? null,
    citySource: city?.source ?? null,
    industry: industry?.slug ?? null,
    industryScore: industry?.score ?? null,
    finalUrl,
  };
  const ready = Boolean(city && industry);
  await updateLive(id, {
    detected,
    firmName: name.name,
    city: city?.city ?? null,
    industry: industry?.slug ?? null,
    status: ready ? "running" : "needs_input",
    stage: ready ? "pytania" : "wybor",
  });
  return ready;
}

type Job = { prompt: LibraryPrompt; platform: LivePlatform };

/**
 * Warianty nazwy badanej firmy do szukania w odpowiedziach: nazwa ze strony, ta sama bez nazwy miasta
 * ("Kowalski Nieruchomości Kraków" -> "Kowalski Nieruchomości", bo AI zwykle pisze samą nazwę) i główna część domeny.
 * Każde trafienie dowolnego wariantu to ta sama firma.
 */
export function ownNames(firmName: string, domain: string, city: string): string[] {
  const out = [firmName];
  const stems = geoStems([city]);
  const words = firmName.split(/\s+/);
  const withoutCity = words.filter((w) => {
    const f = fold(w).replace(/[^a-z0-9]/g, "");
    return !f || ![...stems].some((st) => f.startsWith(st));
  });
  const short = withoutCity.join(" ").replace(/[\s,|\-–]+$/, "").trim();
  if (short && short !== firmName && significantTokens(short).length) out.push(short);
  const label = domainLabel(domain);
  if (label && label.length >= 5 && significantTokens(label).length) out.push(label);
  return [...new Set(out)];
}

/** Wzmianki badanej firmy dostają jej domenę i brandId null (w bazie brand_id to uuid z katalogu). */
function markOwn(mentions: Mention[], domain: string): Mention[] {
  return mentions.map((m) => (m.brandId === OWN_ID ? { ...m, brandId: null, domain } : m));
}

/** Krok 2 i 3: pytania i audyt. */
async function measureAndScore(id: string, deadline: number): Promise<void> {
  const row = await liveById(id);
  if (!row || !row.city || !row.industry) throw new Error("Brak miasta albo branży.");
  const industry = industryBySlug(row.industry);
  if (!industry) throw new Error("Nieznana branża.");
  const keys = await loadKeys();
  const city = row.city;
  const domain = row.domain;
  const firmName = row.firmName ?? domain;
  const prompts = libraryPrompts(industry, city);
  const platforms = LIVE_PLATFORMS.filter((p) => platformAvailable(p, keys));
  if (!platforms.length) throw new Error("Brak kluczy do asystentów AI.");
  const jobs: Job[] = prompts.flatMap((prompt) => platforms.map((platform) => ({ prompt, platform })));
  await updateLive(id, { stage: "pytania", callsTotal: jobs.length, callsDone: 0, callsFailed: 0 });

  const [catalog, common] = await Promise.all([knownBrandsForCity(city, industry.slug), commonWords()]);
  const names = new Map(catalog.map(([bid, name]) => [bid, name]));
  const ownInCatalog = Boolean(row.brandId && names.has(row.brandId));
  const known: KnownBrand[] = [...catalog];
  if (!ownInCatalog) for (const name of ownNames(firmName, domain, city)) known.push([OWN_ID, name, [domain]]);

  const disabled = new Map<string, string>();
  const collected: AuditMeasurement[] = [];
  let done = 0;
  let failed = 0;
  let cost = 0;

  const runOne = async (job: Job) => {
    const { prompt, platform } = job;
    const key = platformCacheKey(prompt.text, platform);
    if (disabled.has(platform.provider) || Date.now() > deadline - 15_000) {
      failed++;
      return;
    }
    try {
      const parsed = await ask(platform, prompt.text, city, keys, deadline);
      cost += parsed.costUsd ?? 0;
      if (!parsed.answerText && platform.provider !== "litescrape") throw new ProviderError(`${platform.name}: pusta odpowiedź`);
      let mentions = extractMentions(parsed.answerText, parsed.highlighted, known, parsed.citations, [city], common);
      if (parsed.cards.length) mentions = addCardMentions(mentions, parsed.cards, known, [city], common);
      mentions = markOwn(mentions, domain);
      const saved = await saveMeasurement(prompt, platform, key, parsed, mentions, "done", null);
      collected.push({
        id: saved.id,
        platform: platform.name,
        measuredAt: saved.measuredAt,
        promptText: prompt.text,
        mentions: mentions.map((m) => ({
          name: m.name,
          domain: m.domain,
          brandId: m.brandId,
          brandName: m.brandId ? (names.get(m.brandId) ?? null) : null,
          position: m.position,
          recommended: m.recommended,
        })),
        citations: parsed.citations.map((c) => ({ domain: c.domain, isOwnPortal: false })),
      });
      done++;
    } catch (e) {
      const message = e instanceof Error ? e.message : "nieznany błąd";
      if (e instanceof ProviderError && e.fatal) disabled.set(platform.provider, message);
      failed++;
      try {
        await saveMeasurement(prompt, platform, key, null, [], "failed", message);
      } catch {
        // zapis nieudanego pomiaru nie może zatrzymać analizy
      }
    }
    await updateLive(id, { callsDone: done + failed, callsFailed: failed, costUsd: Math.round(cost * 1e6) / 1e6 }).catch(() => undefined);
  };

  // Osobna kolejka na każdego dostawcę, żeby nie przekroczyć ich limitów równoległych zapytań.
  const byProvider = new Map<string, Job[]>();
  for (const j of jobs) (byProvider.get(j.platform.provider) ?? byProvider.set(j.platform.provider, []).get(j.platform.provider)!).push(j);
  await Promise.all(
    [...byProvider.entries()].map(async ([provider, list]) => {
      const queue = [...list];
      const workers = Array.from({ length: Math.min(CONCURRENCY[provider as LivePlatform["provider"]] ?? 2, queue.length) }, async () => {
        for (let job = queue.shift(); job; job = queue.shift()) await runOne(job);
      });
      await Promise.all(workers);
    }),
  );

  await updateLive(id, { stage: "liczenie" });
  if (!collected.length) {
    const reason = [...disabled.values()][0] ?? null;
    throw new PublicError("Asystenci AI nie odpowiedzieli. Spróbuj ponownie za kilka minut.", reason);
  }
  const result = buildAudit({
    domain,
    firm: { brandId: ownInCatalog ? (row.brandId as string) : "", name: firmName },
    city: { name: city, slug: slugify(city) },
    profileUrl: null,
    measurements: collected,
    topic: industry.topic,
  });
  await updateLive(id, {
    status: "done",
    stage: "gotowe",
    result,
    callsDone: done + failed,
    callsFailed: failed,
    costUsd: Math.round(cost * 1e6) / 1e6,
    error: null,
    finished: true,
  });
}

/** Cały przebieg z obsługą błędów. Nigdy nie rzuca: błąd trafia do geo.live_audits. */
export async function runLive(id: string, opts: { skipSite: boolean }): Promise<void> {
  const deadline = Date.now() + RUN_BUDGET_MS;
  try {
    const row = await liveById(id);
    if (!row) return;
    if (!opts.skipSite) {
      const keys = await loadKeys();
      if (!keys.litescrape) throw new PublicError(UNAVAILABLE, "brak klucza LiteScrape w /admin/ustawienia");
      const ready = await detectFirm(id, row.domain, keys, deadline);
      if (!ready) return;
    }
    await measureAndScore(id, deadline);
  } catch (e) {
    const message = e instanceof PublicError ? e.message : UNAVAILABLE;
    const detail = e instanceof PublicError ? e.detail : e instanceof Error ? e.message : String(e);
    try {
      const row = await liveById(id);
      await updateLive(id, { status: "failed", stage: null, error: message, detected: { ...(row?.detected ?? {}), problem: detail ?? undefined }, finished: true });
    } catch {
      // baza niedostępna: przebieg zostanie uznany za przerwany po kilku minutach
    }
  }
}

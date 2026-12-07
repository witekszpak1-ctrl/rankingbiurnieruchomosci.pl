import { scrapersReady } from "../config";
import { rateDesign } from "./wyglad-ai";
import { fetchViaScraper, googleIndex, googleMaps } from "../scrapers";
import { loadSettings } from "../settings";
import { patchAnalysis } from "../store";
import { safeFetch, UA, type Fetched } from "./fetch";
import { buildFindings } from "./findings";
import { pagespeed } from "./pagespeed";
import { internalLinks, links, parsePage, pickSubpages, stylesheetUrls, htmlText, type Link } from "./parse";
import type { AiReadiness, GooglePresence, LinkCheck, PageFacts, Report, SpeedResult, SubPage } from "./types";

/**
 * Darmowa analiza strony, uruchamiana w tle po wysłaniu adresu z landingu. Kroki: kod strony głównej i kilku podstron,
 * robots.txt, mapa strony i llms.txt, pomiar Google PageSpeed (telefon i komputer, równolegle z resztą), wnioski.
 * Postęp zapisujemy przy analizie, a strona raportu odświeża się sama, dopóki wynik nie jest gotowy.
 */

const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "CCBot", "Applebot-Extended"];

async function step(id: string, text: string) {
  await patchAnalysis(id, (a) => {
    a.step = text;
  });
}

/** Które roboty AI mają w robots.txt zakaz wejścia na całą stronę ("Disallow: /"). */
export function blockedAiBots(robots: string): string[] {
  const groups: { agents: string[]; rules: string[] }[] = [];
  let cur: { agents: string[]; rules: string[] } | null = null;
  for (const raw of robots.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const val = m[2].trim();
    if (key === "user-agent") {
      if (!cur || cur.rules.length) groups.push((cur = { agents: [], rules: [] }));
      cur.agents.push(val.toLowerCase());
    } else if (cur && (key === "disallow" || key === "allow")) cur.rules.push(`${key}:${val}`);
  }
  const blocksAll = (g: { rules: string[] }) => g.rules.includes("disallow:/") && !g.rules.some((r) => r === "allow:/");
  const star = groups.find((g) => g.agents.includes("*"));
  return AI_BOTS.filter((bot) => {
    const own = groups.find((g) => g.agents.includes(bot.toLowerCase()));
    return own ? blocksAll(own) : star ? blocksAll(star) : false;
  });
}

async function aiReadiness(origin: string): Promise<AiReadiness> {
  const get = (path: string) => safeFetch(`${origin}${path}`, { maxBytes: 300_000, timeoutMs: 10_000, accept: "text/plain,application/xml,*/*" }).catch(() => null);
  const [robots, llms, sitemap] = await Promise.all([get("/robots.txt"), get("/llms.txt"), get("/sitemap.xml")]);
  const robotsOk = Boolean(robots && robots.status === 200 && !/^\s*</.test(robots.body));
  const body = robotsOk ? robots!.body : "";
  return {
    robotsTxt: robotsOk,
    blockedBots: robotsOk ? blockedAiBots(body) : [],
    sitemap: /^\s*sitemap\s*:/im.test(body) || Boolean(sitemap && sitemap.status === 200 && /<(urlset|sitemapindex)/i.test(sitemap.body)),
    llmsTxt: Boolean(llms && llms.status === 200 && llms.body.trim().length > 20 && !/^\s*</.test(llms.body)),
  };
}

const wordCount = (html: string) => htmlText(html, 4000).split(/\s+/).filter(Boolean).length;

/**
 * Kod strony głównej. Gdy strona blokuje nasze pobieranie (403, 429, błąd serwera, brak odpowiedzi) albo pokazuje
 * tekst dopiero po uruchomieniu skryptów, próbujemy raz przez LiteScrape (jeśli jest klucz i dzienny limit).
 */
async function fetchHome(url: string): Promise<Fetched & { via?: "skraper" }> {
  const t0 = Date.now();
  let res: Fetched | null = null;
  let err: Error | null = null;
  try {
    res = await safeFetch(url, { timeoutMs: 20_000 });
  } catch (e) {
    err = e as Error;
  }
  // Nasze własne odmowy (sieć prywatna, adres IP, zły port) zwracamy od razu: tego nie pobieramy w żaden sposób.
  const blocked = res ? res.status === 403 || res.status === 429 || res.status >= 500 : Boolean(err && (err.name === "TimeoutError" || err instanceof TypeError));
  const thin = Boolean(res && res.status < 400 && /html/i.test(res.contentType) && wordCount(res.body) < 40);
  if (blocked || thin) {
    const s = await fetchViaScraper(res?.url ?? url, UA);
    if (s && (!thin || wordCount(s.html) > wordCount(res!.body))) {
      return { url: s.finalUrl, status: 200, contentType: "text/html", body: s.html, bytes: Buffer.byteLength(s.html), ms: res?.ms ?? Date.now() - t0, via: "skraper" };
    }
  }
  if (res) return res;
  throw err ?? new Error("Nie udało się pobrać strony.");
}

/** Kody odpowiedzi, które na pewno znaczą "link nie działa". 401, 403 i 429 to zwykle ochrona przed robotami, nie błąd. */
const BROKEN = (status: number) => status === 404 || status === 410 || status >= 500;

/**
 * Czy linki do podstron ze strony głównej działają. Sprawdzamy najwyżej 20 (po 5 naraz) i czytamy z każdej tylko początek,
 * bo liczy się kod odpowiedzi. Brak odpowiedzi w 8 sekund nie jest uznawany za błąd.
 */
async function checkLinks(list: Link[]): Promise<LinkCheck> {
  const todo = list.filter((l) => !/\/wp-admin\/|\/wp-login|\/logout|\/wyloguj|\/cart|\/koszyk|\?add-to-cart=/i.test(l.href)).slice(0, 20);
  const broken: LinkCheck["broken"] = [];
  let checked = 0;
  for (let i = 0; i < todo.length; i += 5) {
    await Promise.all(
      todo.slice(i, i + 5).map(async (l) => {
        const r = await safeFetch(l.href, { maxBytes: 4_096, timeoutMs: 8_000, accept: "text/html,*/*" }).catch(() => null);
        if (!r) return;
        checked++;
        if (BROKEN(r.status)) broken.push({ url: l.href, status: r.status, text: l.text.slice(0, 80) });
      }),
    );
  }
  return { checked, broken };
}

/** Czy adres http:// przenosi na bezpieczne https://. Null, gdy nie udało się sprawdzić. */
async function httpsRedirect(finalUrl: string): Promise<boolean | null> {
  const u = new URL(finalUrl);
  if (u.protocol !== "https:") return null;
  const r = await safeFetch(`http://${u.host}/`, { maxBytes: 4_096, timeoutMs: 10_000 }).catch(() => null);
  if (!r) return null;
  return r.url.startsWith("https://");
}

async function readPage(url: string): Promise<{ facts: PageFacts; subpages: SubPage[]; links: LinkCheck; httpsRedirect: boolean | null }> {
  const res = await fetchHome(url);
  if (res.status >= 400) throw new Error(`Strona odpowiada błędem ${res.status}.`);
  if (!/html/i.test(res.contentType) && !/<html/i.test(res.body.slice(0, 2000))) throw new Error("Pod tym adresem nie ma strony internetowej (HTML).");
  const css = await Promise.all(
    stylesheetUrls(res.body, res.url).map((u) =>
      safeFetch(u, { maxBytes: 600_000, timeoutMs: 8_000, accept: "text/css,*/*" })
        .then((r) => r.body)
        .catch(() => ""),
    ),
  );
  const parsed = parsePage(res.body, res.url, css);
  const facts: PageFacts = { url, status: res.status, ms: res.ms, bytes: res.bytes, ...parsed, ...(res.via ? { via: res.via } : {}) };
  const all = links(res.body, res.url);
  const subUrls = pickSubpages(all, res.url);
  const linksP = checkLinks(internalLinks(all, res.url));
  const redirectP = httpsRedirect(res.url);
  const subpages = (
    await Promise.all(
      subUrls.map(async (u): Promise<SubPage | null> => {
        const r = await safeFetch(u, { maxBytes: 1_500_000, timeoutMs: 12_000 }).catch(() => null);
        if (!r || r.status >= 400 || !/html/i.test(r.contentType)) return null;
        const title = (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(r.body)?.[1] ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
        // Telefony i maile z podstron (np. z zakładki Kontakt) dopisujemy do faktów strony głównej.
        const sub = parsePage(r.body, r.url);
        for (const ph of sub.phones) if (!facts.phones.includes(ph) && facts.phones.length < 4) facts.phones.push(ph);
        for (const em of sub.emails) if (!facts.emails.includes(em) && facts.emails.length < 4) facts.emails.push(em);
        for (const wa of sub.whatsapp) if (!facts.whatsapp.includes(wa)) facts.whatsapp.push(wa);
        return { url: r.url, title, text: htmlText(r.body, 3000), description: sub.description.slice(0, 300), h1: sub.h1.slice(0, 3) };
      }),
    )
  ).filter((x): x is SubPage => Boolean(x));
  return { facts, subpages, links: await linksP, httpsRedirect: await redirectP };
}

/** Nazwa firmy do szukania w Mapach, gdy na stronie nie ma telefonu: część tytułu z nazwą domeny albo pierwsza część. */
function nameFromTitle(title: string, domain: string): string {
  const parts = title
    .split(/\s[|\-–—•:]\s|\s\|\s?|\|/)
    .map((x) => x.trim())
    .filter((x) => x.length >= 3);
  const brand = domain.split(".")[0].replace(/[^a-z0-9]/g, "");
  const flat = (x: string) =>
    x
      .toLowerCase()
      .normalize("NFD")
      .replace(/[^a-z0-9]/g, "");
  return (parts.find((x) => brand.length >= 4 && flat(x).includes(brand)) ?? parts[0] ?? "").slice(0, 80);
}

/** Czy Google pokazuje stronę i czy firma ma wizytówkę w Mapach (skrapery, 1-2 płatne zapytania). */
async function googlePresence(domain: string, page: PageFacts | null): Promise<GooglePresence | undefined> {
  await loadSettings();
  if (!scrapersReady()) return undefined;
  const phone = page?.phones[0] ?? null;
  const name = page ? nameFromTitle(page.title, domain) : "";
  const [index, maps] = await Promise.all([googleIndex(domain), page && (phone || name) ? googleMaps(domain, phone, name) : Promise.resolve(null)]);
  if (!index && !maps) return undefined;
  return {
    index: index ? { indexed: index.indexed, pages: index.pages } : null,
    maps: maps ? (maps.place ? { found: true, ...maps.place } : { found: false, name: "", rating: null, reviews: null, address: "", url: "" }) : null,
  };
}

/**
 * Sam raport, bez zapisu: strona i podstrony, roboty AI, PageSpeed (telefon i komputer), opcjonalnie Google (płatne skrapery).
 * Używa go analiza z landingu i hurtowa analiza bazy (tam bez Google, żeby nie wydawać na skrapery).
 */
export async function buildReport(url: string, domain: string, opts: { google?: boolean; design?: boolean; onStep?: (text: string) => Promise<void> } = {}): Promise<Report> {
  // PageSpeed trwa najdłużej (do ok. minuty), więc startuje od razu i równolegle z czytaniem strony.
  const speedP = Promise.allSettled([pagespeed(url, "mobile"), pagespeed(url, "desktop")]);
  let page: PageFacts | null = null;
  let pageError: string | null = null;
  let subpages: SubPage[] = [];
  let linkCheck: LinkCheck | undefined;
  let redirect: boolean | null = null;
  try {
    const r = await readPage(url);
    page = r.facts;
    subpages = r.subpages;
    linkCheck = r.links;
    redirect = r.httpsRedirect;
  } catch (err) {
    pageError = (err as Error).name === "TimeoutError" ? "Strona nie odpowiedziała w ciągu 20 sekund." : (err as Error).message;
  }
  await opts.onStep?.("Sprawdzamy widoczność w Google i AI");
  const origin = page ? new URL(page.finalUrl).origin : new URL(url).origin;
  const [ai, google] = await Promise.all([aiReadiness(origin), opts.google === false ? Promise.resolve(undefined) : googlePresence(domain, page).catch(() => undefined)]);
  await opts.onStep?.("Mierzymy szybkość w Google PageSpeed");
  const [mob, desk] = await speedP;
  const val = (x: PromiseSettledResult<SpeedResult>) => (x.status === "fulfilled" ? x.value : null);
  const speedErr = [mob, desk].find((x): x is PromiseRejectedResult => x.status === "rejected");
  const design = opts.design === false || !page ? null : await rateDesign(domain, [val(desk)?.screenshot, val(mob)?.screenshot]);
  const partial: Omit<Report, "findings"> = {
    domain,
    checkedAt: Date.now(),
    page,
    pageError,
    subpages,
    speed: { mobile: val(mob), desktop: val(desk), error: speedErr ? String((speedErr.reason as Error)?.message ?? speedErr.reason) : null },
    ai,
    ...(google ? { google } : {}),
    ...(linkCheck ? { links: linkCheck } : {}),
    ...(page ? { httpsRedirect: redirect } : {}),
    ...(design ? { design } : {}),
  };
  return { ...partial, findings: buildFindings(partial) };
}

export async function runAnalysis(id: string, url: string, domain: string): Promise<void> {
  await patchAnalysis(id, (a) => {
    a.status = "trwa";
    a.step = "Pobieramy stronę";
  });
  try {
    const report = await buildReport(url, domain, { onStep: (t) => step(id, t) });
    const ok = !!(report.page || report.speed.mobile);
    await patchAnalysis(id, (a) => {
      a.report = report;
      a.status = ok ? "gotowa" : "blad";
      a.error = ok ? null : (report.pageError ?? "Nie udało się sprawdzić tej strony.");
      a.step = "Gotowe";
    });
  } catch (err) {
    console.error(`[analiza] ${domain}: ${(err as Error).message}`);
    await patchAnalysis(id, (a) => {
      a.status = "blad";
      a.error = "Coś poszło nie tak przy analizie. Spróbuj ponownie za chwilę.";
      a.step = "Błąd";
    });
  }
}

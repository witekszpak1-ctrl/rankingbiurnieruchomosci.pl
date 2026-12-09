import { after } from "next/server";
import { runAnalysis } from "./analiza/run";
import { isOperator } from "./auth";
import { dailyGenerationLimit, siteUrl } from "./config";
import { crawlSite, type SiteInventory } from "./analiza/crawl";
import { assembleSite, generateContent, type ShotInput } from "./generator";
import { checkCompleteness } from "./kompletnosc";
import { localizePhotos } from "./zdjecia";
import { withSharpHero } from "./hero-foto";
import { aiPhoto, aiPhotosReady, offerSubject } from "./obrazy-ai";
import type { Site } from "./types";
import { mails, notifyOperators, sendMail } from "./mail";
import { hit } from "./ratelimit";
import { countStoredSites, getAnalysis, getStoredSite, getUploads, listAnalyses, patchAnalysis, saveStoredSite, type Consents, type StoredSite } from "./store";
import { importFromUrls, listListings, MAX_LISTINGS } from "./oferty";
import { autoSendAfterGeneration } from "./wysylka";

/**
 * Zadania w tle: analiza strony i robienie nowej strony. Startują po odpowiedzi na formularz (next/server `after`),
 * a stan zapisujemy przy analizie, więc strona z postępem odświeża się sama. Zadanie przerwane restartem serwera
 * strona raportu rozpoznaje po braku zmian i pozwala zacząć od nowa.
 */

export const STALE_ANALYSIS_MS = 5 * 60_000;
export const STALE_GENERATION_MS = 12 * 60_000;

export function startAnalysis(id: string, url: string, domain: string): void {
  after(() => runAnalysis(id, url, domain));
}

async function failGen(id: string, error: string) {
  await patchAnalysis(id, (a) => {
    a.gen.status = "blad";
    a.gen.error = error;
    a.gen.step = "Błąd";
    a.gen.finishedAt = Date.now();
  });
}

/** Po wpisaniu poprawnego kodu: potwierdza e-mail i (jeśli limity pozwalają) zaczyna robić stronę. */
export async function confirmAndGenerate(id: string, email: string, origin: string, ip: string): Promise<void> {
  const a = await getAnalysis(id);
  if (!a || !a.report || !a.contact || a.contact.email !== email) return;
  const running = a.gen.status === "czeka" || a.gen.status === "trwa";
  const stale = running && Date.now() - a.updatedAt > STALE_GENERATION_MS;
  if (a.gen.status === "gotowa" || (running && !stale)) return;

  await patchAnalysis(id, (x) => {
    if (x.contact) x.contact.confirmedAt = Date.now();
  });

  const operator = isOperator(email);
  if (!operator) {
    const since = Date.now() - 24 * 3600_000;
    if ((await countStoredSites(since)) >= dailyGenerationLimit()) {
      await failGen(id, "Na dziś zrobiliśmy już wszystkie zaplanowane strony. Twoje zgłoszenie mamy, odezwiemy się jutro na podany e-mail.");
      await notifyOperators(
        `Limit dzienny: ${a.domain}`,
        `Osiągnięty dzienny limit stron (${dailyGenerationLimit()}). Czeka zgłoszenie: ${a.domain}, ${email}.\n\n${origin}/admin/analizy`,
      ).catch(() => {});
      return;
    }
    const sameDomain = (await listAnalyses(1000)).filter((x) => x.domain === a.domain && x.gen.status === "gotowa").length;
    if (sameDomain >= 2) {
      await failGen(id, "Dla tej strony przygotowaliśmy już podgląd. Napisz do nas z adresu, na który go wysłaliśmy, a dokończymy sprawę.");
      return;
    }
    if (!hit(`gen:${ip}`, 3, 24 * 3600_000)) {
      await failGen(id, "Z tego połączenia zamówiono dziś już kilka stron. Spróbuj jutro albo napisz do nas.");
      return;
    }
  }

  await patchAnalysis(id, (x) => {
    x.gen = { status: "czeka", step: "Zaczynamy", error: null, slug: null, ai: false, startedAt: Date.now(), finishedAt: null, usage: null };
  });
  after(() => runGeneration(id, origin));
}

export async function runGeneration(id: string, origin: string): Promise<void> {
  try {
    const a = await patchAnalysis(id, (x) => {
      x.gen.status = "trwa";
      x.gen.step = "Przeglądamy wszystkie podstrony obecnej strony";
    });
    if (!a?.report || !a.contact) return failGen(id, "Brak wyników analizy.");
    const shots = (await getUploads(a.contact.shots)).map((u) => ({ type: u.type as ShotInput["type"], data: u.data }));
    // Pełny przegląd starej strony: wszystkie podstrony, oferty, formularze i zdjęcia. Błąd nie zatrzymuje robienia strony.
    let inv: SiteInventory | null = null;
    try {
      inv = await crawlSite(a.report.page?.finalUrl ?? a.url, async (done, total) => {
        await patchAnalysis(id, (x) => {
          x.gen.step = `Przeglądamy podstrony obecnej strony (${done} z ${total})`;
        });
      });
      await patchAnalysis(id, (x) => {
        x.inventory = inv;
        x.gen.step = "Piszemy treść strony";
      });
    } catch (err) {
      console.error(`[generowanie] przegląd ${a.domain}: ${(err as Error).message}`);
    }
    const result = await generateContent(a.report, a.contact.wishes, shots, inv);
    await patchAnalysis(id, (x) => {
      x.gen.step = "Składamy stronę i panel";
    });
    const site = await assembleSite(result.content, a.report, inv);
    // Ponowne zrobienie: nowa treść pod starym adresem (oferty i link zostają).
    if (a.gen.redoSlug) site.slug = a.gen.redoSlug;
    if (inv) {
      await patchAnalysis(id, (x) => {
        x.gen.step = "Kopiujemy zdjęcia ofert i firmy";
      });
      await localizePhotos(site).catch((e) => console.error(`[generowanie] zdjęcia ${a.domain}: ${(e as Error).message}`));
    }
    const completeness = inv ? checkCompleteness(inv, site) : null;
    await saveStoredSite({
      site,
      ownerEmail: a.contact.email,
      analysisId: id,
      source: result.ai ? "ai" : "szablon",
      notes: [typeof result.content.notes === "string" ? result.content.notes : "", result.error ?? ""].filter(Boolean).join(" "),
      paidAt: null,
      createdAt: Date.now(),
      completeness,
    });
    // Katalog ofert ze starej strony: każda oferta dostaje własną podstronę (/oferty/...), ze zdjęciami i opisem.
    if (inv?.offers.length) {
      await patchAnalysis(id, (x) => {
        x.gen.step = `Przenosimy oferty na podstrony (${inv.offers.length})`;
      });
      await importSiteOffers(site.slug, inv).catch((e) => console.error(`[generowanie] oferty ${a.domain}: ${(e as Error).message}`));
    }
    await setSharpHero(site.slug).catch((e) => console.error(`[generowanie] zdjęcie nagłówka ${a.domain}: ${(e as Error).message}`));
    await patchAnalysis(id, (x) => {
      x.gen = { ...x.gen, status: "gotowa", step: "Gotowe", slug: site.slug, ai: result.ai, usage: result.usage, finishedAt: Date.now(), error: null };
    });
    const url = siteUrl(origin, site.slug);
    // Strona z bazy firm (ranking): firma jeszcze o niej nie wie. Mail z linkiem wysyła automat (gdy Witek go włączył)
    // albo operator przyciskiem "Akceptuję, wyślij" w /admin/produkcja (lib/wysylka.ts).
    if (a.contact.source !== "ranking") {
      await sendMail(mails.siteReady(a.contact.email, site.company.name, url, `${url}/panel`, site.previewDays)).catch(() => {});
    } else {
      await autoSendAfterGeneration(id, origin).catch((e) => console.error(`[wysylka] ${a.domain}: ${(e as Error).message}`));
    }
    await notifyOperators(
      `Nowa strona: ${site.company.name}`,
      `Zrobiliśmy stronę dla ${a.domain} (${result.ai ? "AI" : "szablon"}).\nWłaściciel: ${a.contact.name || "-"}, ${a.contact.email}${a.contact.phone ? `, tel. ${a.contact.phone}` : ""}\nZgody: ${consentText(a.contact.consents)}\nŻyczenia: ${a.contact.wishes || "-"}\nZrzuty lubianych stron: ${shots.length || "brak"}\n\nStrona: ${url}\nPanel operatora: ${origin}/admin/klienci`,
    ).catch(() => {});
  } catch (err) {
    console.error(`[generowanie] ${id}: ${(err as Error).message}`);
    await failGen(id, "Coś poszło nie tak przy robieniu strony. Spróbuj ponownie albo napisz do nas.");
  }
}

/** Zgody z formularza w jednej linii (do maila dla operatora). */
export function consentText(c: Consents | undefined): string {
  if (!c) return "tylko e-mail (formularz sprzed zmiany zgód)";
  const list = ["e-mail", c.phone && "telefon", c.whatsapp && "WhatsApp", c.portfolio && "pokazanie w realizacjach"].filter(Boolean);
  return list.join(", ");
}

/** Analizy wielu stron z bazy firm, jedna po drugiej (nie obciążamy serwera i limitów pobierania naraz). */
export function startAnalysesInRow(jobs: { id: string; url: string; domain: string }[]): void {
  after(async () => {
    for (const j of jobs) await runAnalysis(j.id, j.url, j.domain).catch((e) => console.error(`[baza] analiza ${j.domain}: ${(e as Error).message}`));
  });
}

/**
 * Nowa strona dla firmy z bazy (operator klika "Zrób stronę"): kontakt = firma z rankingu, bez maila do firmy.
 * Zwraca powód odmowy albo null, gdy robienie strony ruszyło.
 */
export async function generateForProspect(id: string, company: string, email: string, origin: string): Promise<string | null> {
  const why = await prepareProspect(id, company, email);
  if (!why) after(() => runGeneration(id, origin));
  return why;
}

/**
 * Sprawdza, czy można robić stronę dla firmy z bazy, i ustawia kontakt (bez maila do firmy). Bez uruchamiania:
 * wewnątrz after() nie wolno wołać kolejnego after(), więc tam uruchamiamy runGeneration bezpośrednio.
 */
export async function prepareProspect(id: string, company: string, email: string): Promise<string | null> {
  const a = await getAnalysis(id);
  if (!a?.report || a.status !== "gotowa") return "Analiza nie jest jeszcze gotowa.";
  const running = a.gen.status === "czeka" || a.gen.status === "trwa";
  if (a.gen.status === "gotowa" || (running && Date.now() - a.updatedAt < STALE_GENERATION_MS)) return "Strona już jest albo właśnie powstaje.";
  if ((await countStoredSites(Date.now() - 24 * 3600_000)) >= dailyGenerationLimit()) return `Dzienny limit stron (${dailyGenerationLimit()}) wyczerpany.`;
  await patchAnalysis(id, (x) => {
    x.contact = { name: company, email, wishes: "", shots: [], confirmedAt: Date.now(), source: "ranking" };
    x.gen = { status: "czeka", step: "Zaczynamy", error: null, slug: null, ai: false, startedAt: Date.now(), finishedAt: null, usage: null };
  });
  return null;
}

/** Firmy z bazy zlecone do zrobienia strony, których analiza jest gotowa, a strona nie ruszyła: robimy je po kolei. */
export async function resumeStuckProspects(origin: string): Promise<{ started: string[]; refused: string[] }> {
  const { loadBaza } = await import("./baza");
  const todo: { id: string; name: string; email: string }[] = [];
  for (const p of (await loadBaza()).items) {
    if (p.status !== "strona" || !p.analysisId || !p.email) continue;
    const a = await getAnalysis(p.analysisId);
    if (a?.status === "gotowa" && a.gen.status === "brak") todo.push({ id: a.id, name: p.name, email: p.email });
  }
  const started: string[] = [];
  const refused: string[] = [];
  for (const t of todo) {
    const why = await prepareProspect(t.id, t.name, t.email);
    if (why) refused.push(`${t.name}: ${why}`);
    else started.push(t.id);
  }
  if (started.length) after(async () => {
    for (const id of started) await runGeneration(id, origin).catch((e) => console.error(`[baza] strona ${id}: ${(e as Error).message}`));
  });
  return { started, refused };
}

/** Oferty ze starej strony jako oferty w panelu (każda z podstroną). Pobieramy je naszym pobieraniem, po 20 naraz. */
export async function importSiteOffers(slug: string, inv: SiteInventory): Promise<number> {
  const urls = [...new Set(inv.offers.map((o) => o.url).filter((u) => /^https?:\/\//.test(u)))].slice(0, MAX_LISTINGS);
  let ok = 0;
  for (let i = 0; i < urls.length; i += 20) ok += (await importFromUrls(slug, urls.slice(i, i + 20), "skan")).ok.length;
  const stored = await getStoredSite(slug);
  if (stored) await saveStoredSite({ ...stored, offersScannedAt: Date.now() });
  return ok;
}

/**
 * Nagłówek zawsze z ostrym zdjęciem nieruchomości: zdjęcia ofert (najpierw z największą galerią), potem galeria strony,
 * a gdy żadne nie ma dość pikseli, zdjęcie zapasowe. Wybór po prawdziwej szerokości pliku (lib/hero-foto.ts).
 */
export async function setSharpHero(slug: string): Promise<void> {
  const stored = await getStoredSite(slug);
  if (!stored) return;
  const listings = [...(await listListings(slug))].sort((a, b) => b.photos.length - a.photos.length);
  const fromOffers = listings.flatMap((l) => l.photos.slice(0, 2));
  let site = await withSharpHero(stored.site, fromOffers);
  site = await withAiPhotos(site);
  await saveStoredSite({ ...stored, site });
}

/**
 * Żadnych zaślepek (Witek 8.12: "brak zdjęć"): nagłówek bez ostrego zdjęcia, oferty bez zdjęcia i poradnik bez zdjęć biura
 * dostają zdjęcia z GPT Image (oferty z podpisem "zdjęcie poglądowe"). Bez klucza OpenAI nic się nie zmienia.
 */
async function withAiPhotos(site: Site): Promise<Site> {
  if (!aiPhotosReady()) return site;
  const city = site.company.city || "";
  const blocks = [...site.blocks];
  const hi = blocks.findIndex((b) => b.type === "hero");
  const hero = blocks[hi];
  let theme = site.theme;
  if (hero?.type === "hero" && !hero.photo) {
    const photo = await aiPhoto(site.slug, `Elegant, bright living room of a premium apartment with large windows overlooking a calm residential area${city ? ` of ${city}, Poland` : " in Poland"}, warm evening light, wide composition with empty space on the left for text`, { quality: "high" });
    if (photo) {
      blocks[hi] = { ...hero, variant: "foto", photo };
      if (theme.design) theme = { ...theme, design: { ...theme.design, hero: "foto" } };
    }
  }
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type !== "oferty" || b.sample) continue;
    const items = [];
    for (const o of b.items) {
      if (o.photo) items.push(o);
      else {
        const photo = await aiPhoto(site.slug, offerSubject(o.title, o.place));
        items.push(photo ? { ...o, photo, aiPhoto: true } : o);
      }
    }
    blocks[i] = { ...b, items };
  }
  let extraPhotos = site.extraPhotos;
  // Zdjęcia ze starych stron bywają małe (rozmyte na okładkach poradnika): poradnik zawsze dostaje ostre zdjęcia GPT.
  if (!extraPhotos?.length) {
    extraPhotos = [];
    for (const subject of [
      "Real estate agent handing house keys to a happy couple in front of a modern Polish house, hands and keys in focus, faces not visible",
      "Cozy modern kitchen with dining table in a renovated Polish apartment, morning light",
      `Aerial view of a calm residential neighborhood with single-family houses and green trees${city ? ` near ${city}` : ""}, Poland, sunny day`,
      "Bright bedroom in a modern apartment with neutral colors and a large window",
    ]) {
      const p = await aiPhoto(site.slug, subject);
      if (p) extraPhotos.push(p);
    }
  }
  return { ...site, blocks, theme, ...(extraPhotos?.length ? { extraPhotos } : {}) };
}

const offerCatchUp = new Set<string>();

/**
 * Strony zrobione, zanim generator przenosił oferty na podstrony: przy pierwszym wejściu przenosimy je raz, w tle.
 */
export async function catchUpOffers(slug: string): Promise<void> {
  if (offerCatchUp.has(slug)) return;
  const stored = await getStoredSite(slug);
  if (!stored || stored.offersScannedAt || !stored.analysisId) return;
  const a = await getAnalysis(stored.analysisId);
  const inv = a?.inventory;
  offerCatchUp.add(slug);
  if (!inv?.offers.length) {
    await saveStoredSite({ ...stored, offersScannedAt: Date.now() });
    return;
  }
  after(() => importSiteOffers(slug, inv).catch((e) => console.error(`[oferty] ${slug}: ${(e as Error).message}`)));
}

/**
 * Ponowne zrobienie stron (np. gdy AI było niedostępne i wyszedł szablon): ta sama analiza, nowa treść i wygląd.
 * Stara strona zostaje pod swoim adresem, nowa dostaje nowy adres. Tylko dla stron zleconych z bazy firm.
 */
export async function redoGeneration(ids: string[], origin: string): Promise<string[]> {
  const ok: string[] = [];
  for (const id of ids.slice(0, 10)) {
    const a = await getAnalysis(id);
    if (!a?.report || a.status !== "gotowa" || a.contact?.source !== "ranking") continue;
    // Robienie przerwane wdrożeniem (serwer wstał od nowa) zostaje "w trakcie" na zawsze: takie po STALE_GENERATION_MS ponawiamy.
    if ((a.gen.status === "czeka" || a.gen.status === "trwa") && Date.now() - a.updatedAt < STALE_GENERATION_MS) continue;
    const keep = a.gen.slug;
    await patchAnalysis(id, (x) => {
      x.gen = { status: "czeka", step: "Zaczynamy (ponownie)", error: null, slug: null, ai: false, startedAt: Date.now(), finishedAt: null, usage: null, redoSlug: keep };
    });
    ok.push(id);
  }
  if (ok.length) after(async () => {
    for (const id of ok) await runGeneration(id, origin).catch((e) => console.error(`[ponow] ${id}: ${(e as Error).message}`));
  });
  return ok;
}

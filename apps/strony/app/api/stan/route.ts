import { key, mailReady, originFrom, siteUrl, smtpConfig } from "@/lib/config";
import { loadSettings } from "@/lib/settings";
import { inboxState, listInMails } from "@/lib/poczta-odbior";
import { listMails } from "@/lib/store";
import { cannotSend, outreachConfig, sendSiteToFirm, unsubscribeUrl } from "@/lib/wysylka";
import { listAnalyses, getStoredSite } from "@/lib/store";
import { demoFor } from "@/lib/stara-strona";
import { mails, sendMail } from "@/lib/mail";
import { operators } from "@/lib/config";
import { adminLogin } from "@/lib/admin-haslo";
import { redoGeneration, resumeStuckProspects } from "@/lib/jobs";
import { fromOurWorkflow } from "@/lib/github-oidc";
import { listListings } from "@/lib/oferty";
import { productionList } from "@/lib/produkcja";
import { listStoredSites } from "@/lib/store";
import { aiPhoto } from "@/lib/obrazy-ai";
import { copyOne } from "@/lib/zdjecia";
import { makeSitesForProspects, stopSites, worstProspects } from "@/lib/baza-strony";
import { getAnalysis } from "@/lib/store";
import { loadBaza } from "@/lib/baza";

/** Gotowe tematy zdjęć GPT do ręcznie dopracowanych stron (akcja flyilo-stan "obrazy:<slug>:<tematy>"). Żywe, słoneczne kolory. */
const TEMATY: Record<string, string> = {
  rynek: "Sunny old-town market square of a small Lower Silesian Polish town with colorful baroque tenement houses in vivid red, yellow, turquoise and coral, a historic town hall tower, clear deep blue sky, golden hour light, wide angle",
  salon: "Bright modern apartment living room with large windows, white walls, light oak floor, a vivid red designer armchair and green plants, sunny afternoon",
  dom: "Modern white detached family house with anthracite roof, large windows, green lawn and a paved driveway, the Sudety mountains in the background, deep blue summer sky",
  lokal: "Bright modern retail premises with a large glass shopfront on a sunny old-town street in a Polish town, clean interior visible through the glass",
  dzialka: "Green building plot with a lush summer meadow and a few trees, view of the Sudety mountains, deep blue sky with white clouds, vivid colors",
  kuchnia: "Modern bright kitchen with a white island, light wood, black fittings and a bowl of red apples, sunlight through a big window",
  sypialnia: "Bright cozy bedroom in a renovated apartment, white bedding, light wood, a coral accent wall, morning sun",
  uzdrowisko: "Sunny spa park in a small Polish health-resort town: a long wooden brine graduation tower, a classical white colonnaded spa pavilion, flower beds and mature trees, people strolling, clear deep blue sky, summer, wide angle",
  ponidzie: "Rolling green hills of the Ponidzie region in southern Poland with golden fields, a modern detached family house with a red roof on a plot at the edge of a village, warm late afternoon sun, deep blue sky",
  beskidy: "Elegant modern family house with large glass windows and a warm wooden facade on a green hillside, the Beskid mountains with a forested ridge behind it, soft golden evening light, calm luxury atmosphere, editorial architecture photography",
  kamienica: "Bright elegant apartment in a renovated 19th-century tenement in a Polish city: high ceilings with stucco, tall windows, herringbone oak floor, cream walls, a deep red velvet armchair, soft morning light, editorial interior photography",
  miasto_gory: "Old town of Bielsko-Biala style Central European city with Art Nouveau tenement houses and a castle, green Beskid mountains in the background, warm golden hour light, elegant travel photography",
  dom_nowy: "Modern single-storey family house with a dark gable roof, white plaster and wooden cladding, big terrace windows, fresh lawn, warm sunset light, Polish countryside around",
};

export const dynamic = "force-dynamic";

/**
 * Stan serwisu dla automatu z repozytorium (akcja flyilo-stan): strony w produkcji i zrobione strony.
 * Bez adresów e-mail i danych klientów, tylko to, co potrzebne do sprawdzenia stron. Dostęp: token OIDC z GitHuba.
 */
export async function GET(req: Request) {
  if (!(await fromOurWorkflow(req))) return new Response("Brak dostępu", { status: 403 });
  const slug = new URL(req.url).searchParams.get("strona");
  // Próbny mail do firmy (Witek 9.12.2026: "wyślij mi testowego maila"): ta sama treść co do firmy, ale TYLKO do operatorów
  // (STRONY_OPERATORS), z linkiem do podanej strony. Nic nie oznacza jako wysłane do firmy. W odpowiedzi bez adresów.
  // Lista firm z bazy z gotową stroną: czy mail do nich może pójść (bez adresów e-mail).
  if (new URL(req.url).searchParams.get("wysylka") === "lista") {
    await loadSettings();
    const all = (await listAnalyses(1000)).filter((a) => a.contact?.source === "ranking" && a.gen.status === "gotowa" && a.gen.slug);
    return Response.json({
      wysylka: await Promise.all(
        all.map(async (a) => ({ id: a.id, firma: (await getStoredSite(a.gen.slug!))?.site.company.name ?? a.domain, slug: a.gen.slug, demo: demoFor(a.id), wyslany: a.outreach?.sentAt ?? null, klik: a.outreach?.clicks ?? null, przeszkoda: await cannotSend(a.id) })),
      ),
    });
  }
  const mt = new URL(req.url).searchParams.get("mailtest");
  if (mt && /^\/(demo|s)\/[\w./-]{1,80}$/.test(mt) && !mt.includes("..")) {
    await loadSettings();
    // Brak STRONY_OPERATORS: login administratora, jeśli jest adresem e-mail (Witek loguje się mailem).
    const login = await adminLogin();
    const ops = operators().length ? operators() : login?.includes("@") ? [login] : [];
    const url = "https://flyilo.com" + mt;
    const out: string[] = [];
    for (const to of ops) {
      const m = mails.siteForFirm(to, "Alfa Świdnica", "", url, 14, await unsubscribeUrl("https://flyilo.com", to));
      const r = await sendMail({ ...m, subject: `[PRÓBA] ${m.subject}`, tag: "probny" });
      out.push(r.status + (r.error ? `: ${r.error.slice(0, 200)}` : ""));
    }
    return Response.json({ mailtest: { do: ops.length, wynik: out, poczta: mailReady(), operatorzy: operators().length, loginMail: !!login?.includes("@") } });
  }
  // Baza firm: najgorsze strony (kandydaci na nowe strony) albo stan zleconych firm. Bez maili firm.
  const baza = new URL(req.url).searchParams.get("baza");
  if (baza) {
    const ids = baza.split(",").filter((x) => /^[\w-]{1,64}$/.test(x));
    const pick = baza === "najgorsze" ? (await worstProspects(15)).map((x) => ({ ...x.p, ocena: x.o })) : (await loadBaza()).items.filter((p) => ids.includes(p.brandId)).map((p) => ({ ...p, ocena: null }));
    return Response.json({
      baza: await Promise.all(
        pick.map(async (p) => {
          const a = p.analysisId ? await getAnalysis(p.analysisId) : null;
          return { id: p.brandId, firma: p.name, miasto: p.city, strona: p.host, status: p.status, ocena: p.ocena, telefon: p.quick?.mobile ?? null, wyglad: p.quick?.design ?? null, analiza: a?.status ?? null, gen: a?.gen.status ?? null, krok: a?.gen.step ?? null, blad: a?.gen.error ?? null, nowa: a?.gen.slug ? siteUrl("https://flyilo.com", a.gen.slug) : null };
        }),
      ),
    });
  }
  if (slug && /^[\w-]{1,80}$/.test(slug)) {
    // Cała strona (bloki, kolory, wygląd) i próbka ofert - do sprawdzenia i odtworzenia lokalnie.
    const s = (await listStoredSites(300)).find((x) => x.site.slug === slug);
    const offers = await listListings(slug);
    return Response.json({ strona: s?.site ?? null, oferty: offers.slice(0, 5).map((l) => ({ tytul: l.title, zdjecia: l.photos, zrodlo: l.sourceUrl })) });
  }
  const days = Math.min(60, Math.max(1, Number(new URL(req.url).searchParams.get("dni")) || 7));
  const since = Date.now() - days * 24 * 3600_000;
  const sites = (await listStoredSites(300)).filter((s) => s.createdAt >= since);
  await loadSettings();
  const recent = (await listMails(300)).filter((m) => m.createdAt >= since);
  const byTag: Record<string, Record<string, number>> = {};
  for (const m of recent) (byTag[m.tag] ??= {})[m.status] = (byTag[m.tag]?.[m.status] ?? 0) + 1;
  return Response.json({
    teraz: Date.now(),
    // Bez adresów i haseł: czy poczta działa, domena nadawcy, automat maili do firm, ile maili jakiego rodzaju.
    poczta: {
      // Ostatnie błędy wysyłki (bez adresów: maskujemy wszystko, co wygląda na e-mail).
      bledy: (await listMails(50)).filter((m) => m.status === "blad").slice(0, 5).map((m) => ({ kiedy: m.createdAt, tag: m.tag, blad: (m.error ?? "").replace(/[^\s<>"']+@[^\s<>"']+/g, "<adres>").slice(0, 400) })),
      smtp: (() => { const c = smtpConfig(); return c ? { host: c.host, port: c.port, login: c.user.replace(/^[^@]+/, "***") } : null; })(),
      gotowa: mailReady(), domenaNadawcy: key("MAIL_FROM").split("@")[1]?.replace(/>.*$/, "") ?? null, automat: (await outreachConfig()).auto, maile: byTag,
      // Poczta przychodząca (IMAP): stan pobierania i ostatnie maile bez treści (temat, domena nadawcy, firma).
      odebrane: await (async () => {
        const st = await inboxState();
        const list = await listInMails(300);
        return { ...st, ile: list.length, nowe: list.filter((m) => !m.readAt).length, ostatnie: list.slice(0, 15).map((m) => ({ kiedy: m.date, temat: m.subject, od: m.from.split("@")[1] ?? "", firma: m.firm?.name ?? null })) };
      })() },
    produkcja: await productionList(days),
    strony: await Promise.all(
      sites.map(async (s) => ({
        slug: s.site.slug,
        url: siteUrl("https://flyilo.com", s.site.slug),
        firma: s.site.company.name,
        miasto: s.site.company.city,
        zrodlo: s.source,
        utworzona: s.createdAt,
        wyglad: s.site.theme.design ?? s.site.theme.look,
        kolory: [s.site.theme.primary, s.site.theme.accent],
        bloki: s.site.blocks.map((b) => b.type),
        oferty: (await listListings(s.site.slug)).length,
        kompletnosc: s.completeness ?? null,
        uwagi: s.notes,
      })),
    ),
  });
}

/** Dopchnięcie stron z bazy, które utknęły po analizie (strona nie ruszyła). Ten sam dostęp co GET. */
export async function POST(req: Request) {
  if (!(await fromOurWorkflow(req))) return new Response("Brak dostępu", { status: 403 });
  const obrazy = new URL(req.url).searchParams.get("obrazy") ?? "";
  if (obrazy) {
    const [slug, lista = ""] = obrazy.split(":");
    if (!/^[\w-]{1,80}$/.test(slug)) return new Response("Zły slug", { status: 400 });
    const tematy = lista.split(",").filter((t) => t in TEMATY).slice(0, 8);
    const wynik = await Promise.all(tematy.map(async (t) => [t, await aiPhoto(slug, TEMATY[t], { quality: "high" })] as const));
    return Response.json({ obrazy: Object.fromEntries(wynik) });
  }
  // Zdjęcia ze starej strony firmy do ręcznie robionego dema (akcja flyilo-stan "kopiuj:<slug>:<adresy w base64url, jeden na linię>").
  const kopiuj = new URL(req.url).searchParams.get("kopiuj") ?? "";
  if (kopiuj) {
    const [slug, b64 = ""] = kopiuj.split(":");
    if (!/^[\w-]{1,80}$/.test(slug)) return new Response("Zły slug", { status: 400 });
    const urls = Buffer.from(b64, "base64url").toString("utf8").split("\n").map((u) => u.trim()).filter((u) => /^https?:\/\/[^\s]+$/.test(u)).slice(0, 40);
    const wynik: [string, string | null][] = [];
    for (const u of urls) wynik.push([u, await copyOne(slug, u)]);
    return Response.json({ kopiuj: Object.fromEntries(wynik) });
  }
  // Mail do firm z linkiem do ich strony - tylko na wyraźne polecenie Witka (9.12.2026: "wysyłaj emaile wszędzie, gdzie masz gotowe strony").
  // Te same warunki co przycisk "Akceptuję, wyślij" (jeden mail na firmę, bez wypisanych). Akcja flyilo-stan "wyslij:<id,id>".
  const wyslij = (new URL(req.url).searchParams.get("wyslij") ?? "").split(",").filter((x) => /^[\w-]{6,64}$/.test(x)).slice(0, 30);
  if (wyslij.length) {
    const out: Record<string, string> = {};
    for (const id of wyslij) {
      const r = await sendSiteToFirm(id, "https://flyilo.com", "operator", "witek (polecenie w czacie)");
      out[id] = r.ok ? "wyslany" : r.why;
    }
    return Response.json({ wyslij: out });
  }
  // "Zrób stronę" dla wskazanych firm z bazy - tylko na wyraźne polecenie Witka (akcja flyilo-stan "zrob:<id,id>").
  const stop = (new URL(req.url).searchParams.get("stop") ?? "").split(",").filter((x) => /^[\w-]{1,64}$/.test(x));
  if (stop.length) return Response.json({ zatrzymane: await stopSites(stop) });
  const zrob = (new URL(req.url).searchParams.get("zrob") ?? "").split(",").filter((x) => /^[\w-]{1,64}$/.test(x));
  if (zrob.length) {
    const r = await makeSitesForProspects(zrob, originFrom(req));
    return Response.json({ ruszyly: r.started, odmowy: r.refused.map((x) => x.replace(/^.*?: /, "")) });
  }
  const ponow = (new URL(req.url).searchParams.get("ponow") ?? "").split(",").filter((x) => /^[\w-]{6,64}$/.test(x));
  if (ponow.length) return Response.json({ ponowione: (await redoGeneration(ponow, originFrom(req))).length });
  const r = await resumeStuckProspects(originFrom(req));
  return Response.json({ ruszyly: r.started.length, odmowy: r.refused.length, powody: r.refused.map((x) => x.replace(/^.*?: /, "")) });
}

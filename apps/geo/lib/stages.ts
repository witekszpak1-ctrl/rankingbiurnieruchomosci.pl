/**
 * Etapy robota po ludzku: jedna wspólna mapa nazw technicznych (kolumna `stage` w przebiegach, nazwy poleceń robota,
 * nazwy workflowów) na zwykłe polskie etykiety z jednozdaniowym wyjaśnieniem. Nieznany etap pokazujemy pod surową nazwą.
 * Źródła nazw: apps/worker/katalog_worker/cli.py (LOGGED), pipeline.py (start_run), repo.save_session_run, .github/workflows.
 */

export type StageInfo = { label: string; hint: string };

const SEARCH: StageInfo = { label: "Szukanie firm w Google", hint: "Robot wpisuje w Google zapytania typu \"biuro nieruchomości + miasto\" i zapisuje znalezione strony internetowe." };
const PUBLISH: StageInfo = { label: "Publikacja na stronie", hint: "Firmy, które przeszły weryfikację i mają opis, trafiają na publiczną stronę portalu." };
const CRAWL: StageInfo = { label: "Pobieranie podstron firmy", hint: "Robot pobiera z kilku podstron firmy (o nas, oferta, kontakt) tekst potrzebny do opisu." };
const REVIEWS: StageInfo = { label: "Oceny z Map Google", hint: "Robot pobiera ocenę i liczbę opinii firmy z Map Google." };
const SESSION: StageInfo = { label: "Pisanie opisów (Claude)", hint: "Zaplanowana sesja Claude pisze własne opisy firm, które czekają w kolejce, i szuka firm w kolejnych miastach." };

export const STAGES: Record<string, StageInfo> = {
  discover: SEARCH,
  "discover-queue": SEARCH,
  search: SEARCH,
  probe: { label: "Sprawdzanie, czy strona to firma", hint: "Robot otwiera znalezioną stronę i ocenia, czy to strona biura, katalog, ogłoszeniowy portal czy coś niezwiązanego." },
  verify: { label: "Weryfikacja w rejestrach (KRS, VAT)", hint: "Robot sprawdza, czy za stroną stoi prawdziwa firma w rejestrach: KRS (Krajowy Rejestr Sądowy) i wykaz podatników VAT." },
  reverify: { label: "Ponowna weryfikacja", hint: "Firmy sprawdzone dawno temu są weryfikowane jeszcze raz, żeby dane w rejestrach były aktualne." },
  crawl_deep: CRAWL,
  "crawl-deep": CRAWL,
  bundle: { label: "Przygotowanie danych do opisu", hint: "Robot składa zebrane fakty o firmie w paczkę, z której Claude napisze opis." },
  describe: SESSION,
  session: SESSION,
  claude_session: SESSION,
  import: { label: "Zapis opisów w bazie", hint: "Gotowe opisy napisane przez Claude są sprawdzane i zapisywane w bazie (co godzinę)." },
  publish: PUBLISH,
  publish_ready: PUBLISH,
  "publish-ready": PUBLISH,
  contacts: { label: "Zbieranie kontaktów", hint: "Robot szuka na stronie firmy telefonu, firmowego adresu e-mail i profili w mediach społecznościowych." },
  google_reviews: REVIEWS,
  "google-reviews": REVIEWS,
  details: { label: "Cenniki i cechy firm", hint: "Robot czyta strony firm i zapisuje cennik oraz informacje ważne dla klienta (np. gwarancja, auto zastępcze), inne w każdej branży." },
  offers: { label: "Oferty ze stron firm", hint: "Robot pobiera ze stron biur oferty nieruchomości razem z cenami." },
  "geo-measure": { label: "Pomiar widoczności w AI", hint: "Raz w tygodniu zadajemy pytania sztucznej inteligencji i sprawdzamy, czy poleca nasze portale i firmy z katalogu." },
  geo_measure: { label: "Pomiar widoczności w AI", hint: "Raz w tygodniu zadajemy pytania sztucznej inteligencji i sprawdzamy, czy poleca nasze portale i firmy z katalogu." },
  cities: { label: "Kolejka miast", hint: "Lista miast, w których robot ma szukać firm, w kolejności szukania." },
};

/** Czytelna nazwa etapu; nieznany etap wraca pod surową nazwą. */
export function stageLabel(stage: string | null | undefined): string {
  if (!stage) return "-";
  return STAGES[stage]?.label ?? stage;
}

/** Jednozdaniowe wyjaśnienie etapu; dla nieznanego etapu pusty tekst. */
export function stageHint(stage: string | null | undefined): string {
  return stage ? (STAGES[stage]?.hint ?? "") : "";
}

/** Czy etap jest znany (ma etykietę). */
export function isKnownStage(stage: string): boolean {
  return Object.prototype.hasOwnProperty.call(STAGES, stage);
}

/** Polska odmiana liczebnika: 1 -> one, 2-4 (poza 12-14) -> few, reszta -> many. */
export function plural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(Math.trunc(n));
  if (a === 1) return one;
  const last = a % 10;
  const last2 = a % 100;
  if (last >= 2 && last <= 4 && !(last2 >= 12 && last2 <= 14)) return few;
  return many;
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/**
 * Wynik przebiegu zwykłym zdaniem na podstawie pól `counts` (bez kropki na końcu). Brak znanych pól: skrót liczników
 * z surowymi kluczami, a bez liczników pusty tekst.
 */
export function resultSentence(stage: string, counts: Record<string, unknown> | null | undefined): string {
  const c = counts ?? {};
  const city = typeof c.city === "string" && c.city ? c.city : null;
  const inCity = city ? ` (${city})` : "";
  switch (stage) {
    case "discover":
    case "discover-queue":
    case "search": {
      const nd = num(c.new_domains);
      const q = num(c.queries);
      if (nd === null) break;
      const parts = [`znaleziono ${nd} ${plural(nd, "nową stronę", "nowe strony", "nowych stron")}${inCity}`];
      if (q !== null) parts.push(`wykonano ${q} ${plural(q, "wyszukiwanie", "wyszukiwania", "wyszukiwań")}`);
      return parts.join(", ");
    }
    case "probe": {
      const official = num(c.official);
      const total = Object.values(c).reduce<number>((s, v) => s + (num(v) ?? 0), 0);
      if (total === 0 && official === null) break;
      return `sprawdzono ${total} ${plural(total, "stronę", "strony", "stron")}${official !== null ? `, w tym ${official} ${plural(official, "to strona biura", "to strony biur", "to stron biur")}` : ""}`;
    }
    case "verify":
    case "reverify": {
      const v = num(c.verified);
      const r = num(c.rejected);
      const rv = (num(c.needs_review) ?? 0) + (num(c.probable) ?? 0);
      const bad = num(c.bad_name);
      if (v === null && r === null && rv === 0 && bad) return `nazwy firm do poprawy: ${bad}`;
      if (v === null && r === null && rv === 0) break;
      const parts: string[] = [];
      if (v !== null) parts.push(`potwierdzono ${v} ${plural(v, "firmę", "firmy", "firm")}`);
      if (r !== null) parts.push(`odrzucono ${r}`);
      if (rv > 0) parts.push(`do przeglądu ${rv}`);
      return parts.join(", ");
    }
    case "bundle": {
      const n = num(c.describe_new);
      if (n === null) break;
      return `przygotowano do opisu ${n} ${plural(n, "nową firmę", "nowe firmy", "nowych firm")}`;
    }
    case "crawl_deep": {
      const pages = num(c.pages);
      const domains = num(c.domains);
      if (pages === null || domains === null) break;
      return `pobrano ${pages} ${plural(pages, "podstronę", "podstrony", "podstron")} z ${domains} ${domains === 1 ? "strony firmy" : "stron firm"}`;
    }
    case "import": {
      const d = num(c.done);
      const r = num(c.rejected);
      const w = num(c.waiting);
      if (d === null && r === null && w !== null) return `nie było nowych opisów do zapisania, na napisanie czeka ${w}`;
      if (d === null && r === null) break;
      return `zapisano ${d ?? 0} ${plural(d ?? 0, "opis", "opisy", "opisów")}${r ? `, odrzucono ${r}` : ""}`;
    }
    case "publish":
    case "publish_ready":
    case "publish-ready": {
      const p = num(c.published) ?? num(c.done);
      if (p === null) break;
      return `opublikowano ${p} ${plural(p, "firmę", "firmy", "firm")}`;
    }
    case "claude_session":
    case "session":
    case "describe": {
      const d = num(c.described);
      const cs = num(c.cities_searched);
      if (d === null && cs === null) break;
      const parts: string[] = [];
      if (d !== null) parts.push(`napisano ${d} ${plural(d, "opis", "opisy", "opisów")}`);
      if (cs) {
        const list = typeof c.city_list === "string" && c.city_list ? ` (${c.city_list})` : "";
        parts.push(`przeszukano ${cs} ${plural(cs, "miasto", "miasta", "miast")}${list}`);
      }
      const nd = num(c.new_domains);
      if (nd) parts.push(`nowych stron: ${nd}`);
      return parts.join(", ");
    }
    case "contacts": {
      const n = num(c.domains);
      if (n !== null) {
        const logo = num(c.with_logo);
        return `sprawdzono kontakty na ${n} ${n === 1 ? "stronie" : "stronach"}${logo ? `, z logo: ${logo}` : ""}`;
      }
      const parts = Object.entries(c).filter(([, v]) => num(v) !== null).slice(0, 3).map(([k, v]) => `${k}: ${v}`);
      if (!parts.length) break;
      return `zebrano kontakty (${parts.join(", ")})`;
    }
    case "google_reviews":
    case "google-reviews": {
      const ok = num(c.ok) ?? num(c.done) ?? num(c.firms);
      if (ok === null) break;
      return `pobrano oceny dla ${ok} ${plural(ok, "firmy", "firm", "firm")}`;
    }
    case "details": {
      const n = num(c.checked);
      if (n === null) break;
      return `sprawdzono ${n} ${plural(n, "firmę", "firmy", "firm")}, z cennikiem: ${num(c.with_price_page) ?? 0}, z informacjami: ${num(c.with_features) ?? 0}`;
    }
    case "offers": {
      const fresh = num(c.offers_new);
      if (fresh !== null) {
        const seen = num(c.domains);
        return `nowych ofert: ${fresh}${seen !== null ? `, sprawdzono ${seen} ${plural(seen, "stronę", "strony", "stron")}` : ""}`;
      }
      const o = num(c.offers);
      if (o === null) break;
      return `znaleziono ${o} ${plural(o, "ofertę", "oferty", "ofert")}`;
    }
    default:
      break;
  }
  const raw = Object.entries(c).filter(([, v]) => num(v) !== null).slice(0, 4).map(([k, v]) => `${k}: ${v}`);
  return raw.join(", ");
}

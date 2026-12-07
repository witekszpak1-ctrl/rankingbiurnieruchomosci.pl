import snapshot from "./dane/frazy-nieruchomosci.json";
import { PHRASE_GROUPS, type City } from "./branze/nieruchomosci";
import { fold } from "./text";

/**
 * Frazy i pytania dla zakładki "Frazy" w panelu.
 * Liczby (wyszukiwania, trudność, trend) pochodzą wyłącznie z badania fraz AI Stats (geo.keywords, dane z Google przez DataForSEO),
 * zapisanego w lib/dane/frazy-nieruchomosci.json. Gdy dla miasta nie ma danych, lista pokazuje frazy z szablonu branży bez liczb.
 */
export type KeywordRow = { keyword: string; volume: number | null; difficulty: number | null; trend: number[] };
type SnapshotRow = KeywordRow & { city: string | null; question: boolean };
type Snapshot = { source: string | null; checkedAt: string | null; rows: SnapshotRow[] };

export type CityKeywords = { phrases: KeywordRow[]; questions: KeywordRow[]; hasData: boolean; checkedAt: string | null };

// Pytania z szablonu, gdy nie ma jeszcze danych z badania. Same frazy, bez liczb.
const QUESTION_TEMPLATES = [
  "ile kosztuje biuro nieruchomości {L}",
  "ile bierze biuro nieruchomości za sprzedaż mieszkania",
  "ile kosztuje wycena mieszkania {L}",
  "jak sprzedać mieszkanie {L}",
  "jakie dokumenty do sprzedaży mieszkania",
  "jak przygotować mieszkanie do sprzedaży",
  "czy warto sprzedawać mieszkanie przez biuro nieruchomości",
  "ile trwa sprzedaż mieszkania",
  "jaki podatek od sprzedaży mieszkania",
  "czy świadectwo energetyczne jest obowiązkowe przy sprzedaży mieszkania",
];

const fill = (t: string, city: City) => t.replaceAll("{M}", city.name).replaceAll("{L}", city.loc);
const byVolume = (a: KeywordRow, b: KeywordRow) => (b.volume ?? -1) - (a.volume ?? -1) || a.keyword.localeCompare(b.keyword, "pl");
const bare = (keyword: string): KeywordRow => ({ keyword, volume: null, difficulty: null, trend: [] });

export function keywordsFor(city: City): CityKeywords {
  const data = snapshot as Snapshot;
  const cityKey = fold(city.name);
  const forCity = data.rows.filter((r) => r.city !== null && fold(r.city) === cityKey);
  if (forCity.length) {
    // Pytania ogólne (bez miasta) też pasują do każdego miasta.
    const general = data.rows.filter((r) => r.city === null && r.question);
    const strip = ({ keyword, volume, difficulty, trend }: SnapshotRow): KeywordRow => ({ keyword, volume, difficulty, trend });
    return {
      phrases: forCity.filter((r) => !r.question).map(strip).sort(byVolume),
      questions: [...forCity.filter((r) => r.question), ...general].map(strip).sort(byVolume),
      hasData: true,
      checkedAt: data.checkedAt,
    };
  }
  const phrases = PHRASE_GROUPS.filter((g) => g.name !== "Poradnik").flatMap((g) => g.templates.map((t) => bare(fill(t, city))));
  return { phrases, questions: QUESTION_TEMPLATES.map((t) => bare(fill(t, city))), hasData: false, checkedAt: null };
}

export function difficultyLabel(d: number | null): { label: string; chip: string } | null {
  if (d === null) return null;
  if (d < 30) return { label: `łatwa ${d}`, chip: "chip-green" };
  if (d < 60) return { label: `średnia ${d}`, chip: "chip-amber" };
  return { label: `trudna ${d}`, chip: "chip-red" };
}

export function formatInt(n: number): string {
  return new Intl.NumberFormat("pl-PL").format(n);
}

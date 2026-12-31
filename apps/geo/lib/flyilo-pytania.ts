/**
 * Pytania na bloga flyilo (/admin/seo/blog?portal=flyilo): co właściciele firm z różnych branż wpisują w Google o CRM,
 * automatyzacji, fakturach i programach. Dane z podpowiedzi Google i pytań "Ludzie pytają też", zapisane w
 * lib/dane/pytania-flyilo.json. Liczby wyszukiwań są z DataForSEO (badania z 12.12 i 31.12.2026, scripts/flyilo-wolumeny-import.py).
 */
import raw from "./dane/pytania-flyilo.json";
import type { BlogTopic } from "./seo-repo";

type RawPhrase = { k: string; /** pytanie albo koszt */ q?: number; v?: number; d?: number };
type RawTopic = { branch: string; title: string; fit: number; outline: string[]; existing: string | null; /** suma wyszukiwań, bliskie odmiany frazy liczone raz */ volume?: number; phrases: RawPhrase[] };

const TOPICS = raw.topics as RawTopic[];
export const FLYILO_CHECKED_AT = raw.checkedAt;

const slugOf = (name: string) =>
  name.toLowerCase().replaceAll("ł", "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Branże w kolejności z pliku, z liczbą tematów. */
export const FLYILO_BRANCHES: { slug: string; name: string; topics: number }[] = [...new Set(TOPICS.map((t) => t.branch))].map((name) => ({
  slug: slugOf(name),
  name,
  topics: TOPICS.filter((t) => t.branch === name).length,
}));

const inBranch = (slug: string) => {
  const name = FLYILO_BRANCHES.find((b) => b.slug === slug)?.name;
  return name ? TOPICS.filter((t) => t.branch === name) : TOPICS;
};

export type FlyiloTopic = BlogTopic & { branch: string };

/** Tematy: najbardziej przydatne na górze, potem te najczęściej wyszukiwane. volume = suma znanych liczb (0 = brak). */
export function flyiloTopics(branch = ""): FlyiloTopic[] {
  return inBranch(branch)
    .map((t) => ({
      id: t.title,
      branch: t.branch,
      title: t.title,
      volume: t.volume ?? 0,
      fit: t.fit,
      reason: null,
      outline: t.outline,
      existingPath: t.existing,
      phrases: t.phrases.map((p) => ({ keyword: p.k, volume: p.v ?? null, difficulty: p.d ?? null })),
    }))
    .sort((a, b) => b.fit - a.fit || b.volume - a.volume || b.phrases.length - a.phrases.length);
}

export type FlyiloQuestion = { keyword: string; volume: number | null; difficulty: number | null; branch: string; topic: string };

/** Wszystkie frazy: najpierw z liczbą wyszukiwań, potem pytania, na końcu reszta (np. "program dla mechanika"). */
export function flyiloQuestions(branch: string, page: number, perPage: number): { total: number; questions: number; rows: FlyiloQuestion[] } {
  const all = inBranch(branch).flatMap((t) => t.phrases.map((p) => ({ keyword: p.k, volume: p.v ?? null, difficulty: p.d ?? null, q: p.q ?? 0, branch: t.branch, topic: t.title })));
  all.sort((a, b) => (b.volume ?? -1) - (a.volume ?? -1) || b.q - a.q);
  return {
    total: all.length,
    questions: all.filter((r) => r.q).length,
    rows: all.slice((page - 1) * perPage, page * perPage).map(({ keyword, volume, difficulty, branch: b, topic }) => ({ keyword, volume, difficulty, branch: b, topic })),
  };
}

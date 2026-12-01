import { query } from "./db";
import { KEYWORDS_PER_PAGE, type KeywordFilters, type PageFilter } from "./seo-view";

/** Odczyt wyników badania fraz (geo.keywords, zapisuje je robot). Bez zapytań do dostawców. */

export type KeywordRow = {
  keyword: string;
  volume: number;
  difficulty: number | null;
  trend: number[];
  city: string | null;
  pagePath: string | null;
  variants: number;
  measured: boolean;
};

// Bardzo podobne frazy (ten sam rdzeń) to jedna pozycja: zostaje najczęściej wpisywana.
const CLUSTERS = `
  with k as (
    select *, row_number() over (partition by coalesce(core_keyword, keyword) order by search_volume desc nulls last, length(keyword), keyword) as n,
           count(*) over (partition by coalesce(core_keyword, keyword))::int as variants
      from geo.keywords where industry = $1
  ),
  c as (select * from k where n = 1)`;

const SHOW_SQL: Record<PageFilter, string> = { wszystkie: "true", brak: "c.page_path is null", mamy: "c.page_path is not null" };
const like = (search: string) => `%${search.replace(/[\\%_]/g, "\\$&")}%`;

export type KeywordTotals = { phrases: number; volumeWithPage: number; volumeWithout: number; checkedAt: Date | null };

export async function loadKeywordTotals(portal: string): Promise<KeywordTotals> {
  const [row] = await query<KeywordTotals>(
    `${CLUSTERS}
     select count(*)::int as phrases,
            coalesce(sum(search_volume) filter (where page_path is not null), 0)::int as "volumeWithPage",
            coalesce(sum(search_volume) filter (where page_path is null), 0)::int as "volumeWithout",
            max(checked_at) as "checkedAt"
       from c`,
    [portal],
  );
  return row;
}

export async function loadKeywords(f: KeywordFilters): Promise<{ rows: KeywordRow[]; total: number }> {
  const where = `${SHOW_SQL[f.show]} and c.keyword ilike $2`;
  const [count] = await query<{ n: number }>(`${CLUSTERS} select count(*)::int as n from c where ${where}`, [f.portal, like(f.search)]);
  const rows = await query<KeywordRow>(
    `${CLUSTERS}
     select c.keyword, coalesce(c.search_volume, 0) as volume, c.difficulty, c.trend, c.city, c.page_path as "pagePath", c.variants,
            exists (select 1 from geo.ranking_phrases p where p.industry = c.industry and p.template = c.keyword) as measured
       from c where ${where}
      order by c.search_volume desc nulls last, c.keyword limit $3 offset $4`,
    [f.portal, like(f.search), KEYWORDS_PER_PAGE, (f.page - 1) * KEYWORDS_PER_PAGE],
  );
  return { rows, total: count?.n ?? 0 };
}

/** Czy fraza pochodzi z badania tego portalu (tylko takie wolno dodać przyciskiem do pomiaru). */
export async function isResearched(portal: string, keyword: string): Promise<boolean> {
  const rows = await query(`select 1 from geo.keywords where industry = $1 and keyword = $2`, [portal, keyword]);
  return rows.length > 0;
}

// ===== Pytania na bloga =====

export type TopicPhrase = { keyword: string; volume: number | null; difficulty: number | null };
export type BlogTopic = { id: string; title: string; volume: number; fit: number; reason: string | null; outline: string[]; existingPath: string | null; phrases: TopicPhrase[] };

/** Tematy portalu (ułożone przez Claude Code): najbliżej wyboru firmy i najczęściej wpisywane na górze. */
export async function loadBlogTopics(portal: string): Promise<BlogTopic[]> {
  return query<BlogTopic>(
    `select t.id::text as id, t.title, t.volume, t.fit, t.reason, t.outline, t.existing_path as "existingPath",
            coalesce((select json_agg(json_build_object('keyword', k.keyword, 'volume', k.search_volume, 'difficulty', k.difficulty)
                                      order by k.search_volume desc nulls last, k.keyword)
                        from geo.keywords k where k.industry = t.industry and k.keyword = any(t.keywords)), '[]'::json) as phrases
       from geo.blog_topics t where t.industry = $1
      order by t.fit desc, t.volume desc, t.id`,
    [portal],
  );
}

export type QuestionRow = { keyword: string; volume: number; difficulty: number | null; topic: string | null };

export async function loadQuestions(portal: string, page: number, perPage = 100): Promise<{ rows: QuestionRow[]; total: number }> {
  const where = `k.industry = $1 and k.question and k.search_volume >= 30`;
  const [count] = await query<{ n: number }>(`select count(*)::int as n from geo.keywords k where ${where}`, [portal]);
  const rows = await query<QuestionRow>(
    `select k.keyword, k.search_volume as volume, k.difficulty,
            (select t.title from geo.blog_topics t where t.industry = k.industry and k.keyword = any(t.keywords) limit 1) as topic
       from geo.keywords k where ${where}
      order by k.search_volume desc, k.keyword limit $2 offset $3`,
    [portal, perPage, (page - 1) * perPage],
  );
  return { rows, total: count?.n ?? 0 };
}


import Link from "next/link";

import { AppShell } from "@/components/shell/AppShell";
import { Card, PageHeader, Pill, Segmented, Sparkline, StatTile } from "@/components/ui/ui";
import { Notice, one, type SP } from "@/components/Notice";
import { SiteNav } from "@/components/seo/SiteNav";
import { SeoTabs } from "@/components/seo/SeoTabs";
import { formatDate } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { formatInt } from "@/lib/chart";
import { listPortals, safely } from "@/lib/master-repo";
import { KEYWORD_SITES } from "@/lib/own-sites";
import { RANKING_PORTALS } from "@/lib/ranking-view";
import { loadKeywordTotals, loadKeywords } from "@/lib/seo-repo";
import { KEYWORDS_PER_PAGE, PAGES, difficultyLabel, keywordsHref, parseKeywordFilters, type PageFilter } from "@/lib/seo-view";

import { measureKeywordAction } from "./actions";

export const metadata = { title: "Badanie fraz" };
export const dynamic = "force-dynamic";

export default async function AdminKeywords({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin("/admin/seo");
  const sp = await searchParams;
  const f = parseKeywordFilters(sp);
  const [data, portals] = await Promise.all([
    safely(() => Promise.all([loadKeywordTotals(f.portal), loadKeywords(f)])),
    safely(listPortals),
  ]);
  const [totals, list] = data.ok ? data.value : [null, null];
  const own = KEYWORD_SITES[f.portal] ?? null; // strona o Tajlandii: bez pomiaru AI
  const name = own?.name ?? RANKING_PORTALS[f.portal];
  const domain = own?.domain ?? (portals.ok ? portals.value.find((p) => p.slug === f.portal)?.domain ?? null : null);
  const pages = list ? Math.max(1, Math.ceil(list.total / KEYWORDS_PER_PAGE)) : 1;
  const empty = !totals || totals.phrases === 0;

  return (
    <AppShell user={me} current="/admin/seo">
      <PageHeader eyebrow="SEO" title="Badanie fraz" sub={`Co ludzie wpisują w Google ${own?.market ?? "w Polsce"}, jak często i czy mamy na to stronę. Liczby to średnia miesięczna z DataForSEO.`} />
      <SeoTabs current="/admin/seo" />
      <Notice ok={one(sp.ok)} error={one(sp.error)} />

      <SiteNav current={f.portal} own={KEYWORD_SITES} href={(slug) => keywordsHref(f, { portal: slug, page: 1, search: "" })} />

      {empty ? (
        <Card title={own ? "Frazy tej strony nie są jeszcze wczytane" : "Badanie tego portalu jeszcze nie ruszyło"}>
          <p>{own ? "Pojawią się po wczytaniu badania." : "Robot pobierze frazy, gdy na koncie DataForSEO będą środki."} Samo wejście na tę stronę nic nie kosztuje.</p>
        </Card>
      ) : (
        <>
          <div className="g3">
            <StatTile icon="search" label="Fraz, które ktoś wpisuje" value={formatInt(totals.phrases)} note={`stan z ${formatDate(totals.checkedAt)}`} />
            <StatTile icon="check" tone="good" label="Wyszukiwań, na które mamy stronę" value={formatInt(totals.volumeWithPage)} note="miesięcznie" />
            <StatTile icon="target" tone="warn" label="Wyszukiwań bez naszej strony" value={formatInt(totals.volumeWithout)} note="miesięcznie, tu jest miejsce na nowe strony" />
          </div>

          <Card flush className="mt-16" title={`Frazy: ${name}`} sub={`W tym widoku: ${formatInt(list?.total ?? 0)}.`}>
            <div className="vis-pad">
              <Segmented label="Co pokazać" items={(Object.keys(PAGES) as PageFilter[]).map((s) => ({ label: PAGES[s], href: keywordsHref(f, { show: s, page: 1 }), active: f.show === s }))} />
              <form method="get" action="/admin/seo" className="vis-search">
                {f.portal !== "nieruchomosci" ? <input type="hidden" name="portal" value={f.portal} /> : null}
                {f.show !== "wszystkie" ? <input type="hidden" name="strona_nasza" value={f.show} /> : null}
                <input type="text" name="szukaj" defaultValue={f.search} placeholder="Szukaj frazy, np. opinie" aria-label="Szukaj frazy" />
                <button type="submit" className="btn sm">Szukaj</button>
              </form>
            </div>
            <div className="tw">
              <table>
                <thead><tr><th>Fraza</th><th className="num">Wyszukiwań / mies.</th><th>Trudność</th><th>Ostatnie 12 miesięcy</th><th>Nasza strona</th>{own ? null : <th>Pomiar AI</th>}</tr></thead>
                <tbody>
                  {list && list.rows.length ? list.rows.map((r) => {
                    const d = difficultyLabel(r.difficulty);
                    return (
                      <tr key={r.keyword}>
                        <td>
                          <b>{r.keyword}</b>
                          {r.variants > 1 ? <span className="cell-sub">i {r.variants - 1} bardzo podobnych</span> : null}
                        </td>
                        <td className="num"><b>{formatInt(r.volume)}</b></td>
                        <td>{d.label === "-" ? <span className="muted">-</span> : <Pill tone={d.tone}>{d.label}</Pill>}</td>
                        <td>
                          {r.trend.length > 1
                            ? <Sparkline values={r.trend} label={`wyszukiwania frazy ${r.keyword} w ostatnich miesiącach`} />
                            : <span className="muted">-</span>}
                        </td>
                        <td>
                          {r.pagePath === null
                            ? <Pill tone="warn">brak</Pill>
                            : domain
                              ? <a href={`https://${domain}${r.pagePath}`} target="_blank" rel="noreferrer">{r.pagePath === "/" ? "strona główna" : r.pagePath}</a>
                              : r.pagePath}
                        </td>
                        {own ? null : (
                          <td>
                            {r.measured ? <span className="muted small">mierzona</span> : (
                              <form action={measureKeywordAction} className="inline-form">
                                <input type="hidden" name="portal" value={f.portal} />
                                <input type="hidden" name="strona_nasza" value={f.show} />
                                <input type="hidden" name="szukaj" value={f.search} />
                                <input type="hidden" name="strona" value={f.page} />
                                <input type="hidden" name="keyword" value={r.keyword} />
                                <button type="submit" className="btn ghost sm">Dodaj</button>
                              </form>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  }) : <tr><td colSpan={own ? 5 : 6} className="muted">W tym widoku nic nie ma.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="pager vis-pad">
              {f.page > 1 ? <Link href={keywordsHref(f, { page: f.page - 1 })}>Poprzednia</Link> : null}
              <span className="small muted">Strona {Math.min(f.page, pages)} z {pages}</span>
              {f.page < pages ? <Link href={keywordsHref(f, { page: f.page + 1 })}>Następna</Link> : null}
            </div>
          </Card>
          <p className="small muted mt-16">
            Trudność: od 0 do 100, im więcej, tym trudniej wejść na pierwszą stronę Google.{" "}
            {own
              ? "Nasza strona: wpis albo podstrona na temat tej frazy, przypisane przez Claude Code."
              : "\"Dodaj\" włącza frazę do pomiaru AI raz w tygodniu (ok. 0,013 USD za każde zapytanie o nią)."}
          </p>
        </>
      )}
    </AppShell>
  );
}

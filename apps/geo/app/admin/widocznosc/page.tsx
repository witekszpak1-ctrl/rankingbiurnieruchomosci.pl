import Link from "next/link";

import { AppShell } from "@/components/shell/AppShell";
import { BarList, Card, DataTable, PageHeader, Segmented } from "@/components/ui/ui";
import { PortalTag } from "@/components/ui/PortalTag";
import { VisibilityTabs } from "@/components/widocznosc/Tabs";
import { TrendChart } from "@/components/widocznosc/TrendChart";
import type { SP } from "@/components/Notice";
import { formatDateTime } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { formatInt, formatPct } from "@/lib/chart";
import { listPhrases, loadAnswers, loadBreakdown, loadGeneralAnswers, loadOtherDomains, loadOwnPages, loadTopFirms, loadTotals, loadTrend, type GroupTotals } from "@/lib/ranking-repo";
import {
  ALL_PORTALS, ENGINES, ENGINE_SHORT, KINDS, PHRASES_PER_PAGE, RANKING_PORTALS, SHOWS, WINDOWS,
  filtersHref, generalMatrix, groupByPhrase, isHit, ownPage, ownPlace, parseFilters,
  type AnswerRow, type Phrase, type Show,
} from "@/lib/ranking-view";

export const metadata = { title: "Widoczność w AI" };
export const dynamic = "force-dynamic";

const engine = (p: string) => ENGINE_SHORT[p] ?? p;
const share = (n: number, total: number) => (total > 0 ? formatPct(n / total, n / total < 0.1 ? 1 : 0) : "-");
const FIRMS_SHOWN = 4;

function answerProblem(a: AnswerRow): string {
  return a.error?.includes("no_ai_answer") ? "Google nie pokazał odpowiedzi AI" : "błąd pomiaru";
}

function Hits({ a, show }: { a: AnswerRow; show: Show }) {
  const firms = show === "strona" ? [] : a.firms;
  const own = show === "firmy" ? [] : a.own;
  return (
    <div className="hits">
      {own.map((o) => (
        <span key={o.domain} className="hit-line">
          <span className="hit site">Nasza strona: {ownPlace(o, a.sources)}</span>
          <span className="hit-page">{ownPage(o)}</span>
        </span>
      ))}
      {firms.slice(0, FIRMS_SHOWN).map((x) => (
        <span key={x.name} className="hit firm" title={x.verified ? "Potwierdzone: AI podała stronę tej firmy" : "Rozpoznana po nazwie"}>
          {x.position}. {x.name}
          {x.verified ? " ✓" : ""}
        </span>
      ))}
      {firms.length > FIRMS_SHOWN ? <span className="hit none">i {firms.length - FIRMS_SHOWN} więcej</span> : null}
      {!own.length && !firms.length ? <span className="hit none">nie ma nas</span> : null}
    </div>
  );
}

function PhraseBlock({ phrase, show, withPortal }: { phrase: Phrase; show: Show; withPortal: boolean }) {
  const hits = phrase.answers.filter((a) => isHit(a, show));
  const rest = phrase.answers.filter((a) => !isHit(a, show));
  const site = phrase.answers.some((a) => a.status === "done" && a.own.length > 0);
  return (
    <li className={`vis-phrase${site ? " has-site" : ""}`}>
      <div className="vis-phrase-h">
        <b>{phrase.text}</b>
        {withPortal ? <PortalTag slug={phrase.industry} name={RANKING_PORTALS[phrase.industry]} /> : null}
        <span className="pill t-neutral">{KINDS[phrase.kind]}</span>
      </div>
      {hits.map((a) => (
        <div className="vis-answer" key={a.measurementId}>
          <span className="vis-engine">{engine(a.platform)}</span>
          <Hits a={a} show={show} />
          <Link className="small" href={`/admin/pomiary/${a.measurementId}`}>odpowiedź</Link>
        </div>
      ))}
      {rest.length ? (
        <p className="small muted">
          Bez nas: {rest.map((a) => (a.status === "done" ? engine(a.platform) : `${engine(a.platform)} (${answerProblem(a)})`)).join(", ")}
        </p>
      ) : null}
    </li>
  );
}

function breakdownColumns(header: string, label: (row: GroupTotals) => React.ReactNode) {
  return [
    { header, cell: label },
    { header: "Z naszą stroną", num: true, cell: (r: GroupTotals) => (r.withSite ? <span className="hit site">{formatInt(r.withSite)} ({share(r.withSite, r.done)})</span> : <span className="muted">0</span>) },
    { header: "Z naszą firmą", num: true, cell: (r: GroupTotals) => (r.withFirm ? <span className="hit firm">{formatInt(r.withFirm)} ({share(r.withFirm, r.done)})</span> : <span className="muted">0</span>) },
    { header: "Odpowiedzi", num: true, cell: (r: GroupTotals) => formatInt(r.done) },
    { header: "Średnie miejsce linku", num: true, cell: (r: GroupTotals) => (r.avgLink === null ? "-" : r.avgLink.toFixed(1).replace(".", ",")) },
    { header: "Błędy", num: true, cell: (r: GroupTotals) => formatInt(r.failed) },
  ];
}

export default async function AdminVisibility({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin("/admin/widocznosc");
  const f = parseFilters(await searchParams);
  const all = f.portal === ALL_PORTALS;
  const [totals, trend, engines, portals, phraseRows, generalAnswers, answers, firms, ownPages, others] = await Promise.all([
    loadTotals(f),
    loadTrend(f),
    loadBreakdown(f, "platform"),
    all ? loadBreakdown(f, "industry") : Promise.resolve([]),
    listPhrases(all ? "" : f.portal),
    loadGeneralAnswers(f),
    loadAnswers(f),
    loadTopFirms(f),
    loadOwnPages(f),
    loadOtherDomains(f),
  ]);
  const general = generalMatrix(phraseRows.filter((p) => p.kind === "ogolna" && p.active), generalAnswers);
  const generalEngines = ENGINES.filter((e) => (!f.engine || f.engine === e) && (e !== "bing_ai_mode" || generalAnswers.some((a) => a.platform === e && a.status === "done")));
  const pages = Math.max(1, Math.ceil(answers.phrases / PHRASES_PER_PAGE));
  const list = groupByPhrase(answers.rows);
  const maxFirm = Math.max(...firms.map((r) => r.answers), 1);
  const maxPage = Math.max(...ownPages.map((r) => r.answers), 1);
  const maxOther = Math.max(...others.map((r) => r.answers), 1);

  return (
    <AppShell user={me} current="/admin/widocznosc">
      <PageHeader eyebrow="Administracja" title="Widoczność w AI" sub="Gdzie ChatGPT, Claude, Gemini i Google AI pokazują nasze strony i firmy z naszych katalogów. Gemini nie podaje linków." />
      <VisibilityTabs current="/admin/widocznosc" />

      <form method="get" action="/admin/widocznosc" className="filters">
        <label>Portal
          <select name="portal" defaultValue={f.portal}>
            <option value={ALL_PORTALS}>Wszystkie portale</option>
            {Object.entries(RANKING_PORTALS).map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
          </select>
        </label>
        <label>Silnik
          <select name="silnik" defaultValue={f.engine}>
            <option value="">wszystkie</option>
            {ENGINES.map((e) => <option key={e} value={e}>{engine(e)}</option>)}
          </select>
        </label>
        <label>Okres
          <select name="dni" defaultValue={String(f.days)}>
            {WINDOWS.map((d) => <option key={d} value={d}>ostatnie {d} dni</option>)}
          </select>
        </label>
        <label>Rodzaj frazy
          <select name="rodzaj" defaultValue={f.kind}>
            <option value="">wszystkie</option>
            {Object.entries(KINDS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
        </label>
        <button type="submit">Pokaż</button>
      </form>

      <div className="vis-kpis">
        <div className="vis-kpi site">
          <div className="lbl">Nasza strona w odpowiedziach AI</div>
          <div className="big">{formatInt(totals.withSite)}</div>
          <p>{share(totals.withSite, totals.done)} z {formatInt(totals.done)} odpowiedzi</p>
          <p className="small">
            Jako link w źródłach: {formatInt(totals.withLink)}
            {totals.avgLink === null ? "" : `, średnio na ${totals.avgLink.toFixed(1).replace(".", ",")}. miejscu`}
          </p>
        </div>
        <div className="vis-kpi firm">
          <div className="lbl">Nasze firmy w odpowiedziach AI</div>
          <div className="big">{formatInt(totals.withFirm)}</div>
          <p>{share(totals.withFirm, totals.done)} z {formatInt(totals.done)} odpowiedzi</p>
          <p className="small">W tym potwierdzone stroną firmy: {formatInt(totals.withFirmWww)}</p>
        </div>
      </div>
      <p className="small muted">
        Najświeższa odpowiedź na każde pytanie z ostatnich {f.days} dni. Błędy pomiaru: {formatInt(totals.failed)}. Ostatni pomiar: {formatDateTime(totals.last)} (czas tajski).
      </p>

      <Card flush className="mt-16" title="Który silnik nas pokazuje">
        <DataTable columns={breakdownColumns("Silnik", (r) => <b>{engine(r.key)}</b>)} rows={engines} rowKey={(r) => r.key} empty="Brak pomiarów w tym okresie." />
      </Card>

      {all ? (
        <Card flush className="mt-16" title="Który portal widać">
          <DataTable
            columns={breakdownColumns("Portal", (r) => <Link href={filtersHref(f, { portal: r.key, page: 1 })}><PortalTag slug={r.key} name={RANKING_PORTALS[r.key]} /></Link>)}
            rows={portals}
            rowKey={(r) => r.key}
          />
        </Card>
      ) : null}

      <Card className="mt-16" title="Dzień po dniu" sub="Liczba odpowiedzi z naszą stroną i z naszą firmą (ostatnie 30 dni).">
        <TrendChart points={trend} />
      </Card>

      <Card flush className="mt-16" title="Frazy ogólne: czy widać naszą stronę" sub="Bez miasta i województwa. Frazy ustawiasz w zakładce Frazy." actions={<Link href="/admin/widocznosc/frazy" className="btn ghost sm">Zmień frazy</Link>}>
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Fraza</th>
                {generalEngines.map((e) => <th key={e}>{engine(e)}</th>)}
              </tr>
            </thead>
            <tbody>
              {general.length ? general.map((row) => (
                <tr key={`${row.industry}|${row.text}`}>
                  <td>
                    <b>{row.text}</b>
                    {all ? <span className="cell-sub">{RANKING_PORTALS[row.industry]}</span> : null}
                  </td>
                  {generalEngines.map((e) => {
                    const a = row.cells[e];
                    if (!a) return <td key={e} className="muted">-</td>;
                    if (a.status !== "done") return <td key={e} className="muted small">{a.error?.includes("no_ai_answer") ? "brak AI" : "błąd"}</td>;
                    return (
                      <td key={e}>
                        <Link href={`/admin/pomiary/${a.measurementId}`} className={`hit ${a.own.length ? "site" : "none"}`}>
                          {a.own.length ? ownPlace(a.own[0], a.sources) : "brak"}
                        </Link>
                        {a.firms.length ? <span className="cell-sub vis-green-text">nasze firmy: {a.firms.length}</span> : null}
                      </td>
                    );
                  })}
                </tr>
              )) : <tr><td colSpan={generalEngines.length + 1} className="muted">Brak włączonych fraz ogólnych.</td></tr>}
            </tbody>
          </table>
        </div>
        {general.length && !generalAnswers.length ? <p className="small muted vis-pad">Tych fraz robot jeszcze nie pytał. Pierwsze wyniki pojawią się po jego najbliższym przebiegu.</p> : null}
      </Card>

      <Card flush className="mt-16" id="gdzie" title="Gdzie nas widać" sub={`Fraza po frazie. Fraz w tym widoku: ${formatInt(answers.phrases)}.`}>
        <div className="vis-pad">
          <Segmented label="Co pokazać" items={(Object.keys(SHOWS) as Show[]).map((s) => ({ label: SHOWS[s], href: filtersHref(f, { show: s, page: 1 }), active: f.show === s }))} />
          <form method="get" action="/admin/widocznosc" className="vis-search">
            {f.portal !== "nieruchomosci" ? <input type="hidden" name="portal" value={f.portal} /> : null}
            {f.engine ? <input type="hidden" name="silnik" value={f.engine} /> : null}
            <input type="hidden" name="dni" value={f.days} />
            {f.kind ? <input type="hidden" name="rodzaj" value={f.kind} /> : null}
            <input type="hidden" name="pokaz" value={f.show} />
            <input type="text" name="szukaj" defaultValue={f.search} placeholder="Szukaj frazy, np. Gdyni" aria-label="Szukaj frazy" />
            <button type="submit" className="btn sm">Szukaj</button>
          </form>
        </div>
        {list.length ? (
          <ul className="vis-list">
            {list.map((p) => <PhraseBlock key={p.promptId} phrase={p} show={f.show} withPortal={all} />)}
          </ul>
        ) : (
          <p className="muted vis-pad">W tym widoku nic nie ma.</p>
        )}
        <div className="pager vis-pad">
          {f.page > 1 ? <Link href={filtersHref(f, { page: f.page - 1 })}>Poprzednia</Link> : null}
          <span className="small muted">Strona {Math.min(f.page, pages)} z {pages}</span>
          {f.page < pages ? <Link href={filtersHref(f, { page: f.page + 1 })}>Następna</Link> : null}
        </div>
      </Card>

      <div className="g2 mt-16">
        <Card title="Nasze firmy najczęściej polecane przez AI" sub="Liczba odpowiedzi. ✓ = AI podała też stronę firmy.">
          <div className="vis-green">
            <BarList
              ranked
              empty="Brak naszych firm w odpowiedziach."
              items={firms.map((r) => ({
                key: `${r.industry}|${r.name}`,
                label: `${r.name}${r.verified ? " ✓" : ""}`,
                sub: r.places > 1 ? `miejscowości: ${r.places}` : undefined,
                valueText: formatInt(r.answers),
                ratio: r.answers / maxFirm,
              }))}
            />
          </div>
        </Card>
        <Card title="Nasze podstrony, które AI linkuje" sub="Liczba odpowiedzi z linkiem do tej podstrony.">
          <BarList
            ranked
            empty="AI nie linkuje jeszcze żadnej naszej strony w tym widoku."
            items={ownPages.map((r) => ({ key: r.name, label: <a href={`https://${r.name}`} target="_blank" rel="noreferrer">{r.name}</a>, valueText: formatInt(r.answers), ratio: r.answers / maxPage }))}
          />
        </Card>
      </div>

      <details className="card pad mt-16">
        <summary><b>Kto jeszcze jest cytowany w tych odpowiedziach</b></summary>
        <div className="mt-16">
          <BarList ranked empty="Brak cytowanych stron." items={others.map((r) => ({ key: r.name, label: r.name, valueText: formatInt(r.answers), ratio: r.answers / maxOther }))} />
        </div>
      </details>

      <p className="small muted mt-16">
        Szczegóły dla dociekliwych: <Link href="/admin/pomiary">wszystkie zapisane odpowiedzi</Link>, <Link href="/admin/zrodla">wszystkie źródła</Link>.
      </p>
    </AppShell>
  );
}

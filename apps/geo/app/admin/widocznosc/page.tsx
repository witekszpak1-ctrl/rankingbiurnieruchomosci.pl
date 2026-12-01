import Link from "next/link";

import { AppShell } from "@/components/shell/AppShell";
import { Card, PageHeader } from "@/components/ui/ui";
import { PortalTag } from "@/components/ui/PortalTag";
import type { SP } from "@/components/Notice";
import { PLATFORM_LABEL, buildQuery, formatDateTime } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { loadAnswers, loadOwnAppearances, loadSummary, loadTopFirms } from "@/lib/ranking-repo";
import { PHRASES_PER_PAGE, RANKING_PORTALS, WINDOWS, firmLabel, groupByPhrase, ownLabel, parseFilters, type AnswerRow } from "@/lib/ranking-view";

export const metadata = { title: "Widoczność w AI" };
export const dynamic = "force-dynamic";

const engine = (p: string) => PLATFORM_LABEL[p] ?? p;

function answerStatus(a: AnswerRow): string | null {
  if (a.status === "done") return null;
  return a.error?.includes("no_ai_answer") ? "brak odpowiedzi AI" : "błąd pomiaru";
}

export default async function AdminVisibility({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin("/admin/widocznosc");
  const f = parseFilters(await searchParams);
  const [summary, own, firms, answers] = await Promise.all([
    loadSummary(f.days),
    loadOwnAppearances(f.days),
    loadTopFirms(f.days, f.portal),
    loadAnswers(f.days, f.portal, f.search, f.page),
  ]);
  const pages = Math.max(1, Math.ceil(answers.phrases / PHRASES_PER_PAGE));
  const link = (page: number) => buildQuery("/admin/widocznosc", { portal: f.portal, dni: f.days, szukaj: f.search, strona: page > 1 ? page : undefined });
  return (
    <AppShell user={me} current="/admin/widocznosc">
      <PageHeader eyebrow="Administracja" title="Widoczność w AI" sub="Co tydzień pytamy ChatGPT, Claude, Gemini, Google AI i Bing o 'najlepsze ... + miasto' i '+ województwo' dla każdego portalu. Tu widać, gdzie pokazują się nasze strony (i na którym miejscu jest link) oraz które firmy z katalogu wymienia AI. Gemini nie podaje linków. Dane z bazy, bez zapytań do dostawców." />
      <form method="get" action="/admin/widocznosc" className="filters">
        <label>Portal
          <select name="portal" defaultValue={f.portal}>
            {Object.entries(RANKING_PORTALS).map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
          </select>
        </label>
        <label>Okres
          <select name="dni" defaultValue={String(f.days)}>
            {WINDOWS.map((d) => <option key={d} value={d}>ostatnie {d} dni</option>)}
          </select>
        </label>
        <label>Fraza zawiera<input type="search" name="szukaj" defaultValue={f.search} placeholder="np. Gdynia" /></label>
        <button type="submit">Pokaż</button>
      </form>

      <Card flush className="mt-16" title="Wszystkie portale" sub="Liczby odpowiedzi w wybranym okresie."><div className="tw"><table>
        <thead><tr><th>Portal</th><th>Silnik</th><th>Odpowiedzi</th><th>Z naszą stroną</th><th>Z firmą z katalogu</th><th>Błędy</th><th>Ostatni pomiar</th></tr></thead>
        <tbody>
          {summary.length ? summary.map((r) => (
            <tr key={`${r.industry}:${r.platform}`}>
              <td><PortalTag slug={r.industry} name={RANKING_PORTALS[r.industry]} /></td>
              <td>{engine(r.platform)}</td>
              <td>{r.done}</td>
              <td>{r.withUs}</td>
              <td>{r.withFirm}</td>
              <td>{r.failed}</td>
              <td>{formatDateTime(r.last)}</td>
            </tr>
          )) : <tr><td colSpan={7} className="muted">Brak pomiarów w tym okresie.</td></tr>}
        </tbody>
      </table></div></Card>

      <Card flush className="mt-16" title="Gdzie pokazują się nasze strony" sub="Wszystkie portale, najnowsze na górze (do 200)."><div className="tw"><table>
        <thead><tr><th>Fraza</th><th>Silnik</th><th>Nasza strona i miejsce linku</th><th>Data</th><th></th></tr></thead>
        <tbody>
          {own.length ? own.map((r) => (
            <tr key={r.measurementId}>
              <td>{r.text}</td>
              <td>{engine(r.platform)}</td>
              <td>{r.own.map((o) => <div key={o.domain}>{ownLabel(o, r.sources)}</div>)}</td>
              <td>{formatDateTime(r.measuredAt)}</td>
              <td><Link href={`/admin/pomiary/${r.measurementId}`}>Odpowiedź</Link></td>
            </tr>
          )) : <tr><td colSpan={5} className="muted">Na razie żadna odpowiedź nie pokazuje naszych stron.</td></tr>}
        </tbody>
      </table></div></Card>

      <Card flush className="mt-16" title={`Firmy z katalogu najczęściej wymieniane: ${RANKING_PORTALS[f.portal]}`}><div className="tw"><table>
        <thead><tr><th>Firma</th><th>Odpowiedzi</th><th>Średnie miejsce w odpowiedzi</th><th>Miasta i województwa</th></tr></thead>
        <tbody>
          {firms.length ? firms.map((r) => (
            <tr key={r.name}><td>{r.name}</td><td>{r.answers}</td><td>{r.avgPosition}</td><td>{r.places}</td></tr>
          )) : <tr><td colSpan={4} className="muted">Brak firm z katalogu w odpowiedziach.</td></tr>}
        </tbody>
      </table></div></Card>

      <p className="muted small mt-16">Frazy: {answers.phrases}. Strona {Math.min(f.page, pages)} z {pages}.</p>
      <Card flush title={`Fraza po frazie: ${RANKING_PORTALS[f.portal]}`}><div className="tw"><table>
        <thead><tr><th>Fraza</th><th>Silnik</th><th>Nasze strony</th><th>Firmy z katalogu (miejsce w odpowiedzi)</th><th></th></tr></thead>
        <tbody>
          {answers.rows.length ? groupByPhrase(answers.rows).flatMap((phrase) => phrase.answers.map((a, i) => (
            <tr key={a.measurementId}>
              {i === 0 ? <td rowSpan={phrase.answers.length}>{phrase.text}</td> : null}
              <td>{engine(a.platform)}</td>
              <td>{answerStatus(a) ?? (a.own.length ? a.own.map((o) => <div key={o.domain}>{ownLabel(o, a.sources)}</div>) : <span className="muted">nie ma</span>)}</td>
              <td>{a.firms.length ? a.firms.map(firmLabel).join(", ") : <span className="muted">-</span>}</td>
              <td><Link href={`/admin/pomiary/${a.measurementId}`}>Odpowiedź</Link></td>
            </tr>
          ))) : <tr><td colSpan={5} className="muted">Brak pomiarów dla tych filtrów.</td></tr>}
        </tbody>
      </table></div></Card>
      <div className="pager">
        {f.page > 1 ? <Link href={link(f.page - 1)}>Poprzednia</Link> : null}
        {f.page < pages ? <Link href={link(f.page + 1)}>Następna</Link> : null}
      </div>
    </AppShell>
  );
}

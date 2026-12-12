import Link from "next/link";

import { AppShell } from "@/components/shell/AppShell";
import { LineChart } from "@/components/ui/LineChart";
import { BarList, Card, PageHeader, Pill, Segmented, Sparkline, StatTile } from "@/components/ui/ui";
import { type SP } from "@/components/Notice";
import { SeoTabs } from "@/components/seo/SeoTabs";
import { formatDate } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { formatInt } from "@/lib/chart";
import { difficultyLabel } from "@/lib/seo-view";
import raw from "@/lib/dane/software-house.json";
import {
  SH_PER_PAGE, SORTS, TRENDS, TREND_LABEL, TREND_TONE, filterKeywords, formatPct, groupTotals, heatStyle, monthAxis,
  monthChanges, monthLabel, parseShFilters, serpLeaders, shHref, type ShData, type Sort, type TrendFilter,
} from "@/lib/software-house";

export const metadata = { title: "Software house: frazy i konkurencja" };
export const dynamic = "force-dynamic";

const data = raw as ShData;
const HEAT_ROWS = 40;

export default async function SoftwareHouse({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin("/admin/seo/software-house");
  const sp = await searchParams;
  const axis = monthAxis(data);
  const groups = groupTotals(data, axis);
  const f = parseShFilters(sp, groups.map((g) => g.group));
  const rows = filterKeywords(data, axis, f);
  const pages = Math.max(1, Math.ceil(rows.length / SH_PER_PAGE));
  const page = Math.min(f.page, pages);
  const shown = rows.slice((page - 1) * SH_PER_PAGE, page * SH_PER_PAGE);
  const current = groups.find((g) => g.group === f.group) ?? groups[0];
  const all = groups[0];
  const counts = { rosnie: 0, spada: 0, stabilnie: 0, nowa: 0 };
  for (const r of filterKeywords(data, axis, { ...f, group: "Wszystkie", trend: "wszystkie", search: "" })) counts[r.growth.kind] += 1;
  const leaders = serpLeaders(data.serp);
  const maxEtv = Math.max(1, ...data.competitors.map((c) => c.etv));
  const maxLead = Math.max(1, ...leaders.map((l) => l.count));
  const heat = rows.slice(0, HEAT_ROWS);

  return (
    <AppShell user={me} current="/admin/seo">
      <PageHeader
        eyebrow="SEO"
        title="Software house: frazy, konkurencja, wzrost"
        sub="Co ludzie wpisują w Google w Polsce, szukając firmy od aplikacji webowych, CRM-ów, oprogramowania na zamówienie i stron internetowych. Liczby z DataForSEO (Google), konkurencja z wyników Google przez LiteScrape."
      />
      <SeoTabs current="/admin/seo/software-house" />

      {!data.keywords.length ? (
        <Card title="Badanie jeszcze nie jest wczytane">
          <p>Frazy pojawią się tu po jednorazowym badaniu robota. Samo wejście na tę stronę nic nie kosztuje.</p>
        </Card>
      ) : (
        <>
          <div className="g4">
            <StatTile icon="search" label="Fraz, które ktoś wpisuje" value={formatInt(data.keywords.length)} note={`stan z ${formatDate(data.checked_at)}`} />
            <StatTile icon="pulse" label="Wyszukiwań miesięcznie" value={formatInt(all.volume)} note="suma średnich miesięcznych z ostatniego roku" />
            <StatTile icon="check" tone="good" label="Rosnących fraz" value={formatInt(counts.rosnie + counts.nowa)} note={`spadających: ${formatInt(counts.spada)}`} hint="Rośnie: średnia ostatnich 3 miesięcy co najmniej 15% wyżej niż 3 pierwszych miesięcy roku. Nowa: rok temu nikt jej nie wpisywał." />
            <StatTile icon="target" tone={all.growth.kind === "spada" ? "bad" : "accent"} label="Cała branża w roku" value={formatPct(all.growth.pct)} note="ostatnie 3 mies. wobec 3 pierwszych" />
          </div>

          <Card flush className="mt-16" title="Grupy usług" sub="Kliknij grupę, żeby zawęzić wykres i listę fraz">
            <div className="tw">
              <table>
                <thead><tr><th>Grupa</th><th className="num">Fraz</th><th className="num">Wyszukiwań / mies.</th><th className="num">Zmiana w roku</th><th>Ostatni rok</th></tr></thead>
                <tbody>
                  {groups.map((g) => (
                    <tr key={g.group} className={g.group === f.group ? "hl" : undefined}>
                      <td><Link href={shHref(f, { group: g.group, page: 1 })} scroll={false}><b>{g.group === "Wszystkie" ? "Cała branża" : g.group}</b></Link></td>
                      <td className="num">{formatInt(g.phrases)}</td>
                      <td className="num"><b>{formatInt(g.volume)}</b></td>
                      <td className="num"><Pill tone={TREND_TONE[g.growth.kind]}>{formatPct(g.growth.pct)}</Pill></td>
                      <td><Sparkline values={g.months} label={`wyszukiwania grupy ${g.group} w ostatnim roku`} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Card className="mt-16" title={`Wyszukiwania miesiąc po miesiącu: ${f.group === "Wszystkie" ? "cała branża" : f.group}`} sub={`${monthLabel(axis[0])} - ${monthLabel(axis[axis.length - 1])}, zmiana w roku ${formatPct(current.growth.pct)}`}>
            <LineChart
              ariaLabel={`Suma wyszukiwań fraz (${current.group}) w ostatnim roku`}
              format="int"
              yLabel="Wyszukiwań w miesiącu"
              points={axis.map((m, i) => ({ date: `${m}-01`, value: current.months[i], title: `${monthLabel(m)}: ${formatInt(current.months[i])}` }))}
            />
          </Card>
          <Card flush className="mt-16" title="Frazy" sub={`W tym widoku: ${formatInt(rows.length)}. Zmiana w roku: średnia 3 ostatnich miesięcy wobec 3 pierwszych.`}>
            <div className="vis-pad">
              <Segmented wrap label="Trend" items={(Object.keys(TRENDS) as TrendFilter[]).map((t) => ({ label: TRENDS[t], href: shHref(f, { trend: t, page: 1 }), active: f.trend === t }))} />
              <Segmented wrap label="Kolejność" items={(Object.keys(SORTS) as Sort[]).map((s) => ({ label: SORTS[s], href: shHref(f, { sort: s, page: 1 }), active: f.sort === s }))} />
              <form method="get" action="/admin/seo/software-house" className="vis-search">
                {f.group !== "Wszystkie" ? <input type="hidden" name="grupa" value={f.group} /> : null}
                {f.trend !== "wszystkie" ? <input type="hidden" name="trend" value={f.trend} /> : null}
                {f.sort !== "wyszukiwania" ? <input type="hidden" name="sort" value={f.sort} /> : null}
                <input type="text" name="szukaj" defaultValue={f.search} placeholder="Szukaj frazy, np. cena" aria-label="Szukaj frazy" />
                <button type="submit" className="btn sm">Szukaj</button>
              </form>
            </div>
            <div className="tw">
              <table>
                <thead><tr><th>Fraza</th><th className="num">Wyszukiwań / mies.</th><th>Trend</th><th className="num">Zmiana w roku</th><th>Ostatni rok</th><th>Trudność</th><th className="num">CPC</th></tr></thead>
                <tbody>
                  {shown.length ? shown.map((r) => {
                    const d = difficultyLabel(r.difficulty);
                    return (
                      <tr key={r.keyword}>
                        <td><b>{r.keyword}</b><span className="cell-sub">{r.group}{r.variants && r.variants > 1 ? `, i ${r.variants - 1} bardzo podobnych` : ""}</span></td>
                        <td className="num"><b>{formatInt(r.volume)}</b></td>
                        <td><Pill tone={TREND_TONE[r.growth.kind]}>{TREND_LABEL[r.growth.kind]}</Pill></td>
                        <td className="num">{formatPct(r.growth.pct)}</td>
                        <td><Sparkline values={r.values} label={`wyszukiwania frazy ${r.keyword} w ostatnim roku`} /></td>
                        <td>{d.label === "-" ? <span className="muted">-</span> : <Pill tone={d.tone}>{d.label}</Pill>}</td>
                        <td className="num">{r.cpc_usd === null ? <span className="muted">-</span> : `${r.cpc_usd.toFixed(2)} USD`}</td>
                      </tr>
                    );
                  }) : <tr><td colSpan={7} className="muted">W tym widoku nic nie ma.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="pager vis-pad">
              {page > 1 ? <Link href={shHref(f, { page: page - 1 })}>Poprzednia</Link> : null}
              <span className="small muted">Strona {page} z {pages}</span>
              {page < pages ? <Link href={shHref(f, { page: page + 1 })}>Następna</Link> : null}
            </div>
          </Card>

          <Card flush className="mt-16" title="Miesiąc po miesiącu" sub={`Pierwsze ${Math.min(HEAT_ROWS, rows.length)} fraz z listy wyżej (te same filtry). Liczba wyszukiwań w miesiącu, kolor: zmiana wobec poprzedniego miesiąca (zielony wzrost, czerwony spadek).`}>
            <div className="tw">
              <table className="heat">
                <thead><tr><th>Fraza</th>{axis.map((m) => <th key={m} className="num">{monthLabel(m)}</th>)}<th className="num">Rok</th></tr></thead>
                <tbody>
                  {heat.map((r) => {
                    const ch = monthChanges(r.values);
                    return (
                      <tr key={r.keyword}>
                        <td><b>{r.keyword}</b></td>
                        {r.values.map((v, i) => (
                          <td key={axis[i]} className="num" style={heatStyle(ch[i])} title={ch[i] === null ? undefined : `${monthLabel(axis[i])}: ${formatPct(ch[i])} wobec poprzedniego miesiąca`}>{formatInt(v)}</td>
                        ))}
                        <td className="num"><Pill tone={TREND_TONE[r.growth.kind]}>{r.growth.kind === "nowa" ? "nowa" : formatPct(r.growth.pct)}</Pill></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="g2 mt-16">
            <Card title="Konkurencja w Google" sub={`Kto najczęściej jest w pierwszej dziesiątce na ${data.serp.length} najpopularniejszych fraz (LiteScrape, ${formatDate(data.checked_at)}).`}>
              <BarList
                ranked
                empty="Brak wyników Google."
                items={leaders.map((l) => ({
                  key: l.domain,
                  label: <a href={`https://${l.domain}`} target="_blank" rel="noreferrer">{l.domain}</a>,
                  sub: `śr. pozycja ${l.avgPos.toFixed(1)}; np. ${l.phrases.slice(0, 3).join(", ")}`,
                  valueText: `${l.count} z ${data.serp.length}`,
                  ratio: l.count / maxLead,
                }))}
              />
            </Card>
            <Card flush title="Konkurencja według ruchu z Google" sub="Domeny widoczne na frazy z badania (DataForSEO). Ruch: szacunek wejść z Google miesięcznie z tych fraz.">
              <div className="tw">
                <table>
                  <thead><tr><th>Domena</th><th className="num">Fraz w Google</th><th className="num">Śr. pozycja</th><th className="num">Ruch / mies.</th></tr></thead>
                  <tbody>
                    {data.competitors.length ? data.competitors.slice(0, 40).map((c) => (
                      <tr key={c.domain}>
                        <td><a href={`https://${c.domain}`} target="_blank" rel="noreferrer"><b>{c.domain}</b></a></td>
                        <td className="num">{formatInt(c.keywords)}</td>
                        <td className="num">{c.avg_position.toFixed(1)}</td>
                        <td className="num"><span title={`${Math.round((c.etv / maxEtv) * 100)}% lidera`}>{formatInt(c.etv)}</span></td>
                      </tr>
                    )) : <tr><td colSpan={4} className="muted">Brak danych o konkurencji.</td></tr>}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {data.serp.length ? (
            <Card flush className="mt-16" title="Pierwsza dziesiątka Google na najpopularniejsze frazy" sub="Stan z dnia badania, Google w Polsce.">
              <div className="tw">
                <table>
                  <thead><tr><th>Fraza</th><th>1-3</th><th>4-10</th></tr></thead>
                  <tbody>
                    {data.serp.map((s) => (
                      <tr key={s.keyword}>
                        <td><b>{s.keyword}</b></td>
                        <td>{s.results.filter((r) => r.pos <= 3).map((r) => r.domain).join(", ") || <span className="muted">-</span>}</td>
                        <td className="small">{s.results.filter((r) => r.pos > 3).map((r) => r.domain).join(", ") || <span className="muted">-</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : null}

          <p className="small muted mt-16">
            Źródło: {data.source}. Trudność od 0 do 100: im więcej, tym trudniej wejść na pierwszą stronę Google. CPC: ile płacą reklamodawcy za kliknięcie w Google Ads.
            {data.notes.length ? ` Uwagi z badania: ${data.notes.join("; ")}.` : ""}
          </p>
        </>
      )}
    </AppShell>
  );
}

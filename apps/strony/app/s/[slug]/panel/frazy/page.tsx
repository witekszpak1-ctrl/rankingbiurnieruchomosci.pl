import { Sparkline } from "@/components/panel/Sparkline";
import { CITIES } from "@/lib/branze/nieruchomosci";
import { difficultyLabel, formatInt, keywordsFor, type KeywordRow } from "@/lib/frazy";
import { buildKnowledge } from "@/lib/knowledge";
import { one, type SearchParams } from "@/lib/page";
import { panelCtx } from "@/lib/panel";
import { listFiles } from "@/lib/store";
import { fold, slugify } from "@/lib/text";

function Rows({ rows, onSite, empty }: { rows: KeywordRow[]; onSite: (p: string) => boolean; empty: string }) {
  if (!rows.length)
    return (
      <tr>
        <td colSpan={5} className="muted">
          {empty}
        </td>
      </tr>
    );
  return rows.map((r) => {
    const d = difficultyLabel(r.difficulty);
    return (
      <tr key={r.keyword}>
        <td>
          <b>{r.keyword}</b>
        </td>
        <td className="vol">{r.volume === null ? <span className="muted">-</span> : <b>{formatInt(r.volume)}</b>}</td>
        <td>{d ? <span className={`chip ${d.chip}`}>{d.label}</span> : <span className="muted">-</span>}</td>
        <td>{r.trend.length > 1 ? <Sparkline values={r.trend} label={`wyszukiwania frazy ${r.keyword} w ostatnich miesiącach`} /> : <span className="muted">-</span>}</td>
        <td>{onSite(r.keyword) ? <span className="chip chip-green">jest</span> : <span className="chip">brak</span>}</td>
      </tr>
    );
  });
}

export default async function Frazy({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SearchParams }) {
  const { site, base, panel, guest } = await panelCtx(params);
  const sp = await searchParams;
  const wanted = one(sp.miasto);
  const city = CITIES.find((c) => slugify(c.name) === wanted) ?? CITIES.find((c) => c.name === site.company.city) ?? CITIES[0];
  const { phrases, questions, hasData, checkedAt } = keywordsFor(city);
  const siteText = fold(buildKnowledge(site, base, (guest ? [] : await listFiles(site.slug))).map((c) => `${c.title} ${c.text}`).join(" \n "));
  const onSite = (p: string) => siteText.includes(fold(p));
  const all = [...phrases, ...questions];
  const covered = all.filter((r) => onSite(r.keyword)).length;
  const volume = all.reduce((sum, r) => sum + (r.volume ?? 0), 0);

  return (
    <>
      <h1>Frazy</h1>
      <p className="desc">Co wpisują w Google klienci szukający biura nieruchomości w wybranym mieście, ile razy w miesiącu i jakie pytania zadają. Przy każdej frazie widać, czy jest już na stronie.</p>

      <form className="city-pick" method="get" action={`${panel}/frazy`}>
        <label htmlFor="miasto">Miasto</label>
        <select id="miasto" name="miasto" defaultValue={slugify(city.name)}>
          {CITIES.map((c) => (
            <option key={c.name} value={slugify(c.name)}>
              {c.name}
            </option>
          ))}
        </select>
        <button className="btn btn-primary btn-sm" type="submit">
          Pokaż
        </button>
      </form>

      {!hasData && (
        <p className="notice">
          Liczby wyszukiwań, trudność i trend dla miasta {city.name} wczytamy z badania fraz w AI Stats (dane z Google). Do tego czasu lista pokazuje frazy i pytania z szablonu branży, bez liczb.
        </p>
      )}

      <div className="tiles">
        <div className="tile">
          <div className="v">{phrases.length}</div>
          <div className="l">Fraz: {city.name}</div>
        </div>
        <div className="tile">
          <div className="v">{hasData ? formatInt(volume) : "-"}</div>
          <div className="l">Wyszukiwań miesięcznie</div>
        </div>
        <div className="tile">
          <div className="v">{covered}</div>
          <div className="l">Już na stronie</div>
        </div>
        <div className="tile">
          <div className="v">{all.length - covered}</div>
          <div className="l">Do dodania</div>
        </div>
      </div>

      <div className="box">
        <h2>Frazy: {city.name}</h2>
        <div className="tw">
          <table className="tbl kw">
            <thead>
              <tr>
                <th>Fraza</th>
                <th className="vol">Wyszukiwań / mies.</th>
                <th>Trudność</th>
                <th>Ostatnie 12 miesięcy</th>
                <th>Na stronie</th>
              </tr>
            </thead>
            <tbody>
              <Rows rows={phrases} onSite={onSite} empty="Brak fraz dla tego miasta." />
            </tbody>
          </table>
        </div>
      </div>

      <div className="box">
        <h2>Pytania, które zadają klienci</h2>
        <p className="hint">Najlepiej odpowiedzieć na nie w artykule na blogu albo w sekcji z pytaniami na stronie.</p>
        <div className="tw">
          <table className="tbl kw">
            <thead>
              <tr>
                <th>Pytanie</th>
                <th className="vol">Wyszukiwań / mies.</th>
                <th>Trudność</th>
                <th>Ostatnie 12 miesięcy</th>
                <th>Na stronie</th>
              </tr>
            </thead>
            <tbody>
              <Rows rows={questions} onSite={onSite} empty="Brak pytań dla tego miasta." />
            </tbody>
          </table>
        </div>
      </div>

      <p className="hint">
        Trudność: od 0 do 100, im więcej, tym trudniej wejść na pierwszą stronę Google.
        {hasData && checkedAt ? ` Dane z Google, stan z ${new Date(checkedAt).toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" })}.` : ""}
      </p>

      <div className="box">
        <h2>Lista do skopiowania</h2>
        <label className="sr-only" htmlFor="frazy-lista">
          Lista fraz
        </label>
        <textarea id="frazy-lista" className="copy" readOnly defaultValue={all.map((r) => (r.volume === null ? r.keyword : `${r.keyword}\t${r.volume}`)).join("\n")} />
      </div>
    </>
  );
}

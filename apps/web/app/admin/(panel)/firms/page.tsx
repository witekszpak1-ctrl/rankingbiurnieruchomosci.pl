import Link from "next/link";

import { FIRM_STATUS_LABELS, Flash, SiteReviewBadge, StatusBadge, when } from "@/components/admin";
import { countFirms, FIRMS_PAGE, listAdminCities, listFirms } from "@/lib/admin-data";
import { FIRM_SORTS, SITE_STAGE_FILTERS, SITE_VERDICT_FILTERS, siteReviewSummary } from "@/lib/site-review";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const STATUSES = Object.keys(FIRM_STATUS_LABELS);
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function FirmsPage({ searchParams }: Props) {
  const params = await searchParams;
  const page = Math.max(0, Number.parseInt(one(params.strona), 10) || 0);
  const filters = {
    status: one(params.status),
    city: one(params.city),
    q: one(params.q),
    site: one(params.przeglad),
    verdict: one(params.ocena),
    sort: one(params.sort),
    page,
  };
  const [firms, cities, total, summary] = await Promise.all([
    listFirms(filters),
    listAdminCities(),
    countFirms(filters),
    siteReviewSummary(),
  ]);
  const pages = Math.max(1, Math.ceil(total / FIRMS_PAGE));
  const query = (over: Record<string, string>) => {
    const all: Record<string, string> = {
      status: filters.status,
      city: filters.city,
      q: filters.q,
      przeglad: filters.site,
      ocena: filters.verdict,
      sort: filters.sort,
      ...over,
    };
    return `/admin/firms?${new URLSearchParams(Object.entries(all).filter(([, v]) => v))}`;
  };
  const link = (p: number) => query({ strona: String(p) });
  // Skróty do przeglądu stron: zawsze od najsłabszych, z zachowaniem miasta i statusu.
  const shortcut = (over: Record<string, string>) => query({ przeglad: "", ocena: "", sort: "ocena", strona: "", ...over });
  return (
    <>
      <h1>Firmy</h1>
      <Flash params={params} />
      <form method="get" className="form-row">
        <div>
          <label htmlFor="status">Status firmy</label>
          <select id="status" name="status" defaultValue={filters.status}>
            <option value="">wszystkie</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {FIRM_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="city">Miasto</label>
          <select id="city" name="city" defaultValue={filters.city}>
            <option value="">wszystkie</option>
            {cities.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="q">Nazwa zawiera</label>
          <input id="q" name="q" defaultValue={filters.q} />
        </div>
        <div>
          <label htmlFor="przeglad">Przegląd strony</label>
          <select id="przeglad" name="przeglad" defaultValue={filters.site}>
            <option value="">wszystkie</option>
            {Object.entries(SITE_STAGE_FILTERS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ocena">Ocena strony</label>
          <select id="ocena" name="ocena" defaultValue={filters.verdict}>
            <option value="">wszystkie</option>
            {Object.entries(SITE_VERDICT_FILTERS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="sort">Kolejność</label>
          <select id="sort" name="sort" defaultValue={filters.sort}>
            {Object.entries(FIRM_SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <button type="submit">Filtruj</button>
      </form>
      {summary && summary.total > 0 && (
        <div className="kpis compact">
          <Link className="kpi" href={shortcut({ ocena: "slabe" })}>
            <b>{(summary.verdicts.replace ?? 0) + (summary.verdicts.broken ?? 0)}</b>
            <span>stron do wymiany albo niedziałających</span>
          </Link>
          <Link className="kpi" href={shortcut({ ocena: "improve" })}>
            <b>{summary.verdicts.improve ?? 0}</b>
            <span>stron do poprawy</span>
          </Link>
          <Link className="kpi" href={shortcut({ ocena: "good" })}>
            <b>{summary.verdicts.good ?? 0}</b>
            <span>dobrych stron</span>
          </Link>
          <Link className="kpi" href={shortcut({ przeglad: "shot", sort: "przeglad" })}>
            <b>{summary.stages.shot ?? 0}</b>
            <span>czeka na ocenę</span>
          </Link>
          <Link className="kpi" href={shortcut({ przeglad: "selected" })}>
            <b>{summary.stages.selected ?? 0}</b>
            <span>wybranych do nowej strony</span>
          </Link>
          <Link className="kpi" href={shortcut({ przeglad: "offered" })}>
            <b>{summary.stages.offered ?? 0}</b>
            <span>ofert wysłanych</span>
          </Link>
        </div>
      )}
      <p className="note">
        {total} firm, strona {page + 1} z {pages} (po {FIRMS_PAGE}). Wszystkie znalezione strony, także jeszcze niesprawdzone,
        są w zakładce <Link href="/admin/sites">Znalezione strony</Link>. Kolumna „Strona firmy” to przegląd wyglądu
        strony (czy warto zaproponować nową): ocena 1-10, im niższa, tym słabsza strona.
      </p>
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>Firma</th>
              <th>Miasto</th>
              <th>Wpis</th>
              <th>Strona firmy</th>
              <th>Domena</th>
              <th className="num">Wynik weryfikacji</th>
              <th>Opis</th>
              <th>Dodana</th>
              <th>Ostatnia aktualizacja</th>
              <th className="num">Ceny</th>
            </tr>
          </thead>
          <tbody>
            {firms.map((f) => (
              <tr key={f.id}>
                <td>
                  <Link href={`/admin/firms/${f.id}`}>{f.name}</Link>
                  <div className="note mono">{f.host ?? ""}</div>
                </td>
                <td>{f.city}</td>
                <td>
                  <StatusBadge status={f.status} />
                </td>
                <td>
                  <SiteReviewBadge stage={f.siteStage} verdict={f.siteVerdict} score={f.siteScore} />
                </td>
                <td>
                  <StatusBadge status={f.domainStatus} />
                </td>
                <td className="num">{f.score ?? "-"}</td>
                <td>{f.hasDescription ? <span className="badge ok">jest</span> : <span className="badge warn">brak</span>}</td>
                <td className="nowrap">{when(f.createdAt)}</td>
                <td className="nowrap">{when(f.updatedAt)}</td>
                <td className="num">{f.prices}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <p className="pager">
          {page > 0 && (
            <Link className="btn" href={link(page - 1)}>
              Poprzednia strona
            </Link>
          )}
          {page + 1 < pages && (
            <Link className="btn" href={link(page + 1)}>
              Następna strona
            </Link>
          )}
        </p>
      )}
    </>
  );
}

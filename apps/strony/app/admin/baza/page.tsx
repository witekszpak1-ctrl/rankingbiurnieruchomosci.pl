import { OpHead } from "@/components/admin/parts";
import { loadBaza, type ProspectStatus } from "@/lib/baza";
import { siteUrl } from "@/lib/config";
import { katalogReady, type SiteKind } from "@/lib/katalog";
import { one, type SearchParams } from "@/lib/page";
import { requireOperator } from "@/lib/panel";
import { getAnalysis } from "@/lib/store";
import { siteVerdict, VERDICT_LABEL } from "@/lib/analiza/findings";
import { formatDate } from "@/lib/text";
import { genPill, statusPill } from "../pills";

export const dynamic = "force-dynamic";

const PER_PAGE = 100;
const STATUSES: { id: ProspectStatus | "wszystkie"; label: string }[] = [
  { id: "wszystkie", label: "Wszystkie" },
  { id: "nowa", label: "Nowe" },
  { id: "analiza", label: "Po analizie" },
  { id: "strona", label: "Ze stroną" },
  { id: "pominieta", label: "Pominięte" },
];

const SITES: { id: SiteKind | ""; label: string }[] = [
  { id: "", label: "Każda strona" },
  { id: "potwierdzona", label: "Ze stroną" },
  { id: "niepewna", label: "Strona niepewna" },
  { id: "brak", label: "Bez strony" },
];

const INFO: Record<string, (sp: Record<string, string | null>) => string> = {
  import: (sp) => `Pobrano z rankingu. Nowych firm: ${sp.nowe ?? 0}, razem w bazie: ${sp.razem ?? 0}.`,
  "brak-bazy": () => "Brak połączenia z bazą rankingu (zmienna KATALOG_DATABASE_URL na serwerze).",
  "blad-importu": () => "Nie udało się pobrać firm z rankingu. Szczegóły w logach serwera.",
  analizy: (sp) => `Ruszyły analizy: ${sp.ile ?? 0}. Robią się po kolei, odśwież stronę za kilka minut.`,
  strona: () => "Robimy nową stronę. Firma nie dostaje maila, link do strony pojawi się w tabeli.",
  odmowa: (sp) => sp.powod ?? "Nie da się teraz zrobić strony.",
  "bez-analizy": () => "Najpierw zrób analizę strony tej firmy.",
  "bez-maila": () => "Ta firma nie ma adresu e-mail w rankingu.",
  zapisano: () => "Zapisano.",
  nic: () => "Zaznacz przynajmniej jedną firmę.",
};

/** Baza firm z rankingu biur nieruchomości: strony i maile do analizy i do zrobienia nowych stron. */
export default async function AdminBaza({ searchParams }: { searchParams: SearchParams }) {
  await requireOperator();
  const sp = await searchParams;
  const status = (one(sp.status) ?? "wszystkie") as ProspectStatus | "wszystkie";
  const city = one(sp.miasto) ?? "";
  const siteF = (SITES.find((x) => x.id === one(sp.strona))?.id ?? "") as SiteKind | "";
  const q = (one(sp.q) ?? "").trim().toLowerCase();
  const page = Math.max(1, Number(one(sp.s)) || 1);
  const info = one(sp.info);

  const baza = await loadBaza();
  const siteCounts = Object.fromEntries(SITES.map((x) => [x.id, x.id ? baza.items.filter((p) => p.site === x.id).length : baza.items.length]));
  const counts = Object.fromEntries(STATUSES.map((s) => [s.id, s.id === "wszystkie" ? baza.items.length : baza.items.filter((p) => p.status === s.id).length]));
  const cities = [...new Set(baza.items.map((p) => p.city).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pl"));
  const filtered = baza.items.filter(
    (p) =>
      (status === "wszystkie" || p.status === status) &&
      (!city || p.city === city) &&
      (!siteF || p.site === siteF) &&
      (!q || p.name.toLowerCase().includes(q) || (p.host ?? "").includes(q) || (p.email ?? "").includes(q)),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const rows = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const analyses = new Map((await Promise.all(rows.filter((p) => p.analysisId).map((p) => getAnalysis(p.analysisId!)))).filter(Boolean).map((a) => [a!.id, a!]));
  const qs = (patch: Record<string, string>) => {
    const u = new URLSearchParams({ ...(status !== "wszystkie" ? { status } : {}), ...(city ? { miasto: city } : {}), ...(siteF ? { strona: siteF } : {}), ...(q ? { q } : {}), ...patch });
    return `/admin/baza?${u.toString()}`;
  };
  const back = qs(page > 1 ? { s: String(page) } : {});
  const spInfo = Object.fromEntries(["nowe", "razem", "ile", "powod"].map((k) => [k, one(sp[k])]));

  return (
    <>
      <OpHead
        title={`Baza firm z rankingu (${baza.items.length})`}
        desc={`Biura nieruchomości z rankingbiurnieruchomosci.pl (jedna pozycja na firmę), ze stroną albo bez, z adresem e-mail. Zaznacz firmy ze stroną i zrób analizę, potem nową stronę. Nic stąd nie wysyła maili do firm.${baza.importedAt ? ` Ostatni import: ${formatDate(new Date(baza.importedAt))}.` : ""}`}
      >
        <form action="/api/admin/baza" method="post">
          <input type="hidden" name="back" value="/admin/baza" />
          <button className="ui-btn" type="submit" name="action" value="import" disabled={!katalogReady()} title={katalogReady() ? "" : "Brak KATALOG_DATABASE_URL na serwerze"}>
            Pobierz z rankingu
          </button>
        </form>
      </OpHead>

      {info && INFO[info] && <p className={`ui-msg ${info.startsWith("b") || info === "odmowa" ? "ui-msg-err" : "ui-msg-ok"}`} style={{ marginBottom: 14 }}>{INFO[info](spInfo)}</p>}
      {!katalogReady() && (
        <p className="ui-msg ui-msg-err" style={{ marginBottom: 14 }}>
          Serwer nie ma jeszcze połączenia z bazą rankingu (zmienna KATALOG_DATABASE_URL), więc przycisk importu jest wyłączony.
        </p>
      )}

      <div className="op-card" style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          {STATUSES.map((s) => (
            <a key={s.id} className={s.id === status ? "ui-btn" : "ui-btn-o"} href={qs(s.id === "wszystkie" ? {} : { status: s.id })}>
              {s.label} ({counts[s.id]})
            </a>
          ))}
        </div>
        <form method="get" action="/admin/baza" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {status !== "wszystkie" && <input type="hidden" name="status" value={status} />}
          <select name="miasto" defaultValue={city}>
            <option value="">Wszystkie miasta</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select name="strona" defaultValue={siteF}>
            {SITES.map((x) => (
              <option key={x.id} value={x.id}>
                {x.label} ({siteCounts[x.id]})
              </option>
            ))}
          </select>
          <input name="q" defaultValue={q} placeholder="Nazwa, domena albo e-mail" />
          <button className="ui-btn-o" type="submit">
            Filtruj
          </button>
        </form>
      </div>

      <form action="/api/admin/baza" method="post">
        <input type="hidden" name="back" value={back} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          <button className="ui-btn" type="submit" name="action" value="analizuj">
            Analizuj zaznaczone (max 25)
          </button>
          <button className="ui-btn-o" type="submit" name="action" value="pomin">
            Pomiń zaznaczone
          </button>
          <button className="ui-btn-o" type="submit" name="action" value="przywroc">
            Przywróć zaznaczone
          </button>
          <span className="ui-small" style={{ alignSelf: "center" }}>
            Pokazano {rows.length} z {filtered.length}
          </span>
        </div>
        <div className="op-card op-flush">
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th aria-label="Zaznacz" />
                  <th>Firma</th>
                  <th>Strona</th>
                  <th>E-mail</th>
                  <th>Analiza</th>
                  <th>Nowa strona</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const a = p.analysisId ? analyses.get(p.analysisId) : undefined;
                  return (
                    <tr key={p.brandId} style={p.status === "pominieta" ? { opacity: 0.55 } : undefined}>
                      <td>
                        <input type="checkbox" name="id" value={p.brandId} aria-label={`Zaznacz ${p.name}`} />
                      </td>
                      <td>
                        <b>{p.name}</b>
                        <div className="ui-small">
                          {p.city}
                          {p.rankingUrl && (
                            <>
                              {" · "}
                              <a href={p.rankingUrl} target="_blank" rel="noopener">
                                w rankingu
                              </a>
                            </>
                          )}
                        </div>
                      </td>
                      <td>
                        {p.url ? (
                          <>
                            <a href={p.url} target="_blank" rel="noopener nofollow">
                              {p.host}
                            </a>
                            {p.site === "niepewna" && <div className="ui-small ui-muted">niepotwierdzona</div>}
                          </>
                        ) : (
                          <span className="ui-muted">bez strony</span>
                        )}
                      </td>
                      <td className="ui-small">{p.email ?? <span className="ui-muted">brak</span>}</td>
                      <td>
                        {a ? (
                          <>
                            {statusPill(a.status)}
                            <div className="ui-small" style={{ marginTop: 4 }}>
                              <a href={`/analiza/${a.id}`} target="_blank" rel="noopener">
                                raport
                              </a>
                              {a.report && ` · telefon ${a.report.speed.mobile?.performance ?? "-"}/100`}
                            </div>
                            {(() => {
                              const v = a.report ? siteVerdict(a.report) : null;
                              if (!v) return null;
                              const color = v.level === "stara" ? "#b42318" : v.level === "do-odswiezenia" ? "#b54708" : "#067647";
                              return (
                                <div className="ui-small" style={{ marginTop: 2, color }} title={v.reasons.join("; ") || "bez uwag"}>
                                  strona: {VERDICT_LABEL[v.level]}
                                  {v.reasons.length > 0 && <span className="ui-muted"> ({v.reasons.join("; ")})</span>}
                                </div>
                              );
                            })()}
                          </>
                        ) : (
                          <span className="ui-muted">-</span>
                        )}
                      </td>
                      <td>
                        {a && a.gen.status !== "brak" ? (
                          <>
                            {genPill(a.gen.status)}
                            {a.gen.slug && (
                              <div className="ui-small" style={{ marginTop: 4 }}>
                                <a href={siteUrl("", a.gen.slug)} target="_blank" rel="noopener">
                                  zobacz stronę
                                </a>
                              </div>
                            )}
                            {a.gen.status === "blad" && (
                              <button className="ui-link" type="submit" name="action" value={`strona:${p.brandId}`}>
                                spróbuj ponownie
                              </button>
                            )}
                          </>
                        ) : a?.status === "gotowa" ? (
                          <button className="ui-btn-o" type="submit" name="action" value={`strona:${p.brandId}`} disabled={!p.email}>
                            Zrób stronę
                          </button>
                        ) : (
                          <span className="ui-muted">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {!rows.length && (
                  <tr>
                    <td colSpan={6} className="ui-muted">
                      {baza.items.length ? "Brak firm dla tych filtrów." : "Baza jest pusta. Kliknij „Pobierz z rankingu”."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </form>
      {pages > 1 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <a key={n} className={n === page ? "ui-btn" : "ui-btn-o"} href={qs(n > 1 ? { s: String(n) } : {})}>
              {n}
            </a>
          ))}
        </div>
      )}
    </>
  );
}

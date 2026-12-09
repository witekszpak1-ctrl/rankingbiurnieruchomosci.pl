import BazaWTle from "@/components/admin/BazaWTle";
import { OpHead } from "@/components/admin/parts";
import { loadBaza, type ProspectStatus } from "@/lib/baza";
import { siteUrl } from "@/lib/config";
import { katalogReady, type SiteKind } from "@/lib/katalog";
import { one, type SearchParams } from "@/lib/page";
import { requireOperator } from "@/lib/panel";
import { getAnalysis } from "@/lib/store";
import { siteVerdict } from "@/lib/analiza/findings";
import { CRITERIA, CRITERION_LABEL, SCORE_HEX, SCORE_WORD, scoreReport, scoreSite, MOBILE_REDO_BELOW, type Scores } from "@/lib/analiza/oceny";
import { formatDate } from "@/lib/text";
import { genPill, statusPill } from "../pills";
import { DESIGN_LABEL, loadRatings, toRedo, type DesignRating } from "@/lib/wyglad";
import { ensureBulkRunning, loadQueue, type QuickAnalysis } from "@/lib/baza-analiza";

export const dynamic = "force-dynamic";

const PER_PAGE = 100;
const STATUSES: { id: ProspectStatus | "wszystkie"; label: string }[] = [
  { id: "wszystkie", label: "Wszystkie" },
  { id: "nowa", label: "Nowe" },
  { id: "analiza", label: "Po analizie" },
  { id: "strona", label: "Z nową stroną" },
  { id: "pominieta", label: "Pominięte" },
];

const SITES: { id: SiteKind | ""; label: string }[] = [
  { id: "", label: "Każda strona" },
  { id: "potwierdzona", label: "Strona potwierdzona" },
  { id: "niepewna", label: "Strona do sprawdzenia" },
  { id: "brak", label: "Bez strony" },
];

const LOOKS = [
  { id: "", label: "Każdy wygląd" },
  { id: "przerobka", label: "Do przeróbki (wygląd 1-2 albo telefon poniżej 70)" },
  { id: "ocenione", label: "Ocenione" },
  { id: "nieocenione", label: "Bez oceny wyglądu" },
] as const;
type Look = DesignRating & { src: "zrzut" | "analiza" };
const SCORE_COLOR = ["", "#b42318", "#b54708", "#667085", "#067647", "#067647"];

const INFO: Record<string, (sp: Record<string, string | null>) => string> = {
  import: (sp) => `Pobrano z rankingu. Nowych firm: ${sp.nowe ?? 0}, razem w bazie: ${sp.razem ?? 0}.`,
  "brak-bazy": () => "Brak połączenia z bazą rankingu (zmienna KATALOG_DATABASE_URL na serwerze).",
  "blad-importu": () => "Nie udało się pobrać firm z rankingu. Szczegóły w logach serwera.",
  analizy: (sp) => `Ruszyły analizy: ${sp.ile ?? 0}. Robią się po kolei, odśwież stronę za kilka minut.`,
  strona: () => "Robimy nową stronę. Firma nie dostaje maila, link do strony pojawi się w tabeli.",
  odmowa: (sp) => sp.powod ?? "Nie da się teraz zrobić strony.",
  "bez-analizy": () => "Najpierw zrób analizę strony tej firmy.",
  "analiza-strona": () => "Robimy pełną analizę, a zaraz po niej nową stronę. Odśwież listę za kilka minut.",
  "bez-maila": () => "Ta firma nie ma adresu e-mail w rankingu.",
  zapisano: () => "Zapisano.",
  wszystkie: () => "Ruszyła analiza wszystkich stron (szybkość, SEO, wiek strony). Idzie w tle, wyniki dochodzą w tabeli.",
  zatrzymano: () => "Analiza wszystkich stron zatrzymana. Można ją wznowić tym samym przyciskiem.",
  nic: () => "Zaznacz przynajmniej jedną firmę.",
  strony: (sp) => `Zlecone strony: ${sp.ile ?? 0}. Robią się po kolei w tle (gdzie nie było analizy, najpierw analiza z oceną wyglądu). Postęp w zakładce Produkcja.${sp.powod ? ` Pominięte: ${sp.powod}.` : ""}`,
};

/** Baza firm z rankingu biur nieruchomości: strony i maile do analizy i do zrobienia nowych stron. */
export default async function AdminBaza({ searchParams }: { searchParams: SearchParams }) {
  await requireOperator();
  const sp = await searchParams;
  const status = (one(sp.status) ?? "wszystkie") as ProspectStatus | "wszystkie";
  const city = one(sp.miasto) ?? "";
  const siteF = (SITES.find((x) => x.id === one(sp.strona))?.id ?? "") as SiteKind | "";
  const q = (one(sp.q) ?? "").trim().toLowerCase();
  // Domyślnie tylko firmy z mailem: bez maila nie wyślemy oferty.
  const mailF = one(sp.mail) === "bez" ? "bez" : one(sp.mail) === "wszystkie" ? "wszystkie" : "";
  const page = Math.max(1, Number(one(sp.s)) || 1);
  const info = one(sp.info);
  const look = (LOOKS.find((x) => x.id === one(sp.wyglad))?.id ?? "") as (typeof LOOKS)[number]["id"];
  const ratings = await loadRatings();
  const queue0 = await loadQueue();
  const queue = { ...queue0, active: queue0.active && !!queue0.manual };
  if (queue0.active) ensureBulkRunning();
  const sort = one(sp.sort) === "najgorsze" ? "najgorsze" : "";
  // Wygląd: ocena ze zrzutu (plik wyglad.json, robiona osobno, bez analizy) albo ocena AI z analizy strony.
  const rating = (p: { host: string | null; quick?: QuickAnalysis }): Look | undefined => {
    const r = p.host ? ratings[p.host.toLowerCase()] : undefined;
    if (r) return { ...r, src: "zrzut" };
    const d = p.quick?.design;
    return d && d >= 1 && d <= 5 ? { score: d as Look["score"], note: "", ratedAt: p.quick!.checkedAt, src: "analiza" } : undefined;
  };

  const baza = await loadBaza();
  const counts = Object.fromEntries(STATUSES.map((s) => [s.id, s.id === "wszystkie" ? baza.items.length : baza.items.filter((p) => p.status === s.id).length]));
  const cities = [...new Set(baza.items.map((p) => p.city).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pl"));
  const filtered = baza.items.filter(
    (p) =>
      (status === "wszystkie" || p.status === status) &&
      (!city || p.city === city) &&
      (!siteF || p.site === siteF) &&
      (mailF === "wszystkie" || (mailF === "bez" ? !p.email : !!p.email)) &&
      (!q || p.name.toLowerCase().includes(q) || (p.host ?? "").includes(q) || (p.email ?? "").includes(q)) &&
      (!look || (look === "przerobka" ? toRedo(rating(p)) || (p.quick?.mobile != null && p.quick.mobile < MOBILE_REDO_BELOW) : look === "ocenione" ? !!rating(p) : !!p.host && !rating(p))),
  );
  // Ocenione najgorzej na górze, żeby od razu widać było strony do przeróbki.
  if (look === "przerobka" || look === "ocenione") filtered.sort((a, b) => (rating(a)?.score ?? 9) - (rating(b)?.score ?? 9));
  // Najgorsze najpierw: wygląd (1-5), wiek strony i szybkość na telefonie razem. Bez danych trafiają na koniec.
  const badness = (p: { host: string | null; quick?: QuickAnalysis }) => {
    const r = rating(p);
    const qa = p.quick;
    if (!r && !qa) return -1;
    const o = scoreSite({ design: r?.score ?? qa?.design, mobile: qa?.mobile, desktop: qa?.desktop, seo: qa?.seo, viewport: qa?.viewport, https: qa?.https, verdict: qa?.verdict }).ogolna;
    return o == null ? -1 : 6 - o;
  };
  if (sort === "najgorsze") filtered.sort((a, b) => badness(b) - badness(a));
  const withMail = baza.items.filter((p) => p.email).length;
  const withSite = baza.items.filter((p) => p.url && p.host && p.status !== "pominieta").length;
  const analysed = baza.items.filter((p) => p.quick).length;
  const redoCount = baza.items.filter((p) => toRedo(rating(p)) || (p.quick?.mobile != null && p.quick.mobile < MOBILE_REDO_BELOW)).length;
  const ratedCount = baza.items.filter((p) => rating(p)).length;
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const rows = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const analyses = new Map((await Promise.all(rows.filter((p) => p.analysisId).map((p) => getAnalysis(p.analysisId!)))).filter(Boolean).map((a) => [a!.id, a!]));
  const qs = (patch: Record<string, string>) => {
    const u = new URLSearchParams({ ...(status !== "wszystkie" ? { status } : {}), ...(city ? { miasto: city } : {}), ...(siteF ? { strona: siteF } : {}), ...(mailF ? { mail: mailF } : {}), ...(q ? { q } : {}), ...(look ? { wyglad: look } : {}), ...(sort ? { sort } : {}), ...patch });
    return `/admin/baza?${u.toString()}`;
  };
  const back = qs(page > 1 ? { s: String(page) } : {});
  const spInfo = Object.fromEntries(["nowe", "razem", "ile", "powod"].map((k) => [k, one(sp[k])]));

  const infoTexts = Object.fromEntries(Object.entries(INFO).map(([k, f]) => [k, f({})]));
  return (
    <>
      <BazaWTle messages={infoTexts} />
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
          <select name="mail" defaultValue={mailF}>
            <option value="">Z mailem ({withMail})</option>
            <option value="bez">Bez maila ({baza.items.length - withMail})</option>
            <option value="wszystkie">Z mailem i bez</option>
          </select>
          <select name="wyglad" defaultValue={look}>
            {LOOKS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.label}
                {x.id === "przerobka" ? ` (${redoCount})` : x.id === "ocenione" ? ` (${ratedCount})` : ""}
              </option>
            ))}
          </select>
          <select name="sort" defaultValue={sort}>
            <option value="">Kolejność: miasto i nazwa</option>
            <option value="najgorsze">Najgorsze strony najpierw</option>
          </select>
          <input name="q" defaultValue={q} placeholder="Nazwa, domena albo e-mail" />
          <button className="ui-btn-o" type="submit">
            Filtruj
          </button>
        </form>
      </div>

      <form action="/api/admin/baza" method="post" className="op-card" style={{ marginBottom: 14, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <input type="hidden" name="back" value={back} />
        <div style={{ flex: "1 1 320px" }}>
          <b>Analiza wszystkich stron</b>
          <div className="ui-small">
            Przeanalizowane: {analysed} z {withSite} stron
            {queue.active ? ` · trwa (w tej rundzie ${queue.done}, nieudane ${queue.failed})` : ""}. Szybkość (telefon i komputer), SEO, dostępność, wiek strony i główne problemy. Najpierw firmy z mailem, potem pozostałe (szukamy maila na ich stronie). Bez płatnych zapytań do Google.
          </div>
        </div>
        {queue.active ? (
          <button className="ui-btn-o" type="submit" name="action" value="zatrzymaj">
            Zatrzymaj
          </button>
        ) : (
          <button className="ui-btn" type="submit" name="action" value="wszystkie" disabled={analysed >= withSite}>
            {analysed ? "Analizuj pozostałe" : "Analizuj wszystkie"}
          </button>
        )}
      </form>

      <form action="/api/admin/baza" method="post">
        <input type="hidden" name="back" value={back} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          <button className="ui-btn" type="submit" name="action" value="analizuj">
            Analizuj zaznaczone (max 25)
          </button>
          <button className="ui-btn" type="submit" name="action" value="strony" title="Dla zaznaczonych firm z mailem: gdzie nie ma analizy, najpierw analiza (z oceną wyglądu), potem strona. Po kolei w tle.">
            Zrób stronę dla zaznaczonych (max 10)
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
                  <th>Wygląd</th>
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
                          </>
                        ) : (
                          <span className="ui-muted">bez strony</span>
                        )}
                      </td>
                      <td style={{ minWidth: 190 }}>
                        {(() => {
                          const full = a?.report?.design;
                          const r = rating(p) ?? (full ? { score: full.score, note: "", ratedAt: full.checkedAt, src: "analiza" as const } : undefined);
                          if (!r) return <span className="ui-muted ui-small">{p.host ? (p.quick || a?.report ? "bez oceny (analiza nie oceniła wyglądu)" : "bez oceny - kliknij Analizuj") : "-"}</span>;
                          return (
                            <>
                              {r.src === "zrzut" && (
                                <a href={`/api/admin/wyglad/${p.host}.jpg`} target="_blank" rel="noopener">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={`/api/admin/wyglad/${p.host}.jpg`} alt={`Zrzut ${p.host}`} loading="lazy" style={{ width: 180, height: 112, objectFit: "cover", objectPosition: "top", borderRadius: 6, border: "1px solid #e4e7ec", display: "block" }} />
                                </a>
                              )}
                              <div className="ui-small" style={{ marginTop: 4, color: SCORE_COLOR[r.score], fontWeight: 600 }}>
                                {r.score}/5 · {DESIGN_LABEL[r.score]}
                              </div>
                              <div className="ui-small ui-muted">
                                {r.src === "zrzut" ? (p.quick || a?.report ? "ocena ze zrzutu" : "ocena tylko ze zrzutu, bez analizy") : "ocena AI z analizy"}
                              </div>
                              {r.note && <div className="ui-small ui-muted">{r.note}</div>}
                            </>
                          );
                        })()}
                      </td>
                      <td className="ui-small">
                        {p.email ?? <span className="ui-muted">brak</span>}
                        {p.emailFrom === "strona" && <div className="ui-muted">ze strony</div>}
                      </td>
                      <td>
                        {a ? (
                          <>
                            {statusPill(a.status)}
                            <div className="ui-small" style={{ marginTop: 4 }}>
                              <a href={`/analiza/${a.id}`} target="_blank" rel="noopener" style={{ fontWeight: 600 }}>
                                Otwórz analizę
                              </a>
                              {a.report && ` · telefon ${a.report.speed.mobile?.performance ?? "-"}/100`}
                            </div>
                            {a.status === "blad" && (
                              <button className="ui-link ui-small" type="submit" name="action" value={`analizuj:${p.brandId}`}>
                                analizuj ponownie
                              </button>
                            )}
                            {a.report && <ScoresCell s={scoreReport(a.report, rating(p)?.score ?? a.report.design?.score)} reasons={siteVerdict(a.report)?.reasons ?? []} />}
                          </>
                        ) : p.quick ? (
                          <>
                            <QuickCell q={p.quick} design={rating(p)?.score ?? p.quick.design ?? undefined} />
                            {p.url && (
                              <button className="ui-link ui-small" type="submit" name="action" value={`analizuj:${p.brandId}`}>
                                pełna analiza z raportem
                              </button>
                            )}
                          </>
                        ) : p.url ? (
                          <>
                            <div className="ui-small ui-muted" style={{ marginBottom: 4 }}>Brak analizy (szybkość, SEO, wiek strony)</div>
                            <button className="ui-btn-o" type="submit" name="action" value={`analizuj:${p.brandId}`}>
                              Analizuj
                            </button>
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
                        ) : p.status === "strona" && a && (a.status === "czeka" || a.status === "trwa") ? (
                          <>
                            <span className="ui-pill ui-pill-info">w produkcji: analiza</span>
                            <div className="ui-small" style={{ marginTop: 4 }}>
                              <a href="/admin/produkcja">status</a>
                            </div>
                          </>
                        ) : a?.status === "gotowa" || ((!a || a.status === "blad") && p.url) ? (
                          <button className="ui-btn-o" type="submit" name="action" value={`strona:${p.brandId}`} disabled={!p.email} title={a?.status === "gotowa" ? undefined : "Najpierw zrobimy pełną analizę, potem od razu stronę (kilka minut)"}>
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
                    <td colSpan={7} className="ui-muted">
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

const scoreColor = (v: number | null) => (v == null ? "#667085" : v < 50 ? "#b42318" : v < 90 ? "#b54708" : "#067647");

/** Skrót analizy hurtowej w tabeli bazy. */
function QuickCell({ q, design }: { q: QuickAnalysis; design?: number }) {
  if (q.error && q.mobile == null) return <span className="ui-small" style={{ color: "#b42318" }}>nie otwiera się: {q.error}</span>;
  const v = q.verdict;
  return (
    <div className="ui-small" style={{ minWidth: 200 }}>
      <div>
        telefon <b style={{ color: scoreColor(q.mobile) }}>{q.mobile ?? "-"}</b> · komputer <b style={{ color: scoreColor(q.desktop) }}>{q.desktop ?? "-"}</b> · SEO{" "}
        <b style={{ color: scoreColor(q.seo) }}>{q.seo ?? "-"}</b>
      </div>
      {q.lcpMs != null && <div className="ui-muted">ładowanie na telefonie: {(q.lcpMs / 1000).toFixed(1)} s</div>}
      <ScoresCell s={scoreSite({ design, mobile: q.mobile, desktop: q.desktop, seo: q.seo, viewport: q.viewport, https: q.https, verdict: v })} reasons={v?.reasons ?? []} />
      {q.bad.length > 0 && <div style={{ color: "#b42318" }}>{q.bad.slice(0, 4).join(" · ")}</div>}
    </div>
  );
}

/** Oceny 1-5: ogólna duża, pod nią każde kryterium. Kryteria bez danych pomijamy. */
function ScoresCell({ s, reasons }: { s: Scores; reasons: string[] }) {
  return (
    <div className="ui-small" style={{ marginTop: 4 }}>
      {s.redo.length > 0 && (
        <div style={{ display: "inline-block", marginBottom: 3, padding: "2px 8px", borderRadius: 6, background: "#b42318", color: "#fff", fontWeight: 700 }} title={s.redo.join("; ")}>
          DO PRZERÓBKI: {s.redo.join("; ")}
        </div>
      )}
      {s.ogolna != null && (
        <div style={{ fontSize: 15, fontWeight: 700, color: SCORE_HEX[s.ogolna] }}>
          Ocena {s.ogolna}/5 <span style={{ fontWeight: 500 }}>· {SCORE_WORD[s.ogolna]}</span>
        </div>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 3 }}>
        {CRITERIA.map((c) => {
          const v = s[c];
          if (v == null) return c === "wyglad" ? <span key={c} className="ui-muted">Wygląd: bez oceny</span> : null;
          return (
            <span key={c} style={{ padding: "1px 7px", borderRadius: 99, background: `${SCORE_HEX[v]}14`, color: SCORE_HEX[v], fontWeight: 600 }}>
              {CRITERION_LABEL[c]} {v}
            </span>
          );
        })}
      </div>
      {reasons.length > 0 && <div className="ui-muted" style={{ marginTop: 3 }}>{reasons.join("; ")}</div>}
    </div>
  );
}

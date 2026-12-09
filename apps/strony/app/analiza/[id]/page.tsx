import type { Metadata } from "next";
import { CRITERIA, CRITERION_LABEL, SCORE_HEX, SCORE_WORD, scoreReport } from "@/lib/analiza/oceny";
import { OPERATOR } from "@/lib/operator";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { NowaStronaTop } from "@/components/analiza/NowaStronaTop";
import { measureNewSite, needsMeasure, pageOrigin } from "@/lib/nowa-szybkosc";
import { demoHash, demoNeedsMeasure, demoSpeed, measureDemo } from "@/lib/demo-szybkosc";
import { demoFor, summarize } from "@/lib/stara-strona";
import { Arrow, Check, Doc, Gauge, Globe, Mail, Phone, Spark } from "@/components/Icons";
import AutoRefresh from "@/components/ui/AutoRefresh";
import ConsentAll from "@/components/ui/ConsentAll";
import ShotsPicker from "@/components/ui/ShotsPicker";
import { Em, Shell } from "@/components/ui/Shell";
import { tipInfo } from "@/lib/analiza/findings";
import { headingSkips } from "@/lib/analiza/parse";
import type { Finding, FindingArea, FindingLevel, Report, SpeedResult } from "@/lib/analiza/types";
import { pendingEmail, sessionEmail } from "@/lib/auth";
import { mailPreview, siteUrl } from "@/lib/config";
import { STALE_ANALYSIS_MS, STALE_GENERATION_MS } from "@/lib/jobs";
import { PLANS, RATY, READY_IN } from "@/lib/landing";
import { lastTestCode } from "@/lib/mail";
import { one, type SearchParams } from "@/lib/page";
import { getAnalysis } from "@/lib/store";
import { formatDate, maskEmail, plural } from "@/lib/text";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Analiza strony",
  robots: { index: false, follow: false },
};

const AREAS: { id: FindingArea; label: string; Icon: typeof Gauge }[] = [
  { id: "szybkosc", label: "Szybkość", Icon: Gauge },
  { id: "telefon", label: "Telefon", Icon: Phone },
  { id: "kontakt", label: "Kontakt", Icon: Mail },
  { id: "google", label: "Google", Icon: Globe },
  { id: "ai", label: "Widoczność w AI", Icon: Spark },
  { id: "tresc", label: "Treść", Icon: Doc },
];

const LEVELS: Record<FindingLevel, { label: string; rank: number }> = {
  zle: { label: "Ważne", rank: 0 },
  uwaga: { label: "Do poprawy", rank: 1 },
  ok: { label: "W porządku", rank: 2 },
};

/** Najgorszy poziom w obszarze: kolor kropki przy nazwie obszaru w podsumowaniu. */
function worst(items: Finding[]): FindingLevel {
  return items.reduce<FindingLevel>((w, f) => (LEVELS[f.level].rank < LEVELS[w].rank ? f.level : w), "ok");
}

const ANALYSIS_STEPS = ["Pobieramy stronę", "Sprawdzamy widoczność w Google i AI", "Mierzymy szybkość w Google PageSpeed", "Gotowe"];
const GEN_STEPS = ["Zaczynamy", "Piszemy treść strony", "Składamy stronę i panel", "Gotowe"];

const ERRORS: Record<string, string> = {
  imie: "Wpisz swoje imię.",
  email: "Wpisz poprawny adres e-mail.",
  telefon: "Wpisz numer telefonu, np. 600 100 200.",
  zgoda: "Zaznacz zgodę na wiadomości e-mail, bez niej nie wyślemy kodu ani podglądu.",
  zrzuty: "Zrzuty muszą być obrazkami JPG, PNG albo WEBP, najwyżej 5 sztuk po 4 MB. Dodaj je jeszcze raz.",
  limit: "Za dużo prób w krótkim czasie. Spróbuj ponownie za kilkanaście minut.",
  zly: "Kod się nie zgadza. Sprawdź go i wpisz jeszcze raz.",
  wygasl: "Kod wygasł. Wyślij nowy.",
  brak: "Nie ma aktywnego kodu. Wyślij nowy.",
  sesja: "Minęło za dużo czasu. Wpisz e-mail jeszcze raz.",
};

function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ul className="ui-steps">
      {steps.map((s, i) => (
        <li key={s} className={i < current || (i === current && i === steps.length - 1) ? "is-done" : i === current ? "is-now" : ""}>
          {s}
        </li>
      ))}
    </ul>
  );
}

function Ring({ value, label }: { value: number | null; label: string }) {
  const cls = value == null ? "is-none" : value >= 90 ? "" : value >= 50 ? "is-mid" : "is-bad";
  return (
    <div className="ui-score">
      <div className={`ui-ring ${cls}`} style={{ ["--v" as string]: value ?? 0 }}>
        <b>{value ?? "-"}</b>
      </div>
      <span>{label}</span>
    </div>
  );
}

function AreaTag({ id }: { id: FindingArea }) {
  const area = AREAS.find((x) => x.id === id) ?? AREAS[0];
  return (
    <span className="ui-rep-area">
      <area.Icon />
      {area.label}
    </span>
  );
}

function Issue({ f, n }: { f: Finding; n: number }) {
  return (
    <li className={`ui-rep-issue is-${f.level}`}>
      <div className="ui-rep-issue-top">
        <span className="ui-rep-n" aria-hidden>
          {n}
        </span>
        <span className={`ui-rep-pill is-${f.level}`}>{LEVELS[f.level].label}</span>
        <AreaTag id={f.area} />
      </div>
      <h3>{f.title}</h3>
      <p>{f.text}</p>
    </li>
  );
}

const secs = (ms: number) => `${(ms / 1000).toLocaleString("pl-PL", { maximumFractionDigits: 1 })} s`;
const size = (b: number) => (b >= 1_000_000 ? `${(b / 1_000_000).toLocaleString("pl-PL", { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(b / 1000))} KB`);
const pathOf = (url: string) => {
  try {
    const u = new URL(url);
    return decodeURIComponent(u.pathname + u.search) || "/";
  } catch {
    return url;
  }
};

type Grade = "ok" | "uwaga" | "zle";
const GRADE_LABEL: Record<Grade, string> = { ok: "Dobrze", uwaga: "Do poprawy", zle: "Słabo" };
const grade = (v: number, good: number, poor: number): Grade => (v <= good ? "ok" : v <= poor ? "uwaga" : "zle");

/** Szybkość na telefonie w szczegółach: wskaźniki Google (progi Google) i co najbardziej spowalnia stronę. */
function SpeedDetails({ m, d }: { m: SpeedResult | null; d: SpeedResult | null }) {
  const src = m ?? d;
  if (!src) return null;
  const metrics = [
    src.fcpMs != null && {
      key: "fcp",
      label: "Pierwsza treść",
      value: secs(src.fcpMs),
      g: grade(src.fcpMs, 1800, 3000),
      hint: "Po tylu sekundach na ekranie pojawia się cokolwiek. Dobrze: do 1,8 s.",
    },
    src.lcpMs != null && {
      key: "lcp",
      label: "Główna treść",
      value: secs(src.lcpMs),
      g: grade(src.lcpMs, 2500, 4000),
      hint: "Po tylu sekundach widać najważniejszy element strony. Dobrze: do 2,5 s.",
    },
    src.tbtMs != null && {
      key: "tbt",
      label: "Blokowanie przez skrypty",
      value: `${Math.round(src.tbtMs).toLocaleString("pl-PL")} ms`,
      g: grade(src.tbtMs, 200, 600),
      hint: "Tyle czasu strona nie reaguje na dotyk, bo pracują skrypty. Dobrze: do 200 ms.",
    },
    src.cls != null && {
      key: "cls",
      label: "Przesuwanie się treści",
      value: src.cls.toLocaleString("pl-PL", { maximumFractionDigits: 2 }),
      g: grade(src.cls, 0.1, 0.25),
      hint: "Jak bardzo elementy skaczą podczas ładowania. Dobrze: do 0,1.",
    },
  ].filter((x): x is { key: string; label: string; value: string; g: Grade; hint: string } => Boolean(x));
  const tips = (m?.opportunities?.length ? m.opportunities : d?.opportunities) ?? [];
  if (!metrics.length && !tips.length) return null;
  return (
    <section className="ui-card ui-sec" id="szybkosc">
      <div className="ui-rep-head">
        <h2 className="ui-h2">Szybkość w szczegółach</h2>
        <p className="ui-muted">Pomiar Google PageSpeed {src.strategy === "mobile" ? "na telefonie" : "na komputerze"}, z progami, które stosuje Google.</p>
      </div>
      {metrics.length > 0 && (
        <ul className="ui-rep-metrics">
          {metrics.map((x) => (
            <li key={x.key} className={`is-${x.g}`}>
              <span className="ui-rep-metric-top">
                <span>{x.label}</span>
                <i>{GRADE_LABEL[x.g]}</i>
              </span>
              <b>{x.value}</b>
              <p>{x.hint}</p>
            </li>
          ))}
        </ul>
      )}
      {tips.length > 0 && (
        <>
          <h3 className="ui-rep-sub">Co spowalnia stronę</h3>
          <ol className="ui-rep-tips">
            {tips.map((t) => {
              const info = tipInfo(t.id, t.title);
              return (
                <li key={t.id}>
                  <div>
                    <b>{info.title}</b>
                    {info.text && <p>{info.text}</p>}
                  </div>
                  <span className="ui-rep-save">
                    {t.savingsMs != null && <span>do {secs(t.savingsMs)} szybciej</span>}
                    {t.savingsBytes != null && <span>{size(t.savingsBytes)} mniej</span>}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="ui-small" style={{ marginTop: 10 }}>
            Oszczędności podaje Google dla każdej poprawki osobno, więc nie należy ich sumować.
          </p>
        </>
      )}
    </section>
  );
}

/** Struktura strony: podgląd w Google, nagłówki H1-H3 w kolejności, podstrony i niedziałające linki. */
function Structure({ r }: { r: Report }) {
  const p = r.page;
  if (!p) return null;
  const outline = p.outline ?? [];
  const skipTo = new Set(headingSkips(outline).map((x) => x.to));
  const shown = outline.slice(0, 24);
  const host = (() => {
    try {
      return new URL(p.finalUrl).host;
    } catch {
      return r.domain;
    }
  })();
  const yes = (ok: boolean, label: string) => (
    <span className={ok ? "ui-yes" : "ui-no"} title={label}>
      {ok ? "Jest" : "Brak"}
    </span>
  );
  return (
    <section className="ui-card ui-sec" id="struktura">
      <div className="ui-rep-head">
        <h2 className="ui-h2">Struktura strony</h2>
        <p className="ui-muted">Tak Google widzi Twoją stronę: wynik wyszukiwania, nagłówki i podstrony.</p>
      </div>
      <div className="ui-rep-struct">
        <div>
          <h3 className="ui-rep-sub">Podgląd w wynikach Google</h3>
          <div className="ui-serp">
            <span className="ui-serp-url">{host}</span>
            <b className="ui-serp-title">{p.title ? (p.title.length > 62 ? `${p.title.slice(0, 60)}…` : p.title) : "(brak tytułu)"}</b>
            <p className="ui-serp-desc">
              {p.description
                ? p.description.length > 158
                  ? `${p.description.slice(0, 155)}…`
                  : p.description
                : "(brak opisu: Google wstawi przypadkowy fragment tekstu ze strony)"}
            </p>
          </div>
          <p className="ui-small" style={{ marginTop: 8 }}>
            Tytuł: {p.title.length} znaków (dobrze 15-65). Opis: {p.description.length} znaków (dobrze 120-155).
          </p>
          {r.subpages.length > 0 && (
            <>
              <h3 className="ui-rep-sub">Podstrony, które sprawdziliśmy</h3>
              <div className="ui-table-wrap">
                <table className="ui-table ui-rep-table">
                  <thead>
                    <tr>
                      <th>Adres</th>
                      <th>Tytuł</th>
                      <th>H1</th>
                      <th>Opis</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.subpages.map((s) => (
                      <tr key={s.url}>
                        <td>{pathOf(s.url)}</td>
                        <td>{s.title || <span className="ui-no">Brak</span>}</td>
                        <td>{s.h1 ? yes(s.h1.length > 0, s.h1[0] ?? "") : "-"}</td>
                        <td>{s.description !== undefined ? yes(Boolean(s.description), s.description) : "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {r.links && (
            <>
              <h3 className="ui-rep-sub">Linki do podstron</h3>
              {r.links.broken.length ? (
                <ul className="ui-rep-broken">
                  {r.links.broken.slice(0, 8).map((b) => (
                    <li key={b.url}>
                      <span className="ui-no">Błąd {b.status}</span>
                      <span>
                        {b.text ? `„${b.text}” ` : ""}
                        <small>{pathOf(b.url)}</small>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="ui-small" style={{ marginTop: 8 }}>
                Sprawdziliśmy {r.links.checked} {plural(r.links.checked, "link", "linki", "linków")} ze strony głównej
                {r.links.broken.length ? `, ${r.links.broken.length} nie ${r.links.broken.length === 1 ? "działa" : "działają"}.` : ", wszystkie działają."}
              </p>
            </>
          )}
        </div>
        {outline.length > 0 && (
          <div>
            <h3 className="ui-rep-sub">Nagłówki na stronie głównej</h3>
            <ol className="ui-outline">
              {shown.map((h, i) => (
                <li key={i} className={`is-h${h.level}${skipTo.has(h) ? " is-skip" : ""}${h.level === 1 && p.h1.length > 1 ? " is-many" : ""}`}>
                  <i>H{h.level}</i>
                  <span>{h.text}</span>
                </li>
              ))}
            </ol>
            {outline.length > shown.length && <p className="ui-small">i jeszcze {outline.length - shown.length} nagłówków</p>}
            <p className="ui-small" style={{ marginTop: 8 }}>
              Na czerwono nagłówki, które przeskakują poziom albo powtarzają H1. Dobrze ułożona strona ma jeden H1, a pod nim H2 i H3 po kolei.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

/** Zrzuty obecnej strony z pomiaru Google w ramce laptopa i telefonu. */
function Mockup({ mobile, desktop }: { mobile: SpeedResult | null; desktop: SpeedResult | null }) {
  const pc = desktop?.screenshot;
  const phone = mobile?.screenshot;
  if (!pc && !phone) return null;
  return (
    <figure className={`ui-rep-mock${pc ? "" : " is-phone-only"}`}>
      <div className="ui-rep-devices">
        {pc && (
          <div className="ui-rep-pc">
            <div className="ui-rep-pc-bar" aria-hidden>
              <i />
              <i />
              <i />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pc} alt="Obecna strona na komputerze" />
          </div>
        )}
        {phone && (
          <div className="ui-rep-phone">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={phone} alt="Obecna strona na telefonie" />
          </div>
        )}
      </div>
      <figcaption>Tak dziś wygląda Twoja strona (zrzuty z pomiaru Google)</figcaption>
    </figure>
  );
}

export default async function AnalizaPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  const { id } = await params;
  const a = await getAnalysis(id);
  if (!a) notFound();
  const sp = await searchParams;
  const error = ERRORS[one(sp.blad) ?? ""];
  const now = Date.now();
  const right = (
    <a className="ui-btn-o" href="/">
      Strona główna
    </a>
  );

  // ---------- Analiza w toku albo przerwana ----------
  if (a.status === "czeka" || a.status === "trwa" || a.status === "blad") {
    const stale = a.status !== "blad" && now - a.updatedAt > STALE_ANALYSIS_MS;
    if (a.status === "blad" || stale) {
      return (
        <Shell narrow right={right}>
          <span className="ui-kicker">
            <span className="dot" />
            Analiza strony
          </span>
          <h1 className="ui-h1">
            <Em text={`Nie udało się sprawdzić *${a.domain}*`} />
          </h1>
          <div className="ui-card ui-sec">
            <p className="ui-msg ui-msg-err">{stale ? "Analiza została przerwana. Spróbuj jeszcze raz." : (a.error ?? "Nie udało się sprawdzić tej strony.")}</p>
            <form action="/api/zgloszenie" method="post" style={{ marginTop: 16 }}>
              <input type="hidden" name="url" value={a.url} />
              <input type="hidden" name="branza" value={a.branza} />
              <input type="hidden" name="back" value="/" />
              <button className="ui-btn ui-btn-wide" type="submit">
                Sprawdź ponownie
              </button>
            </form>
            <p className="ui-small" style={{ marginTop: 12 }}>
              Adres jest błędny? <a href="/#start">Wpisz go jeszcze raz</a>.
            </p>
          </div>
        </Shell>
      );
    }
    const current = Math.max(0, ANALYSIS_STEPS.indexOf(a.step));
    return (
      <Shell narrow right={right}>
        <AutoRefresh ms={2500} />
        <span className="ui-kicker">
          <span className="dot" />
          Analiza w toku
        </span>
        <h1 className="ui-h1">
          <Em text={`Sprawdzamy *${a.domain}*`} />
        </h1>
        <p className="ui-lead">Zwykle trwa to do minuty. Ta strona odświeży się sama, możesz ją zostawić otwartą.</p>
        <div className="ui-card ui-sec">
          <Steps steps={ANALYSIS_STEPS} current={current} />
          <div className="ui-bar">
            <i
              style={{
                width: `${((current + 1) / ANALYSIS_STEPS.length) * 100}%`,
              }}
            />
          </div>
        </div>
      </Shell>
    );
  }

  // ---------- Raport ----------
  const r = a.report!;
  const bad = r.findings.filter((f) => f.level === "zle").length;
  const warn = r.findings.filter((f) => f.level === "uwaga").length;
  // Najpierw ważne, potem do poprawy; w obrębie poziomu kolejność z analizy (sort jest stabilny).
  const issues = r.findings.filter((f) => f.level !== "ok").sort((x, y) => LEVELS[x.level].rank - LEVELS[y.level].rank);
  const passed = r.findings.filter((f) => f.level === "ok");
  const areas = AREAS.map((area) => ({
    area,
    items: r.findings.filter((f) => f.area === area.id),
  }))
    .filter((x) => x.items.length > 0)
    .map(({ area, items }) => ({ area, level: worst(items) }));
  const hasShots = Boolean(r.speed.mobile?.screenshot || r.speed.desktop?.screenshot);
  // Bez żadnego wyniku z Google nie pokazujemy pustych kółek (brak pomiaru opisuje punkt na liście "Co poprawić").
  const hasScores = [r.speed.mobile?.performance, r.speed.desktop?.performance, r.speed.mobile?.seo, r.speed.mobile?.accessibility].some((v) => v != null);
  const found = [
    bad > 0 ? `${bad} ${plural(bad, "ważny problem", "ważne problemy", "ważnych problemów")}` : "",
    warn > 0 ? `${warn} ${plural(warn, "rzecz", "rzeczy", "rzeczy")} do poprawy` : "",
  ].filter(Boolean);
  const [pending, session] = await Promise.all([pendingEmail(), sessionEmail()]);
  const gen = a.gen;
  const genRunning = gen.status === "czeka" || gen.status === "trwa";
  const genStale = genRunning && now - a.updatedAt > STALE_GENERATION_MS;
  const awaitingCode = Boolean(a.contact && !a.contact.confirmedAt && pending === a.contact.email && (gen.status === "brak" || gen.status === "blad") && one(sp.zmien) !== "1");
  const showOffer = !awaitingCode && (gen.status === "brak" || gen.status === "blad" || genStale);
  const testCode = awaitingCode && mailPreview() ? await lastTestCode(a.contact!.email) : null;
  const url = gen.slug ? siteUrl("", gen.slug) : null;
  const isOwner = Boolean(session && a.contact && session === a.contact.email);
  // Pomiar Google naszej nowej strony do porównania (raz, przy pierwszym otwarciu raportu po zrobieniu strony).
  // Firma ma ręcznie zrobione demo (public/demo): to ono jest "Twoją nową stroną" i jego pomiar pokazujemy.
  const demo = demoFor(a.id);
  let neu = a.newSpeed;
  let measuring = false;
  if (demo) {
    neu = (await demoSpeed(demo)) ?? undefined;
    measuring = !neu?.checkedAt;
    const hash = await demoHash(demo);
    if (hash && demoNeedsMeasure(neu ?? null, now, hash)) {
      const origin = await pageOrigin();
      measuring = true;
      after(() => measureDemo(demo, origin, hash).catch(() => {}));
    }
  } else {
    measuring = gen.status === "gotowa" && !!a.newSpeed && !a.newSpeed.checkedAt && now - a.newSpeed.startedAt < 15 * 60_000;
    if (needsMeasure(a, now)) {
      const origin = await pageOrigin();
      measuring = true;
      after(() => measureNewSite(a.id, origin));
    }
  }
  const newUrl = demo ?? (gen.status === "gotowa" ? url : null);

  return (
    <Shell right={right}>
      {genRunning && !genStale && <AutoRefresh ms={3000} />}
      {measuring && <AutoRefresh ms={20000} />}
      {newUrl && (
        <NowaStronaTop analysisId={a.id} url={newUrl} panel={!demo} oldM={r.speed.mobile} oldD={r.speed.desktop} old={summarize(a)} neu={neu} measuring={measuring} isOwner={isOwner} />
      )}
      <span className="ui-kicker">
        <span className="dot" />
        Raport z analizy · {formatDate(new Date(r.checkedAt))}
      </span>
      <h1 className="ui-h1">
        <Em text={`Analiza strony *${a.domain}*`} />
      </h1>
      <p className="ui-lead">
        {found.length === 0 ? "Strona jest w dobrej formie. Zobacz szczegóły poniżej." : `Znaleźliśmy ${found.join(" i ")}. Poniżej wszystko po kolei, prostym językiem.`}
      </p>

      {/* Postęp i wynik robienia nowej strony */}
      {genRunning && !genStale && (
        <div className="ui-card ui-sec" id="strona">
          <h2 className="ui-h2">
            <Em text="Robimy Twoją *nową stronę*" />
          </h2>
          <p className="ui-muted">Strona będzie gotowa {READY_IN}. Gdy skończymy, wyślemy e-mail z linkiem, nie musisz czekać na tej stronie.</p>
          <Steps steps={GEN_STEPS} current={Math.max(0, GEN_STEPS.indexOf(gen.step))} />
          <div className="ui-bar">
            <i
              style={{
                width: `${((Math.max(0, GEN_STEPS.indexOf(gen.step)) + 1) / GEN_STEPS.length) * 100}%`,
              }}
            />
          </div>
        </div>
      )}
      {gen.status === "blad" && gen.error && !awaitingCode && <p className="ui-msg ui-msg-err ui-sec">{gen.error}</p>}

      {r.pageError && <p className="ui-msg ui-msg-err ui-sec">Nie udało się przeczytać treści strony: {r.pageError}</p>}

      {/* Podsumowanie: liczby, obszary, zrzuty i wyniki Google */}
      <section className={`ui-card ui-sec ui-rep-sum${hasShots ? "" : " is-solo"}`}>
        <div className="ui-rep-sum-main">
          <h2 className="ui-h2">Podsumowanie</h2>
          <div className="ui-rep-stats">
            <div className={`ui-rep-stat is-zle${bad ? "" : " is-zero"}`}>
              <b>{bad}</b>
              <span>Ważne problemy</span>
            </div>
            <div className={`ui-rep-stat is-uwaga${warn ? "" : " is-zero"}`}>
              <b>{warn}</b>
              <span>Do poprawy</span>
            </div>
            <div className={`ui-rep-stat is-ok${passed.length ? "" : " is-zero"}`}>
              <b>{passed.length}</b>
              <span>W porządku</span>
            </div>
          </div>
          {(() => {
            const sc = scoreReport(r);
            if (sc.ogolna == null) return null;
            return (
              <div style={{ margin: "14px 0 4px" }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: SCORE_HEX[sc.ogolna] }}>
                  Ocena strony: {sc.ogolna}/5 <span style={{ fontWeight: 600 }}>({SCORE_WORD[sc.ogolna]})</span>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                  {CRITERIA.map((c) => {
                    const v = sc[c];
                    if (v == null) return null;
                    return (
                      <span key={c} style={{ padding: "3px 10px", borderRadius: 99, fontSize: 13.5, fontWeight: 600, background: `${SCORE_HEX[v]}14`, color: SCORE_HEX[v] }}>
                        {CRITERION_LABEL[c]} {v}/5
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })()}
          {r.findings.length > 0 && (
            <div className="ui-rep-bar" aria-hidden>
              {bad > 0 && <i className="is-zle" style={{ flexGrow: bad }} />}
              {warn > 0 && <i className="is-uwaga" style={{ flexGrow: warn }} />}
              {passed.length > 0 && <i className="is-ok" style={{ flexGrow: passed.length }} />}
            </div>
          )}
          <ul className="ui-rep-areas" aria-label="Obszary">
            {areas.map(({ area, level }) => (
              <li key={area.id} className={`is-${level}`} title={LEVELS[level].label}>
                <area.Icon />
                {area.label}
                <i aria-label={LEVELS[level].label} />
              </li>
            ))}
          </ul>
          {showOffer && (
            <a className="ui-btn" href="#kontakt" style={{ marginTop: 22 }}>
              Zrób mi nową stronę za darmo
              <Arrow />
            </a>
          )}
        </div>
        <Mockup mobile={r.speed.mobile} desktop={r.speed.desktop} />
        {hasScores && (
          <div className="ui-rep-scores">
            <div className="ui-rep-scores-head">
              <h3>Wyniki Google PageSpeed</h3>
              <span className="ui-small">Skala 0-100, zielony od 90</span>
            </div>
            <div className="ui-rep-rings">
              <Ring value={r.speed.mobile?.performance ?? null} label="Szybkość na telefonie" />
              <Ring value={r.speed.desktop?.performance ?? null} label="Szybkość na komputerze" />
              <Ring value={r.speed.mobile?.seo ?? null} label="SEO" />
              <Ring value={r.speed.mobile?.accessibility ?? null} label="Dostępność" />
            </div>
            {r.speed.error && (
              <p className="ui-small" style={{ marginTop: 12 }}>
                Uwaga: {r.speed.error}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Co poprawić, od najważniejszego */}
      {issues.length > 0 && (
        <section className="ui-sec" id="do-poprawy">
          <div className="ui-rep-head">
            <h2 className="ui-h2">Co poprawić</h2>
            <p className="ui-muted">Od najważniejszego. Przy każdym punkcie piszemy, co to znaczy dla Twoich klientów.</p>
          </div>
          <ol className="ui-rep-issues">
            {issues.map((f, i) => (
              <Issue f={f} n={i + 1} key={f.title} />
            ))}
          </ol>
        </section>
      )}

      <SpeedDetails m={r.speed.mobile} d={r.speed.desktop} />
      <Structure r={r} />

      {/* Co działa dobrze */}
      {passed.length > 0 && (
        <section className="ui-card ui-sec">
          <div className="ui-rep-head">
            <h2 className="ui-h2">Co działa dobrze</h2>
            <p className="ui-muted">Tego nie trzeba poprawiać.</p>
          </div>
          <ul className="ui-rep-passed">
            {passed.map((f) => (
              <li key={f.title}>
                <span className="ui-rep-ok" aria-hidden>
                  <Check />
                </span>
                <div>
                  <b>{f.title}</b>
                  <p>{f.text}</p>
                  <AreaTag id={f.area} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Kod z maila */}
      {awaitingCode && (
        <div className="ui-card ui-sec" id="kod" style={{ maxWidth: 560 }}>
          <h2 className="ui-h2">
            <Em text="Wpisz *kod* z maila" />
          </h2>
          <p className="ui-muted">Wysłaliśmy 6-cyfrowy kod na {maskEmail(a.contact!.email)}. Po wpisaniu od razu zaczniemy robić stronę.</p>
          {error && (
            <p className="ui-msg ui-msg-err" style={{ marginTop: 12 }}>
              {error}
            </p>
          )}
          {one(sp.info) === "wyslano" && (
            <p className="ui-msg ui-msg-ok" style={{ marginTop: 12 }}>
              Wysłaliśmy nowy kod.
            </p>
          )}
          {testCode && (
            <p className="ui-test" style={{ marginTop: 12 }}>
              Tryb testowy (poczta nie jest jeszcze podłączona): kod to <b>{testCode}</b>
            </p>
          )}
          <form className="ui-form" action="/api/logowanie" method="post" style={{ marginTop: 14 }}>
            <input type="hidden" name="action" value="kod" />
            <input type="hidden" name="analiza" value={a.id} />
            <label>
              Kod z maila
              <input className="ui-code" name="kod" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required />
            </label>
            <button className="ui-btn ui-btn-wide" type="submit">
              Potwierdź i zrób moją stronę
            </button>
          </form>
          <form
            action="/api/logowanie"
            method="post"
            style={{
              marginTop: 14,
              display: "flex",
              gap: 14,
              flexWrap: "wrap",
            }}
          >
            <input type="hidden" name="action" value="ponow" />
            <input type="hidden" name="analiza" value={a.id} />
            <button className="ui-link" type="submit">
              Wyślij kod jeszcze raz
            </button>
            <a className="ui-link" href={`/analiza/${a.id}?zmien=1#kontakt`}>
              Zmień e-mail
            </a>
          </form>
        </div>
      )}

      {/* Oferta darmowej strony */}
      {showOffer && (
        <div className="ui-card ui-sec" id="kontakt">
          <div className="ui-offer">
            <div className="ui-offer-side">
              <span className="ui-kicker">
                <span className="dot" />
                Za darmo, bez zobowiązań
              </span>
              <h2 className="ui-h2" style={{ marginTop: 12 }}>
                <Em text="Zrobimy Ci *nową stronę* w 3 godziny" />
              </h2>
              <p className="ui-muted" style={{ marginTop: 8 }}>
                Weźmiemy fakty z obecnej strony (usługi, kontakt, kolory, logo) i zrobimy nową, nastawioną na zapytania od klientów. Podgląd dostajesz za darmo. Płacisz dopiero
                wtedy, gdy strona Ci się spodoba.
              </p>
              {/* Cennik w skrócie, ceny i okresy z lib/landing.ts */}
              <div className="ui-mini-prices" id="cennik">
                <b className="ui-mini-prices-h">Cennik</b>
                {PLANS.map((p) => (
                  <div className="ui-mini-price" key={p.id}>
                    <span>{p.name}</span>
                    <b>{p.price.toLocaleString("pl-PL")} zł</b>
                    <small>jednorazowo</small>
                    <small>
                      albo {RATY} × {p.monthly.toLocaleString("pl-PL")} zł na raty
                    </small>
                  </div>
                ))}
                <p className="ui-small">
                  W obu wariantach strona jest Twoja. Po {RATY} ratach koniec płatności. Ceny brutto.
                </p>
              </div>
              <ul className="ui-finds" style={{ marginTop: 16 }}>
                {[
                  "Formularz kontaktowy od razu w pierwszym widoku",
                  "Przyklejone przyciski Zadzwoń i WhatsApp na telefonie",
                  "Panel z leadami, prostym CRM i czatem AI",
                  "Dane o firmie dla Google i asystentów AI",
                ].map((x) => (
                  <li
                    key={x}
                    className="ui-find"
                    style={{
                      gridTemplateColumns: "22px 1fr",
                      padding: "10px 12px",
                    }}
                  >
                    <span className="ui-lvl ui-lvl-ok">
                      <Check />
                    </span>
                    <b style={{ fontWeight: 600 }}>{x}</b>
                  </li>
                ))}
              </ul>
            </div>
            <form className="ui-form" action="/api/analiza" method="post" encType="multipart/form-data">
              <input type="hidden" name="id" value={a.id} />
              {error && !awaitingCode && <p className="ui-msg ui-msg-err">{error}</p>}
              <div className="ui-form-2">
                <label>
                  Imię
                  <input name="name" autoComplete="given-name" maxLength={120} required defaultValue={a.contact?.name ?? ""} />
                </label>
                <label>
                  Telefon
                  <input name="phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={40} required placeholder="np. 600 100 200" defaultValue={a.contact?.phone ?? ""} />
                </label>
              </div>
              <label>
                E-mail (wyślemy na niego kod i link do strony)
                <input name="email" type="email" autoComplete="email" maxLength={254} required defaultValue={a.contact?.email ?? ""} />
              </label>
              <label>
                Co chcesz zmienić albo dodać na swojej stronie? (opcjonalnie)
                <textarea
                  name="wishes"
                  maxLength={2000}
                  placeholder="Twoje uwagi, np. więcej o wynajmie, ciemniejsze kolory, wyróżnić wycenę, dodać zakładkę z opiniami"
                  defaultValue={a.contact?.wishes ?? ""}
                />
              </label>
              <div className="ui-field">
                <span className="ui-field-label">Strony, które Ci się podobają (opcjonalnie)</span>
                <span className="ui-small">Wrzuć zrzuty ekranu stron, na których możemy się wzorować: układ, styl albo kolorystyka.</span>
                <ShotsPicker saved={a.contact?.shots?.length ?? 0} />
              </div>
              <fieldset className="ui-consents">
                <legend>Zgody</legend>
                <ConsentAll />
                <label>
                  <input type="checkbox" name="zgoda" value="tak" required defaultChecked={a.contact?.consents?.email} />
                  <span>
                    <b>Wiadomości e-mail (wymagane).</b> Zgadzam się na wysyłanie wiadomości e-mail w sprawie mojej nowej strony: kodu, linku do podglądu i informacji o zamówieniu,
                    oraz na przetwarzanie podanych danych w tym celu.
                  </span>
                </label>
                <label>
                  <input type="checkbox" name="zgoda_tel" value="tak" defaultChecked={a.contact?.consents?.phone} />
                  <span>Zgadzam się na kontakt telefoniczny naszych konsultantów w sprawie strony.</span>
                </label>
                <label>
                  <input type="checkbox" name="zgoda_wa" value="tak" defaultChecked={a.contact?.consents?.whatsapp} />
                  <span>Zgadzam się na kontakt przez WhatsApp na podany numer.</span>
                </label>
                <label>
                  <input type="checkbox" name="zgoda_realizacje" value="tak" defaultChecked={a.contact?.consents?.portfolio} />
                  <span>
                    <b>Dobrowolnie:</b> zgadzam się na pokazanie gotowej strony z nazwą i logo mojej firmy w katalogu naszych realizacji.
                  </span>
                </label>
                <p className="ui-small ui-consents-note">Zgody poza pierwszą są dobrowolne. Każdą możesz wycofać w dowolnej chwili, pisząc do nas.</p>
              </fieldset>
              <button className="ui-btn ui-btn-wide" type="submit">
                Zrób moją stronę za darmo
              </button>
              <p className="ui-small">
                Wyślemy kod na e-mail, żeby potwierdzić adres. Nic nie płacisz za podgląd. Wysyłając formularz, akceptujesz <a href="/regulamin">regulamin</a>. Administratorem
                danych jest {OPERATOR.name}, szczegóły w <a href="/polityka-prywatnosci">polityce prywatności</a>.
              </p>
            </form>
          </div>
        </div>
      )}
    </Shell>
  );
}

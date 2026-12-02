"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import { Icon } from "@/components/ui/Icon";

/**
 * Analiza na żywo: uruchamia ją (POST /api/analiza), pokazuje postęp i po zakończeniu odświeża stronę, która wtedy
 * pokazuje gotowy raport z bazy. Nieudanej analizy nie powtarzamy sama z siebie (każda kosztuje i liczy się do limitu):
 * odwiedzający klika "Spróbuj ponownie".
 */

type Industry = { slug: string; name: string };

type State = {
  status: "none" | "running" | "needs_input" | "done" | "failed" | "limit" | "unavailable";
  stage?: string | null;
  firmName?: string | null;
  city?: string | null;
  industry?: string | null;
  detected?: { city?: string | null; industry?: string | null; citySource?: string | null; nameSource?: string };
  callsTotal?: number;
  callsDone?: number;
  error?: string | null;
  message?: string;
};

const POLL_MS = 2500;

function Step({ state, title, children }: { state: "done" | "now" | "todo"; title: string; children?: React.ReactNode }) {
  return (
    <li className={`live-step ${state}`}>
      <span className="live-dot" aria-hidden="true">
        {state === "done" ? <Icon name="check" size={14} strokeWidth={3} /> : state === "now" ? <span className="live-spin" /> : null}
      </span>
      <div>
        <b>{title}</b>
        {children ? <div className="muted small">{children}</div> : null}
      </div>
    </li>
  );
}

export function LiveAudit({ domain, industries, cities }: { domain: string; industries: Industry[]; cities: string[] }) {
  const router = useRouter();
  const [state, setState] = useState<State | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const started = useRef(false);

  const call = useCallback(
    async (method: "GET" | "POST", body?: Record<string, string>): Promise<State> => {
      const res =
        method === "GET"
          ? await fetch(`/api/analiza?domena=${encodeURIComponent(domain)}`, { cache: "no-store" })
          : await fetch("/api/analiza", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domain, ...body }) });
      const data = (await res.json().catch(() => null)) as State | null;
      return data ?? { status: "unavailable", message: "Analiza jest chwilowo niedostępna." };
    },
    [domain],
  );

  const start = useCallback(async () => {
    setSending(true);
    try {
      setState(await call("POST"));
    } catch {
      setState({ status: "unavailable", message: "Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie." });
    } finally {
      setSending(false);
    }
  }, [call]);

  // Pierwsze wejście: istniejący przebieg (trwający, czekający, nieudany) albo nowa analiza.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      try {
        const current = await call("GET");
        if (current.status === "none") await start();
        else setState(current);
      } catch {
        setState({ status: "unavailable", message: "Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie." });
      }
    })();
  }, [call, start]);

  // Odpytywanie w trakcie analizy; po zakończeniu strona pobiera raport z serwera.
  useEffect(() => {
    if (state?.status === "done") {
      router.refresh();
      return;
    }
    if (state?.status !== "running") return;
    const t = setTimeout(async () => {
      try {
        setState(await call("GET"));
      } catch {
        setState((s) => (s ? { ...s } : s)); // chwilowy brak sieci: spróbuj przy następnym takcie
      }
    }, POLL_MS);
    return () => clearTimeout(t);
  }, [state, call, router]);

  const submitChoice = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const city = String(f.get("city") ?? "").trim();
    const industry = String(f.get("industry") ?? "");
    if (city.length < 2) return setFormError("Wpisz miasto, w którym działa firma.");
    if (!industry) return setFormError("Wybierz branżę.");
    setFormError(null);
    setSending(true);
    try {
      const next = await call("POST", { city, industry });
      if (next.error && next.status === "needs_input") setFormError(next.error);
      setState(next);
    } finally {
      setSending(false);
    }
  };

  const s = state;
  const total = s?.callsTotal ?? 0;
  const doneCalls = Math.min(s?.callsDone ?? 0, total);
  const pct = total ? Math.round((doneCalls / total) * 100) : 0;
  const stage = s?.stage ?? (s?.status === "running" ? "strona" : null);
  const siteDone = Boolean(s && (s.status === "needs_input" || s.status === "done" || (s.status === "running" && stage !== "strona")));
  const askDone = Boolean(s && (s.status === "done" || stage === "liczenie"));
  const industryName = industries.find((i) => i.slug === s?.industry)?.name;

  return (
    <div className="wrap page mid">
      <div className="eyebrow">Audyt widoczności w AI</div>
      <h1 style={{ fontSize: 32, margin: "8px 0 6px" }}>{s?.firmName ?? domain}</h1>
      <p className="muted" style={{ marginBottom: 18 }}>
        {s?.firmName ? `${domain} · ` : ""}Analiza na żywo: czytamy Twoją stronę i zadajemy asystentom AI pytania, które zadają Twoi klienci.
      </p>

      {s === null ? (
        <div className="card pad live-card" aria-busy="true">
          <p className="muted">Przygotowujemy analizę...</p>
        </div>
      ) : s.status === "limit" || s.status === "unavailable" ? (
        <div className="card pad live-card">
          <p className="error" role="alert">{s.message}</p>
          <p className="small" style={{ marginTop: 14 }}>
            <Link href="/audyt">Sprawdź inny adres</Link>
          </p>
        </div>
      ) : s.status === "failed" ? (
        <div className="card pad live-card">
          <p className="error" role="alert">{s.error ?? "Analiza się nie udała."}</p>
          <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
            <button type="button" className="btn" onClick={start} disabled={sending}>
              Spróbuj ponownie
            </button>
            <Link href="/audyt" className="btn ghost">
              Sprawdź inny adres
            </Link>
          </div>
        </div>
      ) : s.status === "needs_input" ? (
        <div className="card pad live-card">
          <h2 style={{ fontSize: 19, marginBottom: 6 }}>Jeszcze jedno: gdzie i czym zajmuje się firma?</h2>
          <p className="muted small" style={{ marginBottom: 14 }}>
            {s.detected?.city && !s.detected?.industry
              ? `Na stronie znaleźliśmy miasto ${s.detected.city}, ale nie rozpoznaliśmy branży.`
              : !s.detected?.city && s.detected?.industry
                ? "Rozpoznaliśmy branżę, ale na stronie nie ma wyraźnego adresu z miastem."
                : "Na stronie nie znaleźliśmy wyraźnego miasta ani branży."}{" "}
            Wybierz je, a od razu zadamy pytania asystentom AI. To ta sama analiza, nie liczy się do limitu drugi raz.
          </p>
          <form className="stack" onSubmit={submitChoice}>
            <label>
              Miasto
              <input name="city" type="text" list="live-cities" defaultValue={s.detected?.city ?? ""} required maxLength={80} autoComplete="address-level2" placeholder="np. Kraków" />
              <datalist id="live-cities">
                {cities.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <label>
              Branża
              <select name="industry" defaultValue={s.detected?.industry ?? ""} required>
                <option value="" disabled>
                  Wybierz branżę
                </option>
                {industries.map((i) => (
                  <option key={i.slug} value={i.slug}>
                    {i.name}
                  </option>
                ))}
              </select>
            </label>
            {formError ? (
              <p className="error" role="alert">
                {formError}
              </p>
            ) : null}
            <div>
              <button type="submit" className="btn" disabled={sending}>
                Zacznij analizę <Icon name="arrow" size={15} />
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="card pad live-card" aria-live="polite">
          <ol className="live-steps">
            <Step state={siteDone ? "done" : "now"} title="Czytamy stronę główną">
              {siteDone && s.city ? `${s.firmName ?? domain}, ${s.city}${industryName ? `, ${industryName.toLowerCase()}` : ""}` : "Nazwa firmy, miasto i branża"}
            </Step>
            <Step state={askDone ? "done" : siteDone ? "now" : "todo"} title="Pytamy asystentów AI">
              {total ? `${doneCalls} z ${total} odpowiedzi` : "ChatGPT, Claude, Gemini, Google AI Mode, Google AI Overview i Bing AI"}
            </Step>
            <Step state={s.status === "done" ? "done" : askDone ? "now" : "todo"} title="Liczymy wynik">
              Wzmianki, polecenia, cytowane strony i konkurencja
            </Step>
          </ol>
          <div className="live-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Postęp analizy">
            <span style={{ width: `${siteDone ? Math.max(8, pct) : 4}%` }} />
          </div>
          <p className="muted small" style={{ marginTop: 12 }}>
            Zwykle trwa to 1-3 minuty. Możesz zostawić tę kartę otwartą, wynik pokaże się sam. Zapisujemy go na 7 dni pod tym adresem.
          </p>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";

import { countAxis, formatInt, shortDate } from "@/lib/chart";

export type TrendPoint = { day: string; total: number; site: number; firm: number };

// Kolory sprawdzone pod kątem daltonizmu: nasza strona = marka, nasze firmy = zieleń.
const SERIES = [
  { key: "site", label: "Nasza strona", color: "var(--brand)" },
  { key: "firm", label: "Nasze firmy", color: "var(--good)" },
] as const;

const PAD = { top: 14, right: 46, bottom: 28, left: 44 };

/** Dwie linie (liczba odpowiedzi AI z naszą stroną i z naszą firmą), dzień po dniu, z podpowiedzią po najechaniu. */
export function TrendChart({ points }: { points: TrendPoint[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(900);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const apply = () => setW(Math.max(280, Math.round(el.getBoundingClientRect().width)));
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!points.length) return <p className="muted">Brak pomiarów w tym widoku.</p>;

  const axis = countAxis(Math.max(...points.map((p) => Math.max(p.site, p.firm))));
  const HEIGHT = points.length > 1 ? 240 : 170;
  const iw = w - PAD.left - PAD.right;
  const ih = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw);
  const y = (v: number) => PAD.top + ih - (v / axis.max) * ih;
  const last = points.length - 1;
  // Podpisy przy końcach linii rozsuwamy, gdy leżą na sobie.
  const endY = { site: y(points[last].site), firm: y(points[last].firm) };
  if (Math.abs(endY.site - endY.firm) < 14) {
    const mid = (endY.site + endY.firm) / 2;
    const siteHigher = points[last].site >= points[last].firm;
    endY.site = mid + (siteHigher ? -7 : 7);
    endY.firm = mid + (siteHigher ? 7 : -7);
  }
  const step = Math.max(1, Math.ceil(56 / Math.max(1, iw / Math.max(1, points.length - 1))));
  const active = hover === null ? null : points[hover];

  return (
    <div>
      <div className="legend">
        {SERIES.map((s) => (
          <span key={s.key}>
            <i style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <div className="chart" ref={ref} onMouseLeave={() => setHover(null)}>
        <svg
          width={w}
          height={HEIGHT}
          viewBox={`0 0 ${w} ${HEIGHT}`}
          role="img"
          aria-label={`Dzień po dniu: ostatnio nasza strona w ${points[last].site}, nasze firmy w ${points[last].firm} odpowiedziach`}
          onMouseMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - box.left) / box.width) * w;
            let best = 0;
            for (let i = 1; i < points.length; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
            setHover(best);
          }}
        >
          {axis.ticks.map((t) => (
            <g key={t}>
              <line className={t === 0 ? "axis-line" : "grid-line"} x1={PAD.left} x2={w - PAD.right} y1={y(t)} y2={y(t)} />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end">{formatInt(t)}</text>
            </g>
          ))}
          {hover !== null ? <line className="axis-line" x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + ih} /> : null}
          {SERIES.map((s) => (
            <g key={s.key}>
              {points.length > 1 ? (
                <path d={points.map((p, i) => `${i ? "L" : "M"} ${x(i).toFixed(1)} ${y(p[s.key]).toFixed(1)}`).join(" ")} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              ) : null}
              {points.map((p, i) => (
                <circle key={p.day} cx={x(i)} cy={y(p[s.key])} r={i === hover || i === last ? 5 : points.length > 14 ? 0 : 4} fill={s.color} stroke="var(--surface)" strokeWidth="2">
                  <title>{`${shortDate(p.day)}: ${s.label.toLowerCase()} ${p[s.key]} z ${p.total} odpowiedzi`}</title>
                </circle>
              ))}
              <text x={x(last) + 10} y={endY[s.key] + 4} style={{ fill: "var(--ink)", fontWeight: 700 }}>{formatInt(points[last][s.key])}</text>
            </g>
          ))}
          {points.map((p, i) =>
            (last - i) % step === 0 ? (
              <text key={p.day} x={x(i)} y={HEIGHT - 8} textAnchor="middle">{shortDate(p.day)}</text>
            ) : null,
          )}
        </svg>
      </div>
      <p className="small muted" aria-live="polite">
        {active
          ? `${shortDate(active.day)}: nasza strona w ${active.site}, nasze firmy w ${active.firm}, odpowiedzi razem ${active.total}.`
          : points.length === 1
            ? `Pomiary są dopiero od ${shortDate(points[0].day)}, kolejne dni dojdą same.`
            : "Najedź na wykres, żeby zobaczyć liczby z wybranego dnia."}
      </p>
      <details>
        <summary className="small">Liczby dzień po dniu w tabeli</summary>
        <div className="tw">
          <table>
            <thead><tr><th>Dzień</th><th className="num">Nasza strona</th><th className="num">Nasze firmy</th><th className="num">Odpowiedzi razem</th></tr></thead>
            <tbody>
              {[...points].reverse().map((p) => (
                <tr key={p.day}><td>{shortDate(p.day)}</td><td className="num">{p.site}</td><td className="num">{p.firm}</td><td className="num">{p.total}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

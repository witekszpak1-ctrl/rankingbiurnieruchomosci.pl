import { arcPath, countAxis, formatInt, formatPct, shortDate } from "@/lib/chart";
import { firmShare, type DailyAnswers, type EngineShare, type SourceShare } from "@/lib/landing";
import { MIN_SAMPLE } from "@/lib/measure";

import { ENGINE_NAME, EngineLogo } from "./EngineLogo";

/** Wykresy strony głównej AI Stats (SVG i HTML, bez bibliotek). Wszystkie liczby przychodzą z danych, nic nie jest szacowane. */

const W = 640;
const H = 240;
const PAD = { l: 44, r: 14, t: 14, b: 28 };

type Pt = { x: number; y: number };

/** Gładka linia przez punkty (Catmull-Rom zamieniony na krzywe Béziera), bez wychodzenia poza zakres między punktami. */
function smooth(pts: Pt[]): string {
  if (!pts.length) return "";
  if (pts.length === 1) return `M${pts[0].x},${pts[0].y}`;
  const f = (n: number) => Math.round(n * 10) / 10;
  let d = `M${f(pts[0].x)},${f(pts[0].y)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const t = 0.18;
    const c1 = { x: p1.x + (p2.x - p0.x) * t, y: p1.y + (p2.y - p0.y) * t };
    const c2 = { x: p2.x - (p3.x - p1.x) * t, y: p2.y - (p3.y - p1.y) * t };
    const lo = Math.min(p1.y, p2.y);
    const hi = Math.max(p1.y, p2.y);
    c1.y = Math.min(hi, Math.max(lo, c1.y));
    c2.y = Math.min(hi, Math.max(lo, c2.y));
    d += ` C${f(c1.x)},${f(c1.y)} ${f(c2.x)},${f(c2.y)} ${f(p2.x)},${f(p2.y)}`;
  }
  return d;
}

/** Wykres warstwowy: odpowiedzi AI dzień po dniu. `id` musi być unikalne na stronie (gradienty). */
export function AreaChart({ points, id, label }: { points: DailyAnswers[]; id: string; label: string }) {
  const max = Math.max(0, ...points.map((p) => p.count));
  const axis = countAxis(max);
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (points.length <= 1 ? iw / 2 : (iw * i) / (points.length - 1));
  const y = (v: number) => PAD.t + ih - (ih * v) / axis.max;
  const pts = points.map((p, i) => ({ x: x(i), y: y(p.count) }));
  const line = smooth(pts);
  const area = pts.length ? `${line} L${pts[pts.length - 1].x},${PAD.t + ih} L${pts[0].x},${PAD.t + ih} Z` : "";
  const last = pts[pts.length - 1];
  const labels = points.length ? [0, Math.floor((points.length - 1) / 2), points.length - 1] : [];
  return (
    <svg className="lp-area" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a5cff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#6a5cff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-line`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1f1bff" />
          <stop offset="1" stopColor="#9b7bff" />
        </linearGradient>
      </defs>
      {axis.ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className="lp-grid" />
          <text x={PAD.l - 10} y={y(t) + 4} textAnchor="end" className="lp-axis">
            {formatInt(t)}
          </text>
        </g>
      ))}
      {labels.map((i) => (
        <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"} className="lp-axis">
          {shortDate(points[i].day)}
        </text>
      ))}
      {area ? <path d={area} fill={`url(#${id}-fill)`} /> : null}
      {line ? <path d={line} fill="none" stroke={`url(#${id}-line)`} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /> : null}
      {last ? (
        <g>
          <circle cx={last.x} cy={last.y} r="9" fill="#9b7bff" opacity="0.2" />
          <circle cx={last.x} cy={last.y} r="4.5" fill="#fff" stroke="#6a5cff" strokeWidth="2.5" />
        </g>
      ) : null}
    </svg>
  );
}

/** Ilustracja wykresu bez liczb (gdy nie ma danych): trzy łagodne linie w kolorach asystentów. */
export function MockLines({ id }: { id: string }) {
  const series = [
    { c: "#1f1bff", f: (i: number) => 150 - i * 3.2 - 18 * Math.sin(i / 2.2) },
    { c: "#9177C7", f: (i: number) => 170 - i * 2.1 - 14 * Math.cos(i / 1.8) },
    { c: "#D97757", f: (i: number) => 190 - i * 1.4 - 10 * Math.sin(i / 1.5 + 1) },
  ];
  const n = 24;
  const x = (i: number) => PAD.l + ((W - PAD.l - PAD.r) * i) / (n - 1);
  return (
    <svg className="lp-area" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Ilustracja wykresu bez danych">
      <defs>
        <linearGradient id={`${id}-mf`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a5cff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#6a5cff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((k) => (
        <line key={k} x1={PAD.l} x2={W - PAD.r} y1={PAD.t + (k * (H - PAD.t - PAD.b)) / 4} y2={PAD.t + (k * (H - PAD.t - PAD.b)) / 4} className="lp-grid" />
      ))}
      {series.map((s, si) => {
        const pts = Array.from({ length: n }, (_, i) => ({ x: x(i), y: s.f(i) }));
        const d = smooth(pts);
        return (
          <g key={si}>
            {si === 0 ? <path d={`${d} L${pts[n - 1].x},${H - PAD.b} L${pts[0].x},${H - PAD.b} Z`} fill={`url(#${id}-mf)`} /> : null}
            <path d={d} fill="none" stroke={s.c} strokeWidth="2.5" strokeLinecap="round" opacity={si === 0 ? 1 : 0.75} />
          </g>
        );
      })}
    </svg>
  );
}

/** Jak często każdy asystent wymienia konkretną firmę z katalogu (z progiem próby). */
export function EngineShareList({ engines }: { engines: EngineShare[] }) {
  const rows = engines.map((e) => ({ e, share: firmShare(e, MIN_SAMPLE) }));
  return (
    <ul className="lp-bars">
      {rows.map(({ e, share }) => (
        <li key={e.platform}>
          <span className="lp-bars-l">
            <span className="lp-logo-chip">
              <EngineLogo engine={e.platform} size={18} />
            </span>
            <span>
              <b>{ENGINE_NAME[e.platform] ?? e.platform}</b>
              <small>{formatInt(e.answers)} odpowiedzi</small>
            </span>
          </span>
          <span className="lp-track" role="presentation">
            <i style={{ width: `${(share ?? 0) * 100}%` }} />
          </span>
          <span className="lp-bars-v">{share === null ? "za mało danych" : formatPct(share)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Strony najczęściej cytowane przez asystentów: odsetek odpowiedzi z co najmniej jednym linkiem do domeny. */
export function SourceList({ sources, total }: { sources: SourceShare[]; total: number }) {
  const enough = total >= MIN_SAMPLE;
  const max = Math.max(1, ...sources.map((s) => s.answers));
  return (
    <ul className="lp-bars">
      {sources.map((s) => (
        <li key={s.domain}>
          <span className="lp-bars-l">
            <span className="lp-fav" aria-hidden="true">
              {s.domain.replace(/^www\./, "").charAt(0).toUpperCase()}
            </span>
            <span>
              <b>{s.domain.replace(/^www\./, "")}</b>
              <small>{formatInt(s.answers)} z linkiem</small>
            </span>
          </span>
          <span className="lp-track" role="presentation">
            <i style={{ width: `${(s.answers / max) * 100}%` }} />
          </span>
          <span className="lp-bars-v">{enough ? formatPct(s.answers / total) : formatInt(s.answers)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Szkielet listy z paskami, gdy nie ma danych (bez liczb). */
export function SkeletonBars({ rows = 5, logos }: { rows?: number; logos?: string[] }) {
  return (
    <ul className="lp-bars sk">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i}>
          <span className="lp-bars-l">
            <span className="lp-logo-chip">{logos?.[i] ? <EngineLogo engine={logos[i]} size={18} /> : null}</span>
            <span>
              {logos?.[i] ? <b>{ENGINE_NAME[logos[i]]}</b> : <i className="sk-line" style={{ width: 110 - i * 8 }} />}
              <i className="sk-line sm" style={{ width: 70 }} />
            </span>
          </span>
          <span className="lp-track" role="presentation">
            <i style={{ width: `${82 - i * 12}%` }} />
          </span>
          <span className="lp-bars-v">
            <i className="sk-line" style={{ width: 34 }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Słupki dzień po dniu (ostatni dzień wyróżniony). `id` musi być unikalne na stronie (gradienty). */
export function DailyBars({ points, id, label }: { points: DailyAnswers[]; id: string; label: string }) {
  const max = Math.max(0, ...points.map((p) => p.count));
  const axis = countAxis(max);
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const step = points.length ? iw / points.length : iw;
  const bw = Math.max(2, step * 0.62);
  const y = (v: number) => PAD.t + ih - (ih * v) / axis.max;
  const labels = points.length ? [0, Math.floor((points.length - 1) / 2), points.length - 1] : [];
  return (
    <svg className="lp-area" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <defs>
        <linearGradient id={`${id}-hot`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9b7bff" />
          <stop offset="1" stopColor="#1f1bff" />
        </linearGradient>
      </defs>
      {axis.ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className="lp-grid" />
          <text x={PAD.l - 10} y={y(t) + 4} textAnchor="end" className="lp-axis">
            {formatInt(t)}
          </text>
        </g>
      ))}
      {points.map((p, i) => {
        const h = Math.max(p.count > 0 ? 2 : 0, PAD.t + ih - y(p.count));
        const last = i === points.length - 1;
        return (
          <rect
            key={p.day}
            x={PAD.l + i * step + (step - bw) / 2}
            y={PAD.t + ih - h}
            width={bw}
            height={h}
            rx={Math.min(4, bw / 2)}
            fill={last ? `url(#${id}-hot)` : "#0a0a0a"}
            opacity={last ? 1 : 0.86}
          >
            <title>{`${shortDate(p.day)}: ${formatInt(p.count)} odpowiedzi`}</title>
          </rect>
        );
      })}
      {labels.map((i) => (
        <text key={i} x={PAD.l + i * step + step / 2} y={H - 6} textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"} className="lp-axis">
          {shortDate(points[i].day)}
        </text>
      ))}
    </svg>
  );
}

const ENGINE_COLOR: Record<string, string> = {
  chatgpt: "#0a0a0a",
  gemini: "#7b6cff",
  claude: "#D97757",
  google_ai_mode: "#4285F4",
  google_ai_overview: "#34A853",
  bing_ai_mode: "#19b0d8",
  perplexity: "#1f7f8c",
};

/** Pierścień: ile odpowiedzi pochodzi od każdego asystenta, z legendą ze znakami. */
export function EngineDonut({ engines }: { engines: EngineShare[] }) {
  const total = engines.reduce((s, e) => s + e.answers, 0);
  const enough = total >= MIN_SAMPLE;
  const cx = 100;
  const cy = 100;
  const r = 78;
  const gap = engines.length > 1 ? 2 : 0;
  let at = 0;
  const segs = engines
    .filter((e) => e.answers > 0)
    .map((e) => {
      const sweep = total ? (360 * e.answers) / total : 0;
      const a = at + gap / 2;
      const b = at + Math.max(sweep - gap / 2, gap / 2 + 0.5);
      at += sweep;
      return { e, d: sweep >= 359.9 ? null : arcPath(cx, cy, r, a, b) };
    });
  return (
    <div className="lp-donut">
      <svg viewBox="0 0 200 200" role="img" aria-label="Udział asystentów AI w odpowiedziach">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f0f0f6" strokeWidth="24" />
        {segs.map(({ e, d }) =>
          d === null ? (
            <circle key={e.platform} cx={cx} cy={cy} r={r} fill="none" stroke={ENGINE_COLOR[e.platform] ?? "#9a9caf"} strokeWidth="24" />
          ) : (
            <path key={e.platform} d={d} fill="none" stroke={ENGINE_COLOR[e.platform] ?? "#9a9caf"} strokeWidth="24" />
          ),
        )}
        <text x={cx} y={cy - 2} textAnchor="middle" className="lp-donut-v">
          {formatInt(total)}
        </text>
        <text x={cx} y={cy + 20} textAnchor="middle" className="lp-donut-l">
          odpowiedzi
        </text>
      </svg>
      <ul className="lp-legend">
        {engines.map((e) => (
          <li key={e.platform}>
            <i style={{ background: ENGINE_COLOR[e.platform] ?? "#9a9caf" }} />
            <EngineLogo engine={e.platform} size={16} />
            <span>{ENGINE_NAME[e.platform] ?? e.platform}</span>
            <b>{enough ? formatPct(e.answers / total) : formatInt(e.answers)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

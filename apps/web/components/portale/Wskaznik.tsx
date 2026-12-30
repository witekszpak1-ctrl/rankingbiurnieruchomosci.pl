/** Wskaźnik wyniku 0-100 jak zegar w desce rozdzielczej (portal warsztatów). Wynik jest też tekstem w środku. */
const START = 135;
const SWEEP = 270;

function point(angle: number, r: number): string {
  const rad = (angle * Math.PI) / 180;
  return `${(60 + r * Math.cos(rad)).toFixed(2)} ${(60 + r * Math.sin(rad)).toFixed(2)}`;
}

function arc(from: number, to: number, r: number): string {
  return `M${point(from, r)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${point(to, r)}`;
}

export function Gauge({ score }: { score: number }) {
  const value = Math.max(0, Math.min(100, score));
  const end = START + (SWEEP * value) / 100;
  return (
    <span className="ws-gauge">
      <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
        <path className="g-track" d={arc(START, START + SWEEP, 50)} />
        {value > 0 && <path className="g-value" d={arc(START, end, 50)} />}
        {Array.from({ length: 11 }, (_, i) => (
          <path key={i} className="g-tick" d={`M${point(START + i * 27, 42)}L${point(START + i * 27, i % 5 === 0 ? 34 : 38)}`} />
        ))}
      </svg>
      <b>
        {score}
        <small>/100</small>
      </b>
    </span>
  );
}

/** Wspólne kawałki panelu operatora: nagłówek strony, awatar firmy, etykiety i czas względny. */

export function OpHead({ title, desc, children, back }: { title: React.ReactNode; desc?: React.ReactNode; children?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <header className="op-head">
      <div>
        {back && (
          <a className="op-back" href={back.href}>
            ← {back.label}
          </a>
        )}
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {children && <div className="op-head-act">{children}</div>}
    </header>
  );
}

/** Kolory awatarów (bez fioletu): ta sama domena zawsze ma ten sam kolor. */
const AV = ["37 99 235", "6 182 212", "16 185 129", "245 158 11", "244 63 94", "14 165 233", "100 116 139", "234 88 12"];

export function tone(seed: string): string {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AV[h % AV.length];
}

export function Avatar({ seed, text, size }: { seed: string; text: string; size?: "lg" }) {
  const letters = text.replace(/^www\./, "").replace(/[^A-Za-zÀ-ž0-9]/g, "").slice(0, 2).toUpperCase() || "?";
  return (
    <span className={`op-av${size === "lg" ? " op-av-lg" : ""}`} style={{ "--tc": tone(seed) } as React.CSSProperties} aria-hidden>
      {letters}
    </span>
  );
}

export function Tag({ color, children, title }: { color: string; children: React.ReactNode; title?: string }) {
  return (
    <span className="op-tag" style={{ "--tc": color } as React.CSSProperties} title={title}>
      {children}
    </span>
  );
}

/** "5 min temu", "wczoraj", "3 dni temu", dalej data. */
export function ago(ts: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 60) return "przed chwilą";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min temu`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} godz. temu`;
  const d = Math.round(h / 24);
  if (d === 1) return "wczoraj";
  if (d < 7) return `${d} dni temu`;
  return new Date(ts).toLocaleDateString("pl-PL", { day: "numeric", month: "short", timeZone: "Europe/Warsaw" });
}

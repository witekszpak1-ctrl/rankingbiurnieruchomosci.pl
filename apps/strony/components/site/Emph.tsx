/** Tytuł z wyróżnieniem: fragment w *gwiazdkach* dostaje <em> (kursywa, kolor albo gradient, zależnie od stylu strony). */
export function Emph({ text }: { text: string }) {
  const parts = text.split("*");
  return <>{parts.map((p, i) => (i % 2 === 1 ? <em key={i}>{p}</em> : p))}</>;
}

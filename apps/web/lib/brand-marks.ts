/**
 * Znaki portali 2-8 (prosty znak geometryczny), dane z brand/marks.json: w nagłówku i stopce znak stoi sam obok nazwy,
 * w ikonie serwisu i w obrazku do udostępniania leży na zaokrąglonym kwadracie. Portal nieruchomości ma własne,
 * ręcznie rysowane pliki (brand/nieruchomosci) i tu nie występuje. Opis: docs/geo/silnik-branz.md.
 */
import marks from "../brand/marks.json";

/** Kolory znaku: {c} główny, {c2} dodatkowy (w znakach jednobarwnych taki sam). */
export type MarkColors = { c: string; c2: string };

export type BrandMark = {
  glyph: string;
  /** kolory znaku na tle nagłówka */
  header: MarkColors;
  /** kolory znaku na jasnym tle (stopka i inne miejsca strony) */
  footer: MarkColors;
  /** ikona serwisu: kwadrat bg z zaokrągleniem r, znak w kolorach c/c2 pomniejszony do scale */
  icon: MarkColors & { bg: string; r: number; scale: number };
  ogBg: string;
  ogAccent: string;
};

const MARKS = marks as unknown as Record<string, BrandMark>;

/** Znak portalu o danym slugu albo null (portal nieruchomości i nieznane). */
export function brandMark(slug: string): BrandMark | null {
  return slug === "_opis" ? null : (MARKS[slug] ?? null);
}

/** Zawartość znaku w polu 64x64 w podanych kolorach (tokeny {c}, {c2}). */
export function glyphMarkup(m: BrandMark, colors: MarkColors): string {
  return m.glyph.replaceAll("{c2}", colors.c2).replaceAll("{c}", colors.c);
}

function scaled(m: BrandMark, scale: number): string {
  return `<g transform="translate(32 32) scale(${scale}) translate(-32 -32)">${glyphMarkup(m, m.icon)}</g>`;
}

/** Pełny SVG ikony serwisu 64x64: znak na zaokrąglonym kwadracie. */
export function iconSvg(m: BrandMark): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">` +
    `<rect width="64" height="64" rx="${m.icon.r}" fill="${m.icon.bg}"/>${scaled(m, m.icon.scale)}</svg>`
  );
}

/** Ikona dla iOS: pełny kwadrat w kolorze tła (system sam zaokrągla rogi), znak w tej samej wielkości co w ikonie. */
export function appleIconSvg(m: BrandMark): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">` +
    `<rect width="64" height="64" fill="${m.icon.bg}"/>${scaled(m, m.icon.scale)}</svg>`
  );
}

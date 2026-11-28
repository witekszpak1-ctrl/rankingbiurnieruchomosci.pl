/**
 * Znaki portali 3-8 (kolo z glifem), dane z brand/marks.json: ten sam znak jest w ikonie serwisu, w obrazku do
 * udostępniania i w nagłówku strony. Portal nieruchomości ma własne, ręcznie rysowane pliki (brand/nieruchomosci)
 * i tu nie występuje. Opis: docs/geo/silnik-branz.md.
 */
import marks from "../brand/marks.json";

export type BrandMark = {
  bg: string;
  ring: string;
  fg: string;
  ac: string;
  ogBg: string;
  ogAccent: string;
  glyph: string;
};

const MARKS = marks as unknown as Record<string, BrandMark>;

/** Znak portalu o danym slugu albo null (portal nieruchomości i nieznane). */
export function brandMark(slug: string): BrandMark | null {
  return slug === "_opis" ? null : (MARKS[slug] ?? null);
}

/** Zawartość glifu z podstawionymi kolorami (tokeny {fg}, {ac}, {bg}). */
export function glyphMarkup(m: BrandMark): string {
  return m.glyph.replaceAll("{fg}", m.fg).replaceAll("{ac}", m.ac).replaceAll("{bg}", m.bg);
}

/** Pełny SVG ikony serwisu 64x64: kolo z ramką i glifem. */
export function iconSvg(m: BrandMark): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">` +
    `<circle cx="32" cy="32" r="30.1" fill="${m.bg}" stroke="${m.ring}" stroke-width="3.6"/>` +
    glyphMarkup(m) +
    `</svg>`
  );
}

/** Ikona dla iOS: pełny kwadrat w kolorze tła (system sam zaokrągla rogi), glif nieco powiększony. */
export function appleIconSvg(m: BrandMark): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">` +
    `<rect width="64" height="64" fill="${m.bg}"/>` +
    `<g transform="translate(32 32) scale(1.12) translate(-32 -32)">${glyphMarkup(m)}</g></svg>`
  );
}

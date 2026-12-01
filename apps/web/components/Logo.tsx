import { brandMark, glyphMarkup } from "@/lib/brand-marks";
import { currentPortal } from "@/lib/portal";
import {
  LOGO_FRAME_SIZE,
  LOGO_FRAME_STROKE,
  LOGO_HEIGHT,
  LOGO_LINE1,
  LOGO_LINE2,
  LOGO_RBN,
  LOGO_WIDTH,
} from "@/lib/logo-paths";

const INSET = LOGO_FRAME_STROKE / 2;
const INNER = LOGO_FRAME_SIZE - LOGO_FRAME_STROKE;

function Frame() {
  return (
    <rect
      x={INSET}
      y={INSET}
      width={INNER}
      height={INNER}
      fill="none"
      stroke="currentColor"
      strokeWidth={LOGO_FRAME_STROKE}
    />
  );
}

const PORTAL = currentPortal();
const NAME = PORTAL.brandName;
/** Portal biur nieruchomości ma znak "RBN" narysowany ścieżkami (lib/logo-paths.ts); pozostałe portale mają znak tekstowy. */
const HAS_DRAWN_LOGO = PORTAL.themeId === "nieruchomosci";

const MARK = brandMark(PORTAL.slug);

/** Gdzie stoi logo: na tle nagłówka (kolory znaku z pola header) albo na jasnym tle strony i stopki (pole footer). */
export type LogoPlace = "header" | "footer";

/** Znak portalu 2-8 (brand/marks.json), ten sam co w ikonie serwisu, tylko bez kwadratu. Glif to nasz stały tekst SVG. */
function GlyphMark({ className, place }: { className: string; place: LogoPlace }) {
  if (!MARK) return null;
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 64 64" focusable="false" dangerouslySetInnerHTML={{ __html: glyphMarkup(MARK, MARK[place]) }} />
    </span>
  );
}

/** Nazwa w logo: "Ranking" jako mała linia nad resztą nazwy (jak w domenie: ranking + lecznic), inne nazwy w jednej linii. */
export function nameLines(name: string): { kicker: string | null; title: string } {
  const m = /^(Ranking)\s+(.+)$/.exec(name);
  return m ? { kicker: m[1], title: m[2] } : { kicker: null, title: name };
}

/** Logo portalu bez rysowanego napisu: znak po lewej, obok nazwa w dwóch liniach. */
function Wordmark({ place }: { place: LogoPlace }) {
  const { kicker, title } = nameLines(NAME);
  return (
    <span className="site-logo wordmark" role="img" aria-label={NAME}>
      {MARK ? (
        <GlyphMark className="wm-mark wm-mark-glyph" place={place} />
      ) : (
        <span className="wm-mark" aria-hidden="true">
          {PORTAL.shortName}
        </span>
      )}
      <span className="wm-name" aria-hidden="true">
        {kicker && <span className="wm-kicker">{kicker}</span>}
        <span className="wm-title">{title}</span>
      </span>
    </span>
  );
}

/** Pełne logo: ramka z RBN i nazwa w dwóch liniach. Kolor z CSS (currentColor), więc działa też w trybie ciemnym. */
export function Logo({ place = "header" }: { place?: LogoPlace }) {
  if (!HAS_DRAWN_LOGO) return <Wordmark place={place} />;
  return (
    <svg
      className="site-logo"
      viewBox={`0 0 ${LOGO_WIDTH} ${LOGO_HEIGHT}`}
      role="img"
      aria-label={NAME}
      fill="currentColor"
    >
      <Frame />
      <path d={LOGO_RBN} />
      <path d={LOGO_LINE1} />
      <path d={LOGO_LINE2} />
    </svg>
  );
}

/** Sam znak: ramka z RBN (miejsca, gdzie obok jest już nazwa serwisu). */
export function LogoMark() {
  if (!HAS_DRAWN_LOGO) {
    if (MARK) return <GlyphMark className="logo-mark logo-mark-text logo-mark-glyph" place="footer" />;
    return (
      <span className="logo-mark logo-mark-text" aria-hidden="true">
        {PORTAL.shortName}
      </span>
    );
  }
  return (
    <span className="logo-mark" aria-hidden="true">
      <svg viewBox={`0 0 ${LOGO_FRAME_SIZE} ${LOGO_FRAME_SIZE}`} fill="currentColor">
        <Frame />
        <path d={LOGO_RBN} />
      </svg>
    </span>
  );
}

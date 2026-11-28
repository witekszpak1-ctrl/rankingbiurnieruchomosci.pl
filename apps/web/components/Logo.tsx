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

/** Znak portalu 3-8 (kolo z glifem, to samo co w ikonie serwisu, brand/marks.json). Glif to nasz stały tekst SVG. */
function GlyphMark({ className }: { className: string }) {
  if (!MARK) return null;
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 64 64" focusable="false">
        <circle cx="32" cy="32" r="30.1" fill={MARK.bg} stroke={MARK.ring} strokeWidth="3.6" />
        <g dangerouslySetInnerHTML={{ __html: glyphMarkup(MARK) }} />
      </svg>
    </span>
  );
}

/** Znak tekstowy portalu bez własnego rysunku: skrót w ramce i nazwa w dwóch liniach (krój z motywu). */
function Wordmark() {
  const words = NAME.split(" ");
  const half = Math.ceil(words.length / 2);
  return (
    <span className="site-logo wordmark" role="img" aria-label={NAME}>
      {MARK ? (
        <GlyphMark className="wm-mark wm-mark-glyph" />
      ) : (
        <span className="wm-mark" aria-hidden="true">
          {PORTAL.shortName}
        </span>
      )}
      <span className="wm-name" aria-hidden="true">
        <span>{words.slice(0, half).join(" ")}</span>
        <span>{words.slice(half).join(" ")}</span>
      </span>
    </span>
  );
}

/** Pełne logo: ramka z RBN i nazwa w dwóch liniach. Kolor z CSS (currentColor), więc działa też w trybie ciemnym. */
export function Logo() {
  if (!HAS_DRAWN_LOGO) return <Wordmark />;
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
    if (MARK) return <GlyphMark className="logo-mark logo-mark-text logo-mark-glyph" />;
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

/**
 * Zdjęcia branżowe portali 2-8: public/foto/<portal>-<n>-<szerokość>.webp (źródła i licencja: docs/geo/wyglad-portali.md).
 * Są tłem strony, a nie zdjęciem konkretnej firmy, dlatego mają pusty opis.
 */
import { currentPortal } from "@/lib/portal";

const WIDTHS = [640, 1080, 1800];

export function Photo({ n, sizes, className = "", priority = false }: { n: 1 | 2 | 3; sizes: string; className?: string; priority?: boolean }) {
  const base = `/foto/${currentPortal().themeId}-${n}`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={`photo ${className}`.trim()}
      src={`${base}-1080.webp`}
      srcSet={WIDTHS.map((w) => `${base}-${w}.webp ${w}w`).join(", ")}
      sizes={sizes}
      alt=""
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  );
}

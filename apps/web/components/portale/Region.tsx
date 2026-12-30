/**
 * Nazwany obszar strony miasta albo profilu, który arkusz portalu 2-8 ustawia w swojej siatce (app/portale/*.css).
 * W portalu biur nieruchomości nie dodaje niczego: HTML tej strony zostaje taki, jaki był.
 */
import { currentPortal } from "@/lib/portal";

/** Czy portal ma własny układ (każdy poza biurami nieruchomości). */
export const OWN_LAYOUT = currentPortal().themeId !== "nieruchomosci";

export function Region({ name, children }: { name: string; children: React.ReactNode }) {
  return OWN_LAYOUT ? <div className={name}>{children}</div> : <>{children}</>;
}

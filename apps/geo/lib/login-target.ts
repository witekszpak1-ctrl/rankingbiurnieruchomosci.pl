import { safeRedirectPath } from "./affiliate";

/**
 * Dokąd wysłać kogoś, kto jest już zalogowany i trafił na formularz logowania. Tylko ścieżki na naszej stronie; bez
 * powrotu na samo logowanie (pętla). Administrator domyślnie na pulpit wszystkich portali, konto firmy na swój panel.
 */
export function loggedInTarget(next: string | null | undefined, isAdmin: boolean): string {
  const home = isAdmin ? "/admin" : "/panel";
  const safe = safeRedirectPath(next);
  if (!safe || safe === "/" || safe.startsWith("/logowanie") || (isAdmin && safe === "/panel")) return home;
  return safe;
}

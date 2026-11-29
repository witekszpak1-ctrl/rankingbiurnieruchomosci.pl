/** Strona "Harmonogram": filtry i opisy okresów. Bez bazy, żeby dało się testować. */

export type ActivityUnit = "hour" | "day";

export function parseActivityFilters(sp: Record<string, string | string[] | undefined>): { portal: string; unit: ActivityUnit } {
  const s = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim().slice(0, 40) : "");
  const portal = s(sp.portal);
  return { portal: /^[a-z0-9-]*$/.test(portal) ? portal : "", unit: s(sp.widok) === "dni" ? "day" : "hour" };
}

const DAY = ["ndz.", "pon.", "wt.", "śr.", "czw.", "pt.", "sob."];

/** "2026-11-30 01:00" -> "30.11, 01:00"; "2026-11-30" -> "30.11 (pon.)". Okresy przychodzą już w czasie tajskim. */
export function bucketLabel(bucket: string): string {
  const [date, time] = bucket.split(" ");
  const [, month, day] = date.split("-");
  if (!month || !day) return bucket;
  if (time) return `${day}.${month}, ${time}`;
  return `${day}.${month} (${DAY[new Date(`${date}T12:00:00Z`).getUTCDay()]})`;
}

export const SKIP_CATEGORIES = ["Portal, katalog albo blog", "Hurtownia, sklep albo producent", "Za mało informacji o ofercie", "Urząd, szkoła albo organizacja", "Deweloper", "Zarządca albo wynajem własnych obiektów", "Inna branża albo inny powód", "Odrzucone przez kontrolę jakości"] as const;
export type SkipCategory = (typeof SKIP_CATEGORIES)[number];

/** Grupuje powód pominięcia (tekst od Claude) do analizy. Kolejność reguł ma znaczenie. */
export function skipCategory(code: string, reason: string): SkipCategory {
  if (code && code !== "skipped") return "Odrzucone przez kontrolę jakości";
  const r = reason.toLowerCase();
  if (/portal|katalog|porównywar|porownywar|blog|serwis informacyjny|ogłoszeni|ogloszeni|plebiscyt/.test(r)) return "Portal, katalog albo blog";
  if (/hurtow|sklep|dystrybutor|producent/.test(r)) return "Hurtownia, sklep albo producent";
  if (/brak (potwierdzonych )?fakt|tylko tytu|za mał|za mal|brak informacji/.test(r)) return "Za mało informacji o ofercie";
  if (/urząd|urzad|urzęd|urzed|gmin|\bbip\b|stowarzysz|fundacj|szkoł|szkol|uczeln|uniwersytet/.test(r)) return "Urząd, szkoła albo organizacja";
  if (/deweloper|developer/.test(r)) return "Deweloper";
  if (/zarządc|zarzadc|zarządzając|zarzadzajac|wspólnot|wspolnot|noclegow|własne apartament|wlasne apartament/.test(r)) return "Zarządca albo wynajem własnych obiektów";
  return "Inna branża albo inny powód";
}

/**
 * Języki i adresy stron sprzedażowych flyilo (przebudowa 12.2026). Bez importów z Next: ten plik czyta też middleware.
 * Każda strona sprzedażowa ma przedrostek języka (/pl, /en, /de) i własną nazwę adresu w danym języku.
 * Folder w app/[lang]/ ma zawsze polską nazwę, a middleware przepisuje na nią adresy angielskie i niemieckie.
 */

export const LANGS = ["pl", "en", "de"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "pl";

/** Języki, które mają komplet tłumaczeń (lib/i18n). Pozostałe dają 404 i nie pojawiają się w przełączniku. */
export const READY_LANGS: readonly Lang[] = ["pl"];

/** Ciasteczko z wyborem języka z przełącznika. Przechowuje tylko kod języka. */
export const LANG_COOKIE = "fl_lang";
/** Nagłówek żądania ustawiany przez middleware: język strony dla <html lang>. */
export const LANG_HEADER = "x-fl-lang";

export type RouteKey = "home" | "aplikacje" | "problemy" | "strony-3d" | "realizacje" | "strony";

/** Adres strony w każdym języku, bez przedrostka. null = strona nie istnieje w tym języku. */
export const ROUTES: Record<RouteKey, Record<Lang, string | null>> = {
  home: { pl: "", en: "", de: "" },
  aplikacje: { pl: "aplikacje", en: "apps", de: "apps" },
  problemy: { pl: "aplikacje/problemy", en: "apps/problems", de: "apps/probleme" },
  "strony-3d": { pl: "strony-3d", en: "3d-websites", de: "3d-webseiten" },
  realizacje: { pl: "realizacje", en: "work", de: "projekte" },
  strony: { pl: "strony", en: null, de: null },
};

/**
 * Czy strona ma już nową wersję pod app/[lang]/. Dopóki nie, href() prowadzi pod stary adres albo do sekcji strony głównej.
 * Wątek, który dodaje stronę, zmienia tu swoją wartość na true.
 */
export const NEW_PAGE: Record<RouteKey, boolean> = {
  home: true,
  strony: true,
  aplikacje: true,
  problemy: true,
  "strony-3d": true,
  realizacje: true,
};

/**
 * Stare adresy bez przedrostka, które przekierowują do wersji z przedrostkiem (język z ciasteczka albo z przeglądarki).
 * Klucz trafia tu, gdy nowa strona jest gotowa. Usunięcie klucza przywraca stary adres (np. bez "home" pod "/" wraca dawna strona główna).
 */
export const REDIRECT_OLD: readonly RouteKey[] = ["home", "strony", "aplikacje", "problemy"];

const OLD_PATH: Record<RouteKey, string> = {
  home: "/",
  aplikacje: "/aplikacje",
  problemy: "/aplikacje/problemy",
  "strony-3d": "/strony-3d",
  realizacje: "/realizacje",
  strony: "/strony",
};

export function isLang(v: string | null | undefined): v is Lang {
  return (LANGS as readonly string[]).includes(v ?? "");
}

export function isReady(v: string | null | undefined): v is Lang {
  return (READY_LANGS as readonly string[]).includes(v ?? "");
}

/** Adres strony w danym języku. Gdy strona nie ma jeszcze nowej wersji: stary adres albo sekcja strony głównej. */
export function href(lang: Lang, key: RouteKey, hash?: string): string {
  const h = hash ? `#${hash}` : "";
  const slug = ROUTES[key][lang];
  if (slug === null) return `/${lang}${h}`;
  if (!NEW_PAGE[key]) {
    if (key === "aplikacje" || key === "problemy") return OLD_PATH[key] + h;
    return `/${lang}#${hash ?? (key === "realizacje" ? "realizacje" : "produkty")}`;
  }
  return `/${lang}${slug ? `/${slug}` : ""}${h}`;
}

/** Ścieżka po przedrostku języka ("apps/problems") -> polska nazwa folderu ("aplikacje/problemy"). null = nieznana. */
export function internalPath(lang: Lang, rest: string): string | null {
  const keys = (Object.keys(ROUTES) as RouteKey[]).sort((a, b) => (ROUTES[b][lang]?.length ?? 0) - (ROUTES[a][lang]?.length ?? 0));
  for (const k of keys) {
    const slug = ROUTES[k][lang];
    if (slug === null || slug === "") continue;
    if (rest === slug || rest.startsWith(`${slug}/`)) return ROUTES[k].pl + rest.slice(slug.length);
  }
  return null;
}

/** Stary adres bez przedrostka -> klucz trasy, jeśli ta trasa już przekierowuje. */
export function oldRoute(pathname: string): RouteKey | null {
  const p = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  for (const k of REDIRECT_OLD) if (OLD_PATH[k] === p) return k;
  return null;
}

/** Język dla wejścia bez przedrostka: wybór z ciasteczka, potem język przeglądarki (de, en), inaczej polski. */
export function pickLang(cookie: string | null | undefined, acceptLanguage: string | null | undefined): Lang {
  if (isReady(cookie)) return cookie;
  const prefs = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { code: tag.slice(0, 2).toLowerCase(), q: q ? Number(q) : 1 };
    })
    .filter((p) => p.code && !Number.isNaN(p.q))
    .sort((a, b) => b.q - a.q);
  for (const p of prefs) {
    if (p.code === "pl") return "pl";
    if ((p.code === "de" || p.code === "en") && isReady(p.code)) return p.code;
  }
  return DEFAULT_LANG;
}

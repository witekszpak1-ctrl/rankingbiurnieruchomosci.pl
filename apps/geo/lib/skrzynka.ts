import type { Mail } from "./poczta-repo";
import { isSource, type Source } from "./zgloszenia";

/** Wspólne czyste funkcje obu skrzynek: /admin/zgloszenia i /admin/poczta. Układ: components/skrzynka. */

const TZ = "Asia/Bangkok";
const part = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, ...o }).format(d);
const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);

/** Krótka data na liście: dziś godzina, potem „wczoraj”, dzień i miesiąc, a dla innego roku pełna data. */
export function shortTime(d: Date, now = new Date()): string {
  const day = dayKey(d);
  if (day === dayKey(now)) return part(d, { hour: "2-digit", minute: "2-digit" });
  if (day === dayKey(new Date(now.getTime() - 86_400_000))) return "wczoraj";
  // Blisko przełomu roku sama data dzienna nie myli, rok dopisujemy dopiero przy starszych.
  return part(d, { day: "numeric", month: "short", ...(now.getTime() - d.getTime() > 180 * 86_400_000 ? { year: "numeric" } : {}) });
}

/** Oddziela nową treść maila od cytatu poprzednich wiadomości, który programy pocztowe doklejają na dole. */
export function splitQuote(body: string): { text: string; quote: string | null } {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const at = lines.findIndex((l, i) =>
    /^-{2,}\s*(Original Message|Wiadomość oryginalna|Oryginalna wiadomość|Wiadomość przekazana)/i.test(l)
    || /^_{10,}$/.test(l.trim())
    // „W dniu ... napisał(a):” bywa złamane na dwie linie.
    || (/^(W dniu|Dnia|On|pon\.|wt\.|śr\.|czw\.|pt\.|sob\.|niedz\.)\s/i.test(l) && /(napisał\S*|pisze|wrote):\s*$/i.test(`${l} ${lines[i + 1] ?? ""}`.trim().replace(/:\s*>.*$/, ":")))
    || (l.startsWith(">") && lines.slice(i).every((x) => !x.trim() || x.startsWith(">"))));
  // Cytat od pierwszej linii oznacza, że ktoś pisał pod nim albo w nim: wtedy pokazujemy całość.
  const text = at > 0 ? lines.slice(0, at).join("\n").trim() : "";
  return text ? { text, quote: lines.slice(at).join("\n").trim() || null } : { text: body.trim(), quote: null };
}

export const snippet = (s: string, max = 140) => s.replace(/\s+/g, " ").trim().slice(0, max);

/** Na czym stoi rozmowa przy zgłoszeniu. Automatyczne potwierdzenie się nie liczy, mail, który nie wyszedł, też nie. */
export function threadState(mails: Pick<Mail, "kind" | "direction" | "status">[]): "odpowiedzial" | "odpisane" | null {
  const last = mails.filter((m) => m.kind !== "potwierdzenie" && m.status !== "error" && m.status !== "spam").at(-1);
  return last ? (last.direction === "in" ? "odpowiedzial" : "odpisane") : null;
}

/** Zgłoszenie w adresie: rodzaj i numer, np. `claims-<uuid>`. */
export const itemKey = (r: { source: Source; id: string }) => `${r.source}-${r.id}`;
export function parseItem(v: string | null | undefined): { source: Source; id: string } | null {
  const m = /^([a-z]+)-([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/.exec(v ?? "");
  return m && isSource(m[1]) ? { source: m[1], id: m[2] } : null;
}

/** Adres powrotu z formularza: tylko skrzynki, żeby nikt nie przekierował gdzie indziej. */
export function safeBack(v: string, fallback: "/admin/zgloszenia" | "/admin/poczta"): string {
  return /^\/admin\/(poczta|zgloszenia)(\?[\w=&%.+*~-]*)?$/.test(v) ? v : fallback;
}

export function withParam(href: string, params: Record<string, string>): string {
  const [path, search = ""] = href.split("?");
  const q = new URLSearchParams(search);
  for (const [k, v] of Object.entries(params)) { if (v) q.set(k, v); else q.delete(k); }
  const s = q.toString();
  return `${path}${s ? `?${s}` : ""}`;
}

/** Która pozycja jest otwarta: `id` z kliknięcia, `obok` po załatwieniu poprzedniej (na telefonie zostaje lista), inaczej pierwsza. */
export function neighbour(keys: string[], current: string): string {
  const i = keys.indexOf(current);
  return i < 0 ? "" : (keys[i + 1] ?? keys[i - 1] ?? "");
}

const PL: Record<string, string> = { ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z" };

/** Małe litery bez polskich znaków i akcentów, do porównań i wyszukiwania. */
export function fold(s: string): string {
  return s
    .toLowerCase()
    .replace(/[ąćęłńóśźż]/g, (c) => PL[c] ?? c)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function slugify(s: string): string {
  return fold(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function clip(s: string, n: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t;
}

/** Tekst z formularza: przycięty, bez znaków sterujących, z limitem długości. */
export function field(v: FormDataEntryValue | null | undefined, max: number): string {
  if (typeof v !== "string") return "";
  return v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max);
}

/** Adres e-mail z ukrytym środkiem do pokazania na stronie: w***k@firma.pl. */
export function maskEmail(email: string): string {
  const [user, host] = email.split("@");
  if (!host) return email;
  const u = user.length <= 2 ? `${user[0]}*` : `${user[0]}${"*".repeat(Math.min(user.length - 2, 5))}${user[user.length - 1]}`;
  return `${u}@${host}`;
}

export function formatDate(d: Date): string {
  return d.toLocaleString("pl-PL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" });
}

export function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  const d = n % 10;
  const t = n % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
}

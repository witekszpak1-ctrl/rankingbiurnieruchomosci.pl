import { normalizeDomain } from "./audit";

/**
 * Ustawienia konta klienta: czysta walidacja danych firmy, imienia i zmiany hasła (bez bazy i bez sieci).
 * Zapis i sprawdzenie własności konta jest w settings-repo.ts. Domeny nigdy nie pobieramy: tylko normalizacja
 * (normalizeDomain odrzuca adresy IP, localhost, sieci lokalne, dane logowania i porty).
 */

export const MAX_COMPANY_NAME = 200;
export const MAX_USER_NAME = 120;

const NIP_WEIGHTS = [6, 5, 7, 2, 3, 4, 5, 6, 7];

/** Zostawia same cyfry NIP-u: bez spacji, myślników i przedrostka PL. */
export function cleanNip(input: string): string {
  return input.trim().replace(/^PL/i, "").replace(/[\s-]/g, "");
}

/** NIP: 10 cyfr, suma kontrolna wag 6,5,7,2,3,4,5,6,7 modulo 11 musi dać ostatnią cyfrę (reszta 10 jest niepoprawna). */
export function isValidNip(nip: string): boolean {
  if (!/^[0-9]{10}$/.test(nip)) return false;
  const sum = NIP_WEIGHTS.reduce((acc, w, i) => acc + w * Number(nip[i]), 0);
  const control = sum % 11;
  return control !== 10 && control === Number(nip[9]);
}

export type CompanyValues = { name: string; domain: string | null; nip: string | null };
export type Checked<T> = { ok: true; values: T } | { ok: false; error: string };

/** Zwykłe spacje, bez znaków sterujących; puste po przycięciu = brak. */
function tidy(input: string): string {
  return input.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
}

export function validateCompany(input: { name: string; domain: string; nip: string }): Checked<CompanyValues> {
  const name = tidy(input.name);
  if (!name) return { ok: false, error: "Podaj nazwę firmy." };
  if (name.length > MAX_COMPANY_NAME) return { ok: false, error: `Nazwa firmy może mieć do ${MAX_COMPANY_NAME} znaków.` };

  const rawDomain = input.domain.trim();
  let domain: string | null = null;
  if (rawDomain) {
    domain = normalizeDomain(rawDomain);
    if (!domain) return { ok: false, error: "Adres strony wygląda na niepoprawny. Wpisz zwykłą domenę, np. mojafirma.pl." };
  }

  const rawNip = cleanNip(input.nip);
  let nip: string | null = null;
  if (rawNip) {
    if (!isValidNip(rawNip)) return { ok: false, error: "NIP jest niepoprawny: ma 10 cyfr i poprawną sumę kontrolną." };
    nip = rawNip;
  }
  return { ok: true, values: { name, domain, nip } };
}

export function validateDisplayName(input: string): Checked<{ name: string | null }> {
  const name = tidy(input);
  if (name.length > MAX_USER_NAME) return { ok: false, error: `Imię może mieć do ${MAX_USER_NAME} znaków.` };
  return { ok: true, values: { name: name || null } };
}

/** Zmiana hasła: poprawność obecnego sprawdza akcja (potrzebny hash z bazy). Tu reguły dotyczące wpisanych wartości. */
export function validatePasswordChange(
  input: { current: string; next: string; confirm: string },
  checkNew: (password: string) => string | null,
): { ok: true } | { ok: false; error: string } {
  if (!input.current) return { ok: false, error: "Podaj obecne hasło." };
  const problem = checkNew(input.next);
  if (problem) return { ok: false, error: problem };
  if (input.next !== input.confirm) return { ok: false, error: "Nowe hasło i jego powtórzenie się różnią." };
  if (input.next === input.current) return { ok: false, error: "Nowe hasło musi się różnić od obecnego." };
  return { ok: true };
}

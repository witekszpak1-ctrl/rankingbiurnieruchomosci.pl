"use server";

import { redirect } from "next/navigation";

import { requireUser, validatePassword } from "@/lib/auth";
import { changeUserPassword, updateOwnedAccount, updateUserName } from "@/lib/settings-repo";
import { validateCompany, validateDisplayName, validatePasswordChange } from "@/lib/settings";

const PATH = "/panel/ustawienia";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function field(form: FormData, name: string, max: number): string {
  const v = form.get(name);
  return typeof v === "string" ? v.slice(0, max) : "";
}

/** Wraca na stronę ustawień z komunikatem przy właściwej karcie (sekcja: "uzytkownik", "haslo" albo "firma-<id>"). */
function done(section: string, kind: "error" | "zapisano", message: string): never {
  const q = new URLSearchParams({ sekcja: section, [kind]: message });
  redirect(`${PATH}?${q.toString()}`);
}

export async function saveCompanyAction(form: FormData): Promise<void> {
  const user = await requireUser(PATH);
  const accountId = field(form, "accountId", 40);
  const section = `firma-${accountId}`;
  if (!UUID_RE.test(accountId)) done("uzytkownik", "error", "Nie znaleziono firmy.");
  const checked = validateCompany({ name: field(form, "name", 400), domain: field(form, "domain", 400), nip: field(form, "nip", 40) });
  if (!checked.ok) done(section, "error", checked.error);
  // Własność konta sprawdza samo zapytanie (where owner_user_id): cudze konto daje 0 zmienionych wierszy.
  const saved = await updateOwnedAccount(user.id, accountId, checked.values);
  if (!saved) done("uzytkownik", "error", "Nie znaleziono firmy albo nie masz do niej dostępu.");
  done(section, "zapisano", "Dane firmy zapisane.");
}

export async function saveProfileAction(form: FormData): Promise<void> {
  const user = await requireUser(PATH);
  const checked = validateDisplayName(field(form, "name", 400));
  if (!checked.ok) done("uzytkownik", "error", checked.error);
  await updateUserName(user.id, checked.values.name);
  done("uzytkownik", "zapisano", "Imię zapisane.");
}

export async function changePasswordAction(form: FormData): Promise<void> {
  const user = await requireUser(PATH);
  const input = { current: field(form, "current", 200), next: field(form, "next", 400), confirm: field(form, "confirm", 400) };
  const checked = validatePasswordChange(input, validatePassword);
  if (!checked.ok) done("haslo", "error", checked.error);
  const changed = await changeUserPassword(user.id, input.current, input.next);
  if (!changed) done("haslo", "error", "Obecne hasło jest niepoprawne.");
  done("haslo", "zapisano", "Hasło zmienione.");
}

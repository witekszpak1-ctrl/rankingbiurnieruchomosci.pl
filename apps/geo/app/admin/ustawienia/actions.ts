"use server";

import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth";
import { parsePixelForm, PIXELS, type PixelKey } from "@/lib/pixels";
import { savePortalPixels } from "@/lib/pixels-repo";
import { deleteSecret, saveSecret } from "@/lib/secrets-repo";
import { parseSecretValue, providerByName, secretsKeyProblem } from "@/lib/secrets";

const BASE = "/admin/ustawienia";

function field(form: FormData, name: string, max: number): string {
  const v = form.get(name);
  return typeof v === "string" ? v.slice(0, max) : "";
}

function fail(message: string): never {
  redirect(`${BASE}?error=${encodeURIComponent(message)}`);
}

/** Zapis (albo wymiana) klucza API. Wartość idzie tylko do szyfrowania, nie jest logowana ani odsyłana. */
export async function saveSecretAction(form: FormData): Promise<void> {
  const me = await requireAdmin(BASE);
  const provider = providerByName(field(form, "name", 40));
  if (!provider) fail("Nieznany dostawca.");
  const problem = secretsKeyProblem();
  if (problem) fail(`Nie można zapisać klucza. ${problem}`);
  const parsed = parseSecretValue(provider, field(form, "value", 400));
  if (!parsed.ok) fail(parsed.error);
  try {
    await saveSecret(provider.name, parsed.value, me.email);
  } catch {
    fail("Zapis nie powiódł się (czy migracja 0006 jest zastosowana?).");
  }
  redirect(`${BASE}?ok=${encodeURIComponent(`Zapisano klucz: ${provider.label}.`)}#klucze`);
}

export async function deleteSecretAction(form: FormData): Promise<void> {
  await requireAdmin(BASE);
  const provider = providerByName(field(form, "name", 40));
  if (!provider) fail("Nieznany dostawca.");
  try {
    await deleteSecret(provider.name);
  } catch {
    fail("Usunięcie nie powiodło się (czy migracja 0006 jest zastosowana?).");
  }
  redirect(`${BASE}?ok=${encodeURIComponent(`Usunięto klucz: ${provider.label}.`)}#klucze`);
}

/** Piksele jednego portalu. Wszystkie pola przechodzą ścisłą walidację formatu; puste pole usuwa piksel. */
export async function savePixelsAction(form: FormData): Promise<void> {
  await requireAdmin(BASE);
  const slug = field(form, "slug", 40);
  if (!/^[a-z0-9-]{2,40}$/.test(slug)) fail("Niepoprawny portal.");
  const raw: Partial<Record<PixelKey, string>> = {};
  for (const def of PIXELS) raw[def.key] = field(form, def.key, 60);
  const parsed = parsePixelForm(raw);
  if (!parsed.ok) fail(parsed.error);
  let ok = false;
  try {
    ok = await savePortalPixels(slug, parsed.values);
  } catch {
    fail("Zapis nie powiódł się (czy migracja 0006 jest zastosowana?).");
  }
  if (!ok) fail("Nie znaleziono portalu.");
  redirect(`${BASE}?ok=${encodeURIComponent(`Zapisano piksele portalu: ${slug}.`)}&portal=${encodeURIComponent(slug)}#piksele`);
}

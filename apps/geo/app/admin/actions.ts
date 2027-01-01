"use server";

import { redirect } from "next/navigation";

import { setUserAdmin } from "@/lib/admin-repo";
import { setContactHandled } from "@/lib/contact-repo";
import { parsePortalForm } from "@/lib/master";
import { updatePortal } from "@/lib/master-repo";
import { UUID_RE } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { EMAIL_RE } from "@/lib/email";
import { portalAddress, replySubject, withSignature } from "@/lib/poczta";
import { getMail, getZgloszenieTarget, listMailPortals, setConfirmations, setMailStatus } from "@/lib/poczta-repo";
import { sendPortalMail } from "@/lib/poczta-serwer";
import { isSource, TARGET_STATUSES } from "@/lib/zgloszenia";
import { setZgloszenieStatus } from "@/lib/zgloszenia-repo";

function field(form: FormData, name: string, max = 60): string {
  const v = form.get(name);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** Nadanie albo odebranie uprawnień administratora. Tylko administrator, nigdy dla własnego konta. */
export async function toggleAdminAction(form: FormData): Promise<void> {
  const me = await requireAdmin("/admin/uzytkownicy");
  const userId = field(form, "userId");
  const makeAdmin = field(form, "makeAdmin") === "1";
  if (!UUID_RE.test(userId)) redirect("/admin/uzytkownicy?error=" + encodeURIComponent("Niepoprawny użytkownik."));
  if (userId === me.id) {
    redirect("/admin/uzytkownicy?error=" + encodeURIComponent("Nie możesz zmienić własnych uprawnień administratora."));
  }
  const ok = await setUserAdmin(userId, makeAdmin);
  if (!ok) redirect("/admin/uzytkownicy?error=" + encodeURIComponent("Nie znaleziono użytkownika."));
  redirect(`/admin/uzytkownicy?ok=${makeAdmin ? "nadano" : "odebrano"}`);
}

/** Wiadomość z formularza kontaktowego: oznaczenie jako załatwiona albo przywrócenie do otwartych. */
export async function toggleContactHandledAction(form: FormData): Promise<void> {
  await requireAdmin("/admin/kontakt");
  const id = field(form, "id");
  if (!UUID_RE.test(id)) redirect("/admin/kontakt?error=" + encodeURIComponent("Niepoprawna wiadomość."));
  const ok = await setContactHandled(id, field(form, "handled") === "1");
  if (!ok) redirect("/admin/kontakt?error=" + encodeURIComponent("Nie znaleziono wiadomości."));
  redirect("/admin/kontakt");
}

/** Zgłoszenie z portalu: załatwione, odrzucone albo z powrotem nowe. Powrót na skrzynkę z tymi samymi filtrami. */
export async function setZgloszenieStatusAction(form: FormData): Promise<void> {
  const me = await requireAdmin("/admin/zgloszenia");
  const source = field(form, "source", 20);
  const id = field(form, "id");
  const status = field(form, "status", 20);
  const wanted = field(form, "back", 200);
  const back = /^\/admin\/zgloszenia(\?[a-z0-9=&-]*)?$/.test(wanted) ? wanted : "/admin/zgloszenia";
  const fail = (text: string) => redirect(`${back}${back.includes("?") ? "&" : "?"}error=${encodeURIComponent(text)}`);
  if (!isSource(source) || !UUID_RE.test(id) || !TARGET_STATUSES[source].includes(status)) return fail("Niepoprawne zgłoszenie.");
  const ok = await setZgloszenieStatus(source, id, status, me.email);
  if (!ok) return fail("Nie znaleziono zgłoszenia.");
  redirect(back);
}

/** Edycja rejestru portali (domena, status, notatki). Tylko administrator; slug z ukrytego pola jest walidowany. */
export async function updatePortalAction(form: FormData): Promise<void> {
  await requireAdmin("/admin/portale");
  const slug = field(form, "slug", 40);
  if (!/^[a-z0-9-]{2,40}$/.test(slug)) redirect("/admin/portale?error=" + encodeURIComponent("Niepoprawny portal."));
  const parsed = parsePortalForm({ domain: field(form, "domain", 300), status: field(form, "status", 20), notes: field(form, "notes", 1000) });
  if (!parsed.ok) redirect("/admin/portale?error=" + encodeURIComponent(parsed.error));
  let ok = false;
  try {
    ok = await updatePortal(slug, { domain: parsed.domain, status: parsed.status, notes: parsed.notes });
  } catch {
    redirect("/admin/portale?error=" + encodeURIComponent("Zapis nie powiódł się (czy migracja 0005 jest zastosowana?)."));
  }
  if (!ok) redirect("/admin/portale?error=" + encodeURIComponent("Nie znaleziono portalu."));
  redirect(`/admin/portale?ok=${encodeURIComponent(slug)}`);
}

/** Poczta portali: nowy mail, odpowiedź na mail albo na zgłoszenie. Zawsze z adresu portalu, z jego podpisem. */
export async function sendPortalMailAction(form: FormData): Promise<void> {
  const me = await requireAdmin("/admin/poczta");
  const wanted = field(form, "back", 200);
  const back = /^\/admin\/(poczta|zgloszenia)(\?[a-z0-9=&-]*)?$/.test(wanted) ? wanted : "/admin/poczta";
  const go = (key: "ok" | "error", text: string): never => redirect(`${back}${back.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(text)}`);
  const text = field(form, "text", 20_000).replace(/\r\n/g, "\n");
  if (text.length < 2) go("error", "Wpisz treść wiadomości.");
  const mailId = field(form, "mail");
  const source = field(form, "source", 20);
  const id = field(form, "id");
  const replied = UUID_RE.test(mailId) ? await getMail(mailId) : null;
  const target = isSource(source) && UUID_RE.test(id) ? await getZgloszenieTarget(source, id) : null;
  const to = replied ? (replied.direction === "in" ? replied.from : replied.to) : (target?.email ?? field(form, "to", 254));
  if (!EMAIL_RE.test(to)) go("error", "Podaj poprawny adres e-mail odbiorcy.");
  // Portal z formularza ma pierwszeństwo, bo starsze zgłoszenia mogą go nie mieć.
  const slug = field(form, "portal", 40) || replied?.portal || target?.portal || "";
  const portal = (await listMailPortals()).find((p) => p.slug === slug);
  if (!portal) return go("error", "Wybierz portal, z którego ma wyjść wiadomość.");
  const link = replied?.source ? { source: replied.source, sourceId: replied.sourceId } : target && isSource(source) ? { source, sourceId: id } : {};
  const subject = replied ? replySubject(replied.subject) : field(form, "subject", 300) || (target?.firmName ? `Odpowiedź na zgłoszenie: ${target.firmName}` : "Odpowiedź na Twoją wiadomość");
  const error = await sendPortalMail({ portal, to, subject, text: withSignature(portal, text), kind: replied || target ? "odpowiedz" : "mail", ...link, inReplyTo: replied?.messageId, actor: me.email });
  if (error) go("error", error);
  if (replied?.status === "new") await setMailStatus(replied.id, "read");
  go("ok", `Wysłane z ${portalAddress(portal)}.`);
}

export async function setMailStatusAction(form: FormData): Promise<void> {
  await requireAdmin("/admin/poczta");
  const id = field(form, "id");
  const status = field(form, "status", 10);
  const wanted = field(form, "back", 200);
  if (UUID_RE.test(id) && (status === "new" || status === "read" || status === "spam")) await setMailStatus(id, status);
  redirect(/^\/admin\/poczta(\?[a-z0-9=&-]*)?$/.test(wanted) ? wanted : "/admin/poczta");
}

export async function setConfirmationsAction(form: FormData): Promise<void> {
  await requireAdmin("/admin/poczta");
  await setConfirmations(field(form, "on") === "1");
  redirect("/admin/poczta");
}

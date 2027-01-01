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
import {
  addCity, CITY_ACTIONS, cleanPrompt, FIRM_ACTIONS, isCityAction, isFirmAction, setCityQueue, setDescribePrompt, setDomainDecision, setFirmStatus,
} from "@/lib/portal-zarzadzanie";
import { loadFirm } from "@/lib/portal-detail-repo";
import { itemKey, safeBack, withParam } from "@/lib/skrzynka";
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

/** Zgłoszenie z portalu: załatwione, odrzucone albo z powrotem nowe. Powrót na skrzynkę z tymi samymi filtrami i z przyciskiem „Cofnij”. */
export async function setZgloszenieStatusAction(form: FormData): Promise<void> {
  const me = await requireAdmin("/admin/zgloszenia");
  const source = field(form, "source", 20);
  const id = field(form, "item");
  const status = field(form, "status", 20);
  const back = safeBack(field(form, "back", 600), "/admin/zgloszenia");
  const fail = (text: string) => redirect(withParam(back, { error: text }));
  if (!isSource(source) || !UUID_RE.test(id) || !TARGET_STATUSES[source].includes(status)) return fail("Niepoprawne zgłoszenie.");
  const ok = await setZgloszenieStatus(source, id, status, me.email);
  if (!ok) return fail("Nie znaleziono zgłoszenia.");
  redirect(status === "new" ? back : withParam(back, { zamkniete: itemKey({ source, id }) }));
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

/**
 * Poczta portali: nowy mail, odpowiedź na mail albo na zgłoszenie. Zawsze z adresu portalu, z jego podpisem.
 * Błąd wraca do formularza (components/skrzynka/Composer.tsx), żeby wpisana treść nie zginęła.
 */
export async function sendPortalMailAction(_prev: { error: string | null }, form: FormData): Promise<{ error: string | null }> {
  const me = await requireAdmin("/admin/poczta");
  const fail = (error: string) => ({ error });
  const back = safeBack(field(form, "back", 600), "/admin/poczta");
  const text = field(form, "text", 20_000).replace(/\r\n/g, "\n");
  if (text.length < 2) return fail("Wpisz treść wiadomości.");
  const mailId = field(form, "mail");
  const source = field(form, "source", 20);
  const id = field(form, "item");
  const replied = UUID_RE.test(mailId) ? await getMail(mailId) : null;
  const target = isSource(source) && UUID_RE.test(id) ? await getZgloszenieTarget(source, id) : null;
  const to = replied ? (replied.direction === "in" ? replied.from : replied.to) : (target?.email ?? field(form, "to", 254));
  if (!EMAIL_RE.test(to)) return fail("Podaj poprawny adres e-mail odbiorcy.");
  // Portal z formularza ma pierwszeństwo, bo starsze zgłoszenia mogą go nie mieć.
  const slug = field(form, "portal", 40) || replied?.portal || target?.portal || "";
  const portal = (await listMailPortals()).find((p) => p.slug === slug);
  if (!portal) return fail("Wybierz portal, z którego ma wyjść wiadomość.");
  const link = replied?.source ? { source: replied.source, sourceId: replied.sourceId } : target && isSource(source) ? { source, sourceId: id } : {};
  const subject = replied ? replySubject(replied.subject) : field(form, "subject", 300) || (target?.firmName ? `Odpowiedź na zgłoszenie: ${target.firmName}` : "Odpowiedź na Twoją wiadomość");
  const error = await sendPortalMail({ portal, to, subject, text: withSignature(portal, text), kind: replied || target ? "odpowiedz" : "mail", ...link, inReplyTo: replied?.messageId, actor: me.email });
  if (error) return fail(error);
  if (replied?.status === "new") await setMailStatus(replied.id, "read");
  const ok = `Wysłane z ${portalAddress(portal)}.`;
  if (target && isSource(source) && field(form, "close", 1) === "1") {
    // Mail już wyszedł, więc nieudana zmiana statusu nie może wyglądać jak nieudana wysyłka.
    const closed = await setZgloszenieStatus(source, id, "done", me.email).catch(() => false);
    if (closed) redirect(withParam(safeBack(field(form, "next", 600), "/admin/zgloszenia"), { ok, zamkniete: itemKey({ source, id }) }));
    redirect(withParam(back, { ok: `${ok} Nie udało się oznaczyć zgłoszenia jako załatwione, zrób to przyciskiem.` }));
  }
  redirect(withParam(back, { ok }));
}

export async function setMailStatusAction(form: FormData): Promise<void> {
  await requireAdmin("/admin/poczta");
  const id = field(form, "item");
  const status = field(form, "status", 10);
  if (UUID_RE.test(id) && (status === "new" || status === "read" || status === "spam")) await setMailStatus(id, status);
  redirect(safeBack(field(form, "back", 600), "/admin/poczta"));
}

export async function setConfirmationsAction(form: FormData): Promise<void> {
  await requireAdmin("/admin/poczta");
  await setConfirmations(field(form, "on") === "1");
  redirect("/admin/poczta");
}

// Pole z identyfikatorem nazywa się „item”, nie „id”: React gubi wartość klikniętego przycisku, gdy formularz ma pole o nazwie „id”.
const SLUG_RE = /^[a-z0-9-]{2,40}$/;
const NO_MIGRATION = "Zapis nie powiódł się (czy migracja 0022 jest zastosowana?).";

/** Powrót na stronę portalu z tymi samymi filtrami; obcy adres z formularza jest ignorowany. */
function portalBack(form: FormData, slug: string, fallback: string) {
  const root = `/admin/portale/${slug}/`;
  const wanted = field(form, "back", 300);
  const [path, search = ""] = wanted.split("?");
  const back = path.startsWith(root) && /^[a-z0-9/-]+$/.test(path) ? path : root + fallback;
  return (key: "ok" | "error", text: string): never => {
    const params = new URLSearchParams(back === path ? search : "");
    params.delete("ok");
    params.delete("error");
    params.set(key, text);
    redirect(`${back}?${params}`);
  };
}

/** Firma w portalu: do katalogu, ukryta albo usunięta. Na stronie portalu widać to po najwyżej 5 minutach. */
export async function setFirmStatusAction(form: FormData): Promise<void> {
  const me = await requireAdmin("/admin/portale");
  const slug = field(form, "slug", 40);
  if (!SLUG_RE.test(slug)) redirect("/admin/portale");
  const id = field(form, "item");
  const action = field(form, "action", 20);
  const go = portalBack(form, slug, "firmy");
  if (!UUID_RE.test(id) || !isFirmAction(action)) return go("error", "Niepoprawna firma.");
  let error: string | null;
  try {
    const firm = await loadFirm(slug, id);
    error = firm ? await setFirmStatus(slug, id, action, firm.firm.firmName, field(form, "force") === "1", me.email) : "Nie znaleziono firmy w tym portalu.";
  } catch {
    error = NO_MIGRATION;
  }
  go(error ? "error" : "ok", error ?? `${FIRM_ACTIONS[action]} Na portalu widać to po najwyżej 5 minutach.`);
}

export async function setDomainDecisionAction(form: FormData): Promise<void> {
  const me = await requireAdmin("/admin/portale");
  const slug = field(form, "slug", 40);
  if (!SLUG_RE.test(slug)) redirect("/admin/portale");
  const id = field(form, "item");
  const decision = field(form, "decision", 10);
  const go = portalBack(form, slug, "domeny");
  if (!UUID_RE.test(id) || (decision !== "approve" && decision !== "reject")) return go("error", "Niepoprawna domena.");
  const error = await setDomainDecision(slug, id, decision === "approve", me.email).catch(() => NO_MIGRATION);
  go(error ? "error" : "ok", error ?? (decision === "approve" ? "Strona zatwierdzona." : "Strona odrzucona."));
}

export async function setCityQueueAction(form: FormData): Promise<void> {
  const me = await requireAdmin("/admin/portale");
  const slug = field(form, "slug", 40);
  if (!SLUG_RE.test(slug)) redirect("/admin/portale");
  const go = portalBack(form, slug, "miasta");
  const action = field(form, "action", 10);
  if (action === "add") {
    const name = field(form, "name", 60).replace(/\s+/g, " ");
    const error = await addCity(slug, name, me.email).catch(() => NO_MIGRATION);
    return go(error ? "error" : "ok", error ?? `Miasto ${name} jest na liście, szukanie włączone.`);
  }
  const id = field(form, "item");
  if (!UUID_RE.test(id) || !isCityAction(action)) return go("error", "Niepoprawne miasto.");
  const error = await setCityQueue(slug, id, action, me.email).catch(() => NO_MIGRATION);
  go(error ? "error" : "ok", error ?? CITY_ACTIONS[action]);
}

export async function setDescribePromptAction(form: FormData): Promise<void> {
  const me = await requireAdmin("/admin/prompt");
  const reset = field(form, "action", 10) === "reset";
  const text = reset ? null : cleanPrompt(field(form, "text", 25_000));
  const error = await setDescribePrompt(text, me.email).catch(() => NO_MIGRATION);
  redirect(`/admin/prompt?${error ? "error" : "ok"}=${encodeURIComponent(error ?? (reset ? "Przywrócono wersję domyślną." : "Zapisano. Nowy prompt działa od najbliższej sesji pisania opisów."))}`);
}

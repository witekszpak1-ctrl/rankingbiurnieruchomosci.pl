import { ImapFlow } from "imapflow";
import { simpleParser, type AddressObject } from "mailparser";

import { crmStatsConfig } from "./crm-traffic";
import { confirmation, isAutomatic, parseLogin, POCZTA_SECRET, portalAddress, portalFrom, type PortalMail, portalOf } from "./poczta";
import * as repo from "./poczta-repo";
import { getSecret } from "./secrets-repo";
import { smtpSend, SmtpError } from "./smtp";
import type { Source } from "./zgloszenia";
import { crmSend } from "./zgloszenia-mail";

/** Rozmowa z serwerem poczty: wysyłka z adresu portalu, odbiór i potwierdzenia. Hasło bierzemy z geo.secrets, nigdy nie trafia do logów. */

const HOST = process.env.POCZTA_HOST || "h61.seohost.pl";
const EVERY_MS = 2 * 60_000;
const FIRST_DAYS = 14;
const MAX_PER_RUN = 100;
/** Od kiedy dociągamy starsze maile (portale ruszyły w listopadzie 2026). */
const OLDER_SINCE = new Date("2026-11-01T00:00:00Z");

const login = async () => parseLogin(await getSecret(POCZTA_SECRET));
/** Czy hasło do skrzynki jest zapisane i da się je odczytać. */
export const mailReady = async () => Boolean(await login().catch(() => null));

/** Czy można wysyłać: hasło jest zapisane, a ostatni odbiór poczty (to samo hasło) udał się w ostatnich 15 minutach. */
export async function mailWorks(now = new Date()): Promise<boolean> {
  if (!(await mailReady())) return false;
  const s = await repo.mailState();
  return !s.error && Boolean(s.lastOk && now.getTime() - s.lastOk.getTime() < 15 * 60_000);
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const html = (text: string) =>
  `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#222">${text.split(/\n{2,}/).map((p) => `<p style="margin:0 0 14px">${esc(p).replace(/\n/g, "<br>")}</p>`).join("")}</div>`;

type Out = { portal: PortalMail; to: string; subject: string; text: string; kind: "potwierdzenie" | "odpowiedz" | "mail"; source?: Source | null; sourceId?: string | null; inReplyTo?: string | null; actor?: string | null; /** Gotowy wygląd zamiast zwykłego tekstu. */ html?: string; /** Inna nazwa nadawcy przy tym samym adresie portalu. */ fromName?: string; unsubscribe?: string };

/** Wysyła mail z adresu portalu i zapisuje go w bazie. Zwraca błąd do pokazania albo null. Zapis jest przed wysyłką, więc nic nie pójdzie dwa razy. */
export async function sendPortalMail(m: Out): Promise<string | null> {
  const auth = await login();
  if (!auth) return "Brak hasła do skrzynki. Wpisz je w Ustawieniach, w polu „Poczta portali”.";
  const id = await repo.insertMail({
    portal: m.portal.slug, direction: "out", kind: m.kind, source: m.source, sourceId: m.sourceId, from: portalAddress(m.portal), to: m.to, subject: m.subject, body: m.text, status: "sending", actor: m.actor,
  });
  if (!id) return null;
  try {
    const raw = await smtpSend({ host: HOST, port: 465, ...auth }, { from: m.fromName ? `${m.fromName} <${portalAddress(m.portal)}>` : portalFrom(m.portal), to: m.to, subject: m.subject, text: m.text, html: m.html ?? html(m.text), inReplyTo: m.inReplyTo, unsubscribe: m.unsubscribe });
    await repo.markSent(id, raw.match(/^Message-ID: (.+)$/m)?.[1].trim() ?? null, null);
    return null;
  } catch (e) {
    const error = e instanceof SmtpError ? e.message : "Wysyłka nie powiodła się.";
    await repo.markSent(id, null, error);
    return error;
  }
}

export async function sendConfirmations(): Promise<number> {
  const waiting = await repo.listUnconfirmed();
  if (!waiting.length || !(await mailReady())) return 0;
  const portals = new Map((await repo.listMailPortals()).map((p) => [p.slug, p]));
  let n = 0;
  for (const z of waiting) {
    const portal = portals.get(z.portal);
    if (!portal) continue;
    const error = await sendPortalMail({ portal, to: z.email, ...confirmation(portal, z.source, z.firmName), kind: "potwierdzenie", source: z.source, sourceId: z.id });
    if (error) console.error("[poczta] potwierdzenie nie wyszło");
    else n++;
  }
  return n;
}

const PAUSE_MS = 5000;

/** Wysyła odpowiedzi zatwierdzone w bazie, po jednej. Pierwszy błąd kończy rundę i wstrzymuje resztę do następnej. Zwraca liczbę wysłanych. */
export async function sendApproved(pauseMs = PAUSE_MS): Promise<number> {
  const auth = await login();
  if (!auth) return 0;
  const portals = new Map((await repo.listMailPortals()).map((p) => [p.slug, p]));
  let n = 0;
  for (let m = await repo.claimApproved(); m; m = await repo.claimApproved()) {
    const portal = portals.get(m.portal);
    if (!portal) {
      await repo.markSent(m.id, null, "Portal nie ma adresu e-mail.");
      return n;
    }
    try {
      const raw = await smtpSend({ host: HOST, port: 465, ...auth }, { from: portalFrom(portal), to: m.to, subject: m.subject, text: m.body, html: html(m.body), inReplyTo: m.inReplyTo });
      await repo.markSent(m.id, raw.match(/^Message-ID: (.+)$/m)?.[1].trim() ?? null, null);
      n++;
    } catch (e) {
      await repo.markSent(m.id, null, e instanceof SmtpError ? e.message : "Wysyłka nie powiodła się.");
      console.error("[poczta] zatwierdzona odpowiedź nie wyszła");
      return n;
    }
    await new Promise((r) => setTimeout(r, pauseMs));
  }
  return n;
}

const addresses = (a: AddressObject | AddressObject[] | undefined) => (Array.isArray(a) ? a : a ? [a] : []).flatMap((x) => x.value.map((v) => v.address ?? ""));

/** Zamienia surowy mail na wiersz bazy. Bez portalu w odbiorcach i bez wątku portal zostaje pusty. */
export async function parseIncoming(raw: Buffer, portals: PortalMail[], findThread = repo.findThread): Promise<repo.NewMail> {
  const p = await simpleParser(raw, { skipImageLinks: true });
  const header = (name: string) => p.headerLines.filter((h) => h.key === name).map((h) => h.line.slice(name.length + 1).trim());
  const from = addresses(p.from)[0]?.toLowerCase() || "nieznany";
  const to = addresses(p.to);
  const refs = [p.inReplyTo, ...(Array.isArray(p.references) ? p.references : [p.references])].filter((x): x is string => Boolean(x));
  const thread = await findThread(refs, from);
  const subject = p.subject || "(bez tematu)";
  const portal = portalOf([...to, ...addresses(p.cc), ...header("envelope-to"), ...header("x-original-to"), ...header("delivered-to")], portals);
  return {
    portal: portal?.slug ?? thread?.portal ?? null, direction: "in", kind: "odebrany", source: thread?.source, sourceId: thread?.sourceId, messageId: p.messageId, from, fromName: p.from?.value[0]?.name || null,
    to: to.join(", ") || "-", subject, body: (p.text ?? "").replace(/\r/g, "").trim(), attachments: p.attachments.map((a) => ({ name: a.filename ?? "plik", size: a.size })),
    status: isAutomatic({ from, subject, autoSubmitted: header("auto-submitted")[0] }) ? "read" : "new", createdAt: p.date && p.date < new Date() ? p.date : new Date(),
  };
}

/** Pobiera nowe maile. Skrzynkę otwieramy tylko do odczytu, więc na serwerze poczty nic nie znika. */
export async function fetchMail(): Promise<repo.NewMail[]> {
  const auth = await login();
  if (!auth) return [];
  const state = await repo.mailState();
  let { uidValidity, lastUid } = state;
  const fresh: repo.NewMail[] = [];
  const client = new ImapFlow({ host: HOST, port: 993, secure: true, auth, logger: false, connectionTimeout: 20_000, socketTimeout: 60_000 });
  client.on("error", () => {}); // Błąd gniazda po zakończeniu nie może wywrócić serwera.
  let error: string | null = null;
  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX", { readOnly: true });
    try {
      const validity = client.mailbox ? String(client.mailbox.uidValidity) : "0";
      if (uidValidity !== validity) { uidValidity = validity; lastUid = 0; }
      const found = (await client.search(lastUid ? { uid: `${lastUid + 1}:*` } : { since: new Date(Date.now() - FIRST_DAYS * 86_400_000) }, { uid: true })) || [];
      const uids = found.filter((u) => u > lastUid).sort((a, b) => a - b).slice(0, MAX_PER_RUN);
      const portals = uids.length ? await repo.listMailPortals() : [];
      if (uids.length) {
        for await (const msg of client.fetch(uids, { uid: true, source: true }, { uid: true })) {
          if (!msg.source) continue;
          const mail = await parseIncoming(msg.source, portals);
          // Mail spoza portali (np. na sam adres skrzynki) też zapisujemy, jako „bez portalu”.
          if ((await repo.insertMail({ ...mail, boxKey: `${validity}-${msg.uid}` })) && mail.status === "new") fresh.push(mail);
          lastUid = Math.max(lastUid, msg.uid);
        }
      }
    } finally {
      lock.release();
    }
    await client.logout().catch(() => {});
  } catch (e) {
    client.close();
    const x = e as { authenticationFailed?: boolean; code?: string };
    error = x.authenticationFailed ? "Serwer poczty odrzucił login albo hasło." : `Nie udało się pobrać poczty (${x.code ?? "błąd"}).`;
  }
  await repo.saveFetchState({ uidValidity, lastUid, error });
  return fresh;
}

/** Które maile ze skrzynki trzeba dociągnąć: już minięte przez zwykły odbiór i jeszcze niezapisane w bazie. */
export const missingUids = (found: number[], lastUid: number, validity: string, saved: Set<string>) =>
  found.filter((u) => u <= lastUid && !saved.has(`${validity}-${u}`)).sort((a, b) => a - b);

/**
 * Dociąga maile starsze niż pierwszy odbiór (FIRST_DAYS), bo biura pisały na info@ przed podłączeniem skrzynki. Tylko odczyt,
 * bez powiadomień. Nie rusza stanu zwykłego odbioru. Zwraca liczbę dopisanych albo null, gdy trzeba spróbować później.
 */
export async function fetchOlderMail(): Promise<number | null> {
  const auth = await login();
  const { uidValidity, lastUid } = await repo.mailState();
  if (!auth || !uidValidity || !lastUid) return null;
  let n = 0;
  const client = new ImapFlow({ host: HOST, port: 993, secure: true, auth, logger: false, connectionTimeout: 20_000, socketTimeout: 60_000 });
  client.on("error", () => {});
  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX", { readOnly: true });
    try {
      if (!client.mailbox || String(client.mailbox.uidValidity) !== uidValidity) return null;
      const found = (await client.search({ since: OLDER_SINCE }, { uid: true })) || [];
      const uids = missingUids(found, lastUid, uidValidity, await repo.savedBoxKeys());
      const portals = uids.length ? await repo.listMailPortals() : [];
      for (let i = 0; i < uids.length; i += MAX_PER_RUN) {
        for await (const msg of client.fetch(uids.slice(i, i + MAX_PER_RUN), { uid: true, source: true }, { uid: true })) {
          if (msg.source && (await repo.insertMail({ ...(await parseIncoming(msg.source, portals)), boxKey: `${uidValidity}-${msg.uid}` }))) n++;
        }
      }
    } finally {
      lock.release();
    }
    await client.logout().catch(() => {});
    return n;
  } finally {
    client.close();
  }
}

/** Powiadomienie do Witka tą samą drogą co o zgłoszeniach. Bez treści i adresu nadawcy, te są tylko w panelu. */
async function notify(mails: repo.NewMail[]): Promise<void> {
  const config = crmStatsConfig();
  if (!config || !mails.length) return;
  const names = new Map((await repo.listMailPortals()).map((p) => [p.slug, p.domain]));
  const lines = mails.map((m) => `${names.get(m.portal ?? "") ?? "bez portalu"}: nowa wiadomość e-mail`);
  await crmSend(config, mails.length === 1 ? `Nowy mail: ${names.get(mails[0].portal ?? "") ?? "poczta portali"}` : `Nowe maile na portalach: ${mails.length}`, [...lines, "Poczta portali: https://aistats.pl/admin/poczta"]);
}

const g = globalThis as unknown as { __pocztaTimer?: NodeJS.Timeout };

/** Uruchamiane raz przy starcie serwera. Kolejna runda rusza po końcu poprzedniej. */
export function startPoczta(): void {
  if (g.__pocztaTimer) return;
  let day = "";
  let older = false;
  const step = async (name: string, fn: () => Promise<unknown>) => {
    try { await fn(); } catch (e) {
      const code = e && typeof e === "object" && "code" in e ? String((e as { code?: unknown }).code) : "";
      if (code !== "42P01") console.error(`[poczta] ${name}`, code || (e instanceof Error ? e.name : "błąd")); // 42P01: migracja 0021 jeszcze czeka
    }
  };
  const round = async () => {
    await step("potwierdzenia", sendConfirmations);
    await step("zatwierdzone odpowiedzi", () => sendApproved());
    await step("odbiór", async () => notify(await fetchMail()));
    if (!older) await step("starsze maile", async () => {
      const n = await fetchOlderMail();
      older = n !== null;
      if (n) console.log(`[poczta] dociągnięte starsze maile: ${n}`);
    });
    const today = new Date().toISOString().slice(0, 10);
    if (day !== today) await step("usuwanie starych", async () => { await repo.purgeOldMail(); day = today; });
    g.__pocztaTimer = setTimeout(round, EVERY_MS);
  };
  g.__pocztaTimer = setTimeout(round, 30_000);
}

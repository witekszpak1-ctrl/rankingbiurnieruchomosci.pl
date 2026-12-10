import { ImapFlow } from "imapflow";
import { simpleParser, type AddressObject } from "mailparser";
import { imapConfig } from "./config";
import { db } from "./db";
import { loadSettings } from "./settings";
import { listAnalyses, type Analysis } from "./store";

/**
 * Poczta przychodząca (Witek 10.12.2026): odpowiedzi firm na maile z linkami do stron trafiają do skrzynki
 * info@flyilo.com (seohost). Serwer pobiera je przez IMAP (domyślnie te same dane co SMTP, port 993) i zapisuje
 * w bazie jako rekordy "inmail", a panel /admin/poczta je pokazuje i łączy z firmą (adres nadawcy albo domena).
 * Skrzynkę otwieramy tylko do odczytu: na serwerze poczty nic nie znika i nic nie zmienia stanu "przeczytane".
 * Treść pokazujemy jako zwykły tekst (bez HTML z maila), więc obcy mail nie wstrzyknie nic do panelu.
 */

export type InMail = {
  id: string; // <uidValidity>-<uid>
  uid: number;
  messageId: string | null;
  from: string; // adres nadawcy (małe litery)
  fromName: string;
  to: string;
  subject: string;
  text: string;
  attachments: { name: string; size: number; type: string }[];
  date: number; // data z nagłówka maila
  /** Firma, z którą łączymy maila: analiza (karta klienta /admin/klienci/<id>) i nazwa. */
  firm: { analysisId: string; name: string; by: "email" | "domena" } | null;
  readAt: number | null;
  createdAt: number;
};

export type InboxState = { uidValidity: string | null; lastUid: number; lastRun: number | null; lastOk: number | null; error: string | null; fetched: number };

const STATE_ID = "poczta-odbior";
const FIRST_DAYS = 60; // przy pierwszym pobraniu bierzemy maile z ostatnich 60 dni
const MAX_PER_RUN = 200;
const MAX_TEXT = 60_000;

const g = globalThis as unknown as { __stronyImapRun?: Promise<InboxState> | null; __stronyImapTimer?: NodeJS.Timeout };

export async function inboxState(): Promise<InboxState> {
  const r = await db.get<InboxState>("setting", STATE_ID);
  return r?.data ?? { uidValidity: null, lastUid: 0, lastRun: null, lastOk: null, error: null, fetched: 0 };
}

async function saveState(s: InboxState) {
  await db.put("setting", STATE_ID, null, s);
}

export async function listInMails(limit = 300): Promise<InMail[]> {
  const rows = (await db.list<InMail>("inmail", { limit })).map((r) => r.data);
  return rows.sort((a, b) => b.date - a.date);
}

export async function getInMail(id: string): Promise<InMail | null> {
  if (!id) return null;
  return (await db.get<InMail>("inmail", id))?.data ?? null;
}

export async function markInMail(id: string, read: boolean): Promise<void> {
  const m = await getInMail(id);
  if (!m) return;
  m.readAt = read ? (m.readAt ?? Date.now()) : null;
  await db.put("inmail", m.id, null, m, m.createdAt);
}

export async function countUnread(): Promise<number> {
  return (await listInMails(500)).filter((m) => !m.readAt).length;
}

/** Popularne skrzynki: po samej domenie nie łączymy (gmail.com to nie firma). */
const FREE = new Set(["gmail.com", "googlemail.com", "wp.pl", "o2.pl", "onet.pl", "onet.eu", "op.pl", "interia.pl", "interia.eu", "poczta.fm", "yahoo.com", "outlook.com", "hotmail.com", "live.com", "icloud.com", "me.com", "tlen.pl", "gazeta.pl", "vp.pl", "proton.me", "protonmail.com", "int.pl", "spoko.pl", "buziaczek.pl", "autograf.pl"]);

const bare = (d: string) => d.toLowerCase().replace(/^www\./, "");

/** Do jakiej firmy należy nadawca: dokładny adres z analizy (kontakt albo mail do firmy), a potem domena strony. */
export function matchFirm(from: string, analyses: Analysis[]): InMail["firm"] {
  const addr = from.toLowerCase();
  const name = (a: Analysis) => a.contact?.name || a.domain;
  const byMail = analyses.find((a) => a.contact?.email?.toLowerCase() === addr || a.outreach?.to?.toLowerCase() === addr);
  if (byMail) return { analysisId: byMail.id, name: name(byMail), by: "email" };
  const dom = bare(addr.split("@")[1] ?? "");
  if (!dom || FREE.has(dom)) return null;
  const byDom = analyses.find((a) => {
    const d = bare(a.domain || "");
    return d && (d === dom || d.endsWith(`.${dom}`) || dom.endsWith(`.${d}`));
  });
  return byDom ? { analysisId: byDom.id, name: name(byDom), by: "domena" } : null;
}

function firstAddr(a: AddressObject | AddressObject[] | undefined): { address: string; name: string } {
  const obj = Array.isArray(a) ? a[0] : a;
  const v = obj?.value?.[0];
  return { address: (v?.address ?? "").toLowerCase(), name: v?.name ?? "" };
}

function allAddr(a: AddressObject | AddressObject[] | undefined): string {
  const list = Array.isArray(a) ? a : a ? [a] : [];
  return list.map((x) => x.text).join(", ");
}

/** Pobiera nowe maile ze skrzynki. Jedno pobieranie naraz; kolejne wywołanie w trakcie czeka na to samo. */
export function fetchInbox(): Promise<InboxState> {
  g.__stronyImapRun ??= run().finally(() => {
    g.__stronyImapRun = null;
  });
  return g.__stronyImapRun;
}

async function run(): Promise<InboxState> {
  const state = await inboxState();
  const cfg = imapConfig();
  state.lastRun = Date.now();
  if (!cfg) {
    state.error = "Brak ustawień poczty (serwer, login i hasło skrzynki w Ustawieniach).";
    await saveState(state);
    return state;
  }
  const client = new ImapFlow({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.port !== 143,
    auth: { user: cfg.user, pass: cfg.pass },
    logger: false,
    socketTimeout: 60_000,
    connectionTimeout: 20_000,
  });
  client.on("error", () => {}); // błąd gniazda po zakończeniu nie może wywrócić serwera
  let fetched = 0;
  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX", { readOnly: true });
    try {
      const box = client.mailbox;
      const validity = box ? String(box.uidValidity) : "0";
      if (state.uidValidity !== validity) {
        state.uidValidity = validity;
        state.lastUid = 0;
      }
      let uids: number[];
      if (state.lastUid > 0) {
        uids = ((await client.search({ uid: `${state.lastUid + 1}:*` }, { uid: true })) || []).filter((u) => u > state.lastUid);
      } else {
        uids = (await client.search({ since: new Date(Date.now() - FIRST_DAYS * 86400_000) }, { uid: true })) || [];
      }
      uids.sort((a, b) => a - b);
      uids = uids.slice(0, MAX_PER_RUN);
      if (uids.length) {
        const analyses = await listAnalyses(2000).catch(() => [] as Analysis[]);
        for await (const msg of client.fetch(uids, { uid: true, source: true, internalDate: true }, { uid: true })) {
          if (!msg.source) continue;
          const id = `${validity}-${msg.uid}`;
          const exists = await db.get<InMail>("inmail", id);
          if (!exists) {
            const p = await simpleParser(msg.source, { skipImageLinks: true });
            const from = firstAddr(p.from);
            const internal = msg.internalDate ? new Date(msg.internalDate).getTime() : Date.now();
            const mail: InMail = {
              id,
              uid: msg.uid,
              messageId: p.messageId ?? null,
              from: from.address,
              fromName: from.name,
              to: allAddr(p.to),
              subject: (p.subject ?? "(bez tematu)").slice(0, 300),
              text: (p.text ?? "").replace(/\r/g, "").slice(0, MAX_TEXT),
              attachments: (p.attachments ?? []).map((a) => ({ name: a.filename ?? "plik", size: a.size, type: a.contentType })),
              date: p.date?.getTime() ?? internal,
              firm: from.address ? matchFirm(from.address, analyses) : null,
              readAt: null,
              createdAt: Date.now(),
            };
            await db.put("inmail", id, null, mail, mail.date);
            fetched++;
          }
          if (msg.uid > state.lastUid) state.lastUid = msg.uid;
        }
      }
    } finally {
      lock.release();
    }
    await client.logout().catch(() => {});
    state.error = null;
    state.lastOk = Date.now();
    state.fetched = fetched;
  } catch (err) {
    client.close();
    // Bez hasła w komunikacie: imapflow podaje tylko odpowiedź serwera.
    const e = err as Error & { responseText?: string; authenticationFailed?: boolean };
    state.error = e.authenticationFailed ? "Serwer poczty odrzucił login albo hasło." : `IMAP: ${e.responseText || e.message}`.slice(0, 300);
    state.fetched = fetched;
  }
  await saveState(state);
  return state;
}

/** Na starcie serwera: pobieranie co 5 minut (tylko gdy poczta jest ustawiona). */
export function startInboxTimer(): void {
  if (g.__stronyImapTimer) return;
  const tick = async () => {
    await loadSettings().catch(() => {});
    if (imapConfig()) await fetchInbox().catch(() => {});
  };
  g.__stronyImapTimer = setInterval(() => void tick(), 5 * 60_000);
  g.__stronyImapTimer.unref?.();
  setTimeout(() => void tick(), 30_000).unref?.();
}

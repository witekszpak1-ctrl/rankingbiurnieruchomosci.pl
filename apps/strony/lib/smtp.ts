import { randomBytes } from "node:crypto";
import net from "node:net";
import tls from "node:tls";

/**
 * Wysyłka maili przez SMTP bez dodatkowych pakietów (wbudowane moduły Node).
 * Zawsze szyfrujemy: port 465 to TLS od początku, każdy inny port musi obsługiwać STARTTLS
 * (np. 587). Logowanie AUTH PLAIN albo AUTH LOGIN. Treść w UTF-8: tekst i HTML (multipart/alternative).
 * Hasło nie trafia do logów ani do komunikatów błędów.
 */

export type SmtpConfig = {
  host: string;
  port: number;
  user: string;
  pass: string;
  /** TLS od początku połączenia. Domyślnie tylko na porcie 465, inne porty przechodzą na szyfrowanie przez STARTTLS. */
  secure?: boolean;
  /** Tylko do testów (np. własny certyfikat serwera testowego). */
  tlsOptions?: tls.ConnectionOptions;
};

export type SmtpMessage = { from: string; to: string; subject: string; text: string; html?: string; /** Link wypisania (nagłówki List-Unsubscribe, jedno kliknięcie). */ unsubscribe?: string };

/** Na którym etapie rozmowy z serwerem coś poszło nie tak (do komunikatów w panelu). */
export type SmtpStage = "polaczenie" | "szyfrowanie" | "logowanie" | "nadawca" | "odbiorca" | "tresc";

export class SmtpError extends Error {
  constructor(
    message: string,
    readonly stage: SmtpStage,
    readonly code: number | null = null,
  ) {
    super(message);
    this.name = "SmtpError";
  }
}

const TIMEOUT = 20_000;

type Reply = { code: number; text: string };

class Conn {
  private buf = "";
  private lines: string[] = [];
  private replies: Reply[] = [];
  private waiters: { resolve: (r: Reply) => void; reject: (e: Error) => void }[] = [];
  private failed: Error | null = null;

  constructor(private socket: net.Socket) {
    this.attach(socket);
  }

  private onData = (chunk: Buffer) => {
    this.buf += chunk.toString("utf8");
    let i: number;
    while ((i = this.buf.indexOf("\n")) >= 0) {
      const line = this.buf.slice(0, i).replace(/\r$/, "");
      this.buf = this.buf.slice(i + 1);
      this.lines.push(line);
      // Odpowiedź wielowierszowa: "250-..." aż do wiersza "250 ...".
      if (/^\d{3}(?: |$)/.test(line)) {
        const reply = { code: Number(line.slice(0, 3)), text: this.lines.map((l) => l.slice(4)).join("\n") };
        this.lines = [];
        const w = this.waiters.shift();
        if (w) w.resolve(reply);
        else this.replies.push(reply);
      }
    }
  };

  private onError = (err: Error) => this.fail(err);
  private onClose = () => this.fail(new Error("Serwer zamknął połączenie"));
  private onTimeout = () => this.socket.destroy(new Error("Serwer nie odpowiada"));

  private fail(err: Error) {
    if (!this.failed) this.failed = err;
    for (const w of this.waiters.splice(0)) w.reject(this.failed);
  }

  private attach(s: net.Socket) {
    s.on("data", this.onData);
    s.on("error", this.onError);
    s.on("close", this.onClose);
    s.setTimeout(TIMEOUT, this.onTimeout);
  }

  private detach(s: net.Socket) {
    s.off("data", this.onData);
    s.off("error", this.onError);
    s.off("close", this.onClose);
    s.setTimeout(0);
  }

  read(stage: SmtpStage): Promise<Reply> {
    if (this.failed) return Promise.reject(new SmtpError(this.failed.message, stage));
    const r = this.replies.shift();
    if (r) return Promise.resolve(r);
    return new Promise<Reply>((resolve, reject) => this.waiters.push({ resolve, reject })).catch((err: Error) => {
      throw err instanceof SmtpError ? err : new SmtpError(err.message, stage);
    });
  }

  async expect(codes: number[], stage: SmtpStage, label: string): Promise<Reply> {
    const r = await this.read(stage);
    if (!codes.includes(r.code)) throw new SmtpError(`${label}: ${r.code} ${r.text.replace(/\s+/g, " ").slice(0, 200)}`, stage, r.code);
    return r;
  }

  /** Wysyła polecenie. `shown` zastępuje treść w komunikacie błędu (logowanie nie może pokazać hasła). */
  async cmd(line: string, codes: number[], stage: SmtpStage, shown?: string): Promise<Reply> {
    this.socket.write(`${line}\r\n`);
    return this.expect(codes, stage, shown ?? line.split(" ")[0]);
  }

  write(data: string) {
    this.socket.write(data);
  }

  /** STARTTLS: to samo połączenie przechodzi na szyfrowane, certyfikat serwera jest sprawdzany. */
  async upgrade(host: string, extra?: tls.ConnectionOptions): Promise<void> {
    const plain = this.socket;
    this.detach(plain);
    const secure = await new Promise<tls.TLSSocket>((resolve, reject) => {
      const s = tls.connect({ ...extra, socket: plain, servername: net.isIP(host) ? undefined : host }, () => resolve(s));
      s.once("error", reject);
    }).catch((err: Error) => {
      plain.destroy();
      throw new SmtpError(`Szyfrowanie: ${err.message}`, "szyfrowanie");
    });
    this.socket = secure;
    this.attach(secure);
  }

  close() {
    this.detach(this.socket);
    this.socket.on("error", () => {});
    this.socket.end();
    this.socket.destroy();
  }
}

/** Domena do powitania EHLO: z adresu nadawcy albo z loginu, bez znaków spoza nazwy domeny. */
function helloName(cfg: SmtpConfig, from?: string): string {
  const d = (address(from ?? "") || cfg.user).split("@")[1] ?? "";
  return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(d) ? d.toLowerCase() : "localhost";
}

async function open(cfg: SmtpConfig, from?: string): Promise<Conn> {
  const implicit = cfg.secure ?? cfg.port === 465;
  const servername = net.isIP(cfg.host) ? undefined : cfg.host;
  const socket = await new Promise<net.Socket>((resolve, reject) => {
    const s = implicit ? tls.connect({ ...cfg.tlsOptions, host: cfg.host, port: cfg.port, servername }) : net.connect({ host: cfg.host, port: cfg.port });
    const timer = setTimeout(() => s.destroy(new Error("Serwer nie odpowiada")), TIMEOUT);
    s.once(implicit ? "secureConnect" : "connect", () => {
      clearTimeout(timer);
      s.off("error", onErr);
      resolve(s);
    });
    const onErr = (err: Error) => {
      clearTimeout(timer);
      reject(new SmtpError(`Połączenie: ${err.message}`, implicit && /cert|ssl|tls|self.signed/i.test(err.message) ? "szyfrowanie" : "polaczenie"));
    };
    s.once("error", onErr);
  });
  const c = new Conn(socket);
  try {
    await c.expect([220], "polaczenie", "Powitanie");
    const ehlo = `EHLO ${helloName(cfg, from)}`;
    let caps = await c.cmd(ehlo, [250], "polaczenie");
    if (!implicit) {
      if (!/^STARTTLS\b/im.test(caps.text)) throw new SmtpError("Serwer na tym porcie nie obsługuje szyfrowania (STARTTLS). Użyj portu 465.", "szyfrowanie");
      await c.cmd("STARTTLS", [220], "szyfrowanie");
      await c.upgrade(cfg.host, cfg.tlsOptions);
      caps = await c.cmd(ehlo, [250], "polaczenie");
    }
    const methods = (caps.text.match(/^AUTH[ =](.*)$/im)?.[1] ?? "").toUpperCase().split(/\s+/);
    if (methods.includes("LOGIN") && !methods.includes("PLAIN")) {
      await c.cmd("AUTH LOGIN", [334], "logowanie");
      await c.cmd(Buffer.from(cfg.user, "utf8").toString("base64"), [334], "logowanie", "Login");
      await c.cmd(Buffer.from(cfg.pass, "utf8").toString("base64"), [235], "logowanie", "Hasło");
    } else {
      await c.cmd(`AUTH PLAIN ${Buffer.from(`\0${cfg.user}\0${cfg.pass}`, "utf8").toString("base64")}`, [235], "logowanie", "Logowanie");
    }
    return c;
  } catch (err) {
    c.close();
    throw err;
  }
}

async function quit(c: Conn) {
  try {
    await c.cmd("QUIT", [221], "tresc");
  } catch {
    // Mail już przyjęty, brak pożegnania nie ma znaczenia.
  } finally {
    c.close();
  }
}

/** Sam adres z "Nazwa <adres@domena>" albo "adres@domena". Pusty, gdy to nie jest poprawny adres. */
export function address(s: string): string {
  const a = (s.match(/<([^<>]+)>\s*$/)?.[1] ?? s).trim();
  return /^[^\s@<>"',;:()\\[\]]+@[^\s@<>"',;:()\\[\]]+\.[a-z]{2,}$/i.test(a) ? a : "";
}

/** Nagłówek bez znaków nowej linii; polskie znaki jako słowa zakodowane (RFC 2047), po kilkadziesiąt bajtów. */
export function encodeWords(s: string): string {
  const clean = s.replace(/[\r\n]+/g, " ").trim();
  if (/^[\x20-\x7e]*$/.test(clean)) return clean;
  const parts: string[] = [];
  let cur = "";
  for (const ch of clean) {
    if (Buffer.byteLength(cur + ch, "utf8") > 42) {
      parts.push(cur);
      cur = "";
    }
    cur += ch;
  }
  if (cur) parts.push(cur);
  return parts.map((p) => `=?UTF-8?B?${Buffer.from(p, "utf8").toString("base64")}?=`).join("\r\n ");
}

function mailbox(s: string): string {
  const addr = address(s);
  const name = (s.match(/^(.*?)\s*<[^<>]+>\s*$/)?.[1] ?? "").replace(/^"|"$/g, "").trim();
  if (!name) return addr;
  const shown = /^[\x20-\x7e]*$/.test(name) ? `"${name.replace(/["\\]/g, "")}"` : encodeWords(name);
  return `${shown} <${addr}>`;
}

function base64Lines(s: string): string {
  return (Buffer.from(s, "utf8").toString("base64").match(/.{1,76}/g) ?? []).join("\r\n");
}

/** Cała wiadomość w formacie MIME, z wierszami zakończonymi CRLF. */
export function buildMessage(m: SmtpMessage, now = new Date()): string {
  const fromAddr = address(m.from);
  const domain = fromAddr.split("@")[1] ?? "localhost";
  const boundary = `=_${randomBytes(12).toString("hex")}`;
  const headers = [
    `From: ${mailbox(m.from)}`,
    `To: ${address(m.to)}`,
    `Subject: ${encodeWords(m.subject)}`,
    `Date: ${now.toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: <${randomBytes(16).toString("hex")}@${domain}>`,
    "MIME-Version: 1.0",
  ];
  if (m.unsubscribe && /^https:\/\/[^\s<>]+$/.test(m.unsubscribe)) {
    headers.push(`List-Unsubscribe: <${m.unsubscribe}>`, "List-Unsubscribe-Post: List-Unsubscribe=One-Click");
  }
  const text = m.text.replace(/\r?\n/g, "\r\n");
  if (!m.html) {
    return [...headers, "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "", base64Lines(text), ""].join("\r\n");
  }
  return [
    ...headers,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
    "",
    base64Lines(text),
    `--${boundary}`,
    "Content-Type: text/html; charset=utf-8",
    "Content-Transfer-Encoding: base64",
    "",
    base64Lines(m.html),
    `--${boundary}--`,
    "",
  ].join("\r\n");
}

/** Wysyła jeden mail. Rzuca SmtpError z etapem, na którym serwer odmówił. */
export async function smtpSend(cfg: SmtpConfig, m: SmtpMessage): Promise<void> {
  const from = address(m.from);
  const to = address(m.to);
  if (!from) throw new SmtpError("Niepoprawny adres nadawcy", "nadawca");
  if (!to) throw new SmtpError("Niepoprawny adres odbiorcy", "odbiorca");
  const c = await open(cfg, m.from);
  try {
    await c.cmd(`MAIL FROM:<${from}>`, [250], "nadawca", "Nadawca");
    await c.cmd(`RCPT TO:<${to}>`, [250, 251], "odbiorca", "Odbiorca");
    await c.cmd("DATA", [354], "tresc");
    // Kropka na początku wiersza oznacza koniec wiadomości, więc ją podwajamy.
    const body = buildMessage(m).replace(/(^|\r\n)\./g, "$1..");
    c.write(`${body}${body.endsWith("\r\n") ? "" : "\r\n"}.\r\n`);
    await c.expect([250], "tresc", "Treść");
  } catch (err) {
    c.close();
    throw err;
  }
  await quit(c);
}

/** Sprawdzenie ustawień bez wysyłania maila: połączenie, szyfrowanie i logowanie. */
export async function smtpVerify(cfg: SmtpConfig): Promise<void> {
  const c = await open(cfg);
  await quit(c);
}

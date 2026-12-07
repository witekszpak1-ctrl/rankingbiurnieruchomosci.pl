import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import tls from "node:tls";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { address, buildMessage, encodeWords, SmtpError, smtpSend, smtpVerify, type SmtpConfig } from "../lib/smtp";

/**
 * Lokalny serwer SMTP do testów: STARTTLS albo TLS od początku, AUTH PLAIN/LOGIN, zapis odebranych maili.
 * Certyfikat robi openssl na czas testu, nic nie wychodzi poza komputer.
 */

type Got = { from: string; to: string; data: string };
type Opts = { implicit?: boolean; starttls?: boolean; auth?: "PLAIN LOGIN" | "LOGIN" };

let dir = "";
let key = "";
let cert = "";

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "smtp-test-"));
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", join(dir, "k.pem"), "-out", join(dir, "c.pem"), "-subj", "/CN=localhost", "-days", "1"], {
    stdio: "ignore",
  });
  key = readFileSync(join(dir, "k.pem"), "utf8");
  cert = readFileSync(join(dir, "c.pem"), "utf8");
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

const USER = "biuro@firma.pl";
const PASS = "tajne hasło 123";

function fakeServer(opts: Opts = {}): Promise<{ port: number; got: Got[]; close: () => void }> {
  const got: Got[] = [];
  const handle = (raw: net.Socket) => {
    let sock: net.Socket = raw;
    let secured = Boolean(opts.implicit);
    let buf = "";
    let inData = false;
    let data = "";
    let authStep: "" | "user" | "pass" = "";
    let user = "";
    let cur: Got = { from: "", to: "", data: "" };
    const say = (s: string) => sock.write(`${s}\r\n`);
    const ehlo = () => {
      const caps = ["test"];
      if (!secured && opts.starttls !== false) caps.push("STARTTLS");
      caps.push(`AUTH ${opts.auth ?? "PLAIN LOGIN"}`);
      say(caps.map((c, i) => `250${i === caps.length - 1 ? " " : "-"}${c}`).join("\r\n"));
    };
    const onLine = (line: string) => {
      if (inData) {
        if (line === ".") {
          inData = false;
          got.push({ ...cur, data });
          say("250 OK zapisano");
        } else data += `${line}\r\n`;
        return;
      }
      if (authStep === "user") {
        user = Buffer.from(line, "base64").toString("utf8");
        authStep = "pass";
        return say("334 UGFzc3dvcmQ6");
      }
      if (authStep === "pass") {
        authStep = "";
        return say(user === USER && Buffer.from(line, "base64").toString("utf8") === PASS ? "235 OK" : "535 5.7.8 Authentication failed");
      }
      const [cmd] = line.split(" ");
      switch (cmd.toUpperCase()) {
        case "EHLO":
          return ehlo();
        case "STARTTLS": {
          say("220 Ready");
          sock.removeAllListeners("data");
          const t = new tls.TLSSocket(sock, { isServer: true, key, cert });
          sock = t;
          secured = true;
          buf = "";
          t.on("data", onData);
          t.on("error", () => {});
          return;
        }
        case "AUTH": {
          const [, mech, arg] = line.split(" ");
          if (mech === "PLAIN") {
            const [, u, p] = Buffer.from(arg ?? "", "base64").toString("utf8").split("\0");
            return say(u === USER && p === PASS ? "235 OK" : "535 5.7.8 Authentication failed");
          }
          authStep = "user";
          return say("334 VXNlcm5hbWU6");
        }
        case "MAIL":
          cur = { from: line.match(/<(.*)>/)?.[1] ?? "", to: "", data: "" };
          return say("250 OK");
        case "RCPT":
          cur.to = line.match(/<(.*)>/)?.[1] ?? "";
          return say("250 OK");
        case "DATA":
          inData = true;
          data = "";
          return say("354 Go");
        case "QUIT":
          say("221 Bye");
          return sock.end();
        default:
          return say("502 Nie znam");
      }
    };
    const onData = (chunk: Buffer) => {
      buf += chunk.toString("utf8");
      let i: number;
      while ((i = buf.indexOf("\r\n")) >= 0) {
        const line = buf.slice(0, i);
        buf = buf.slice(i + 2);
        onLine(line);
      }
    };
    sock.on("data", onData);
    sock.on("error", () => {});
    say("220 test ESMTP");
  };
  const server = opts.implicit ? tls.createServer({ key, cert }, handle) : net.createServer(handle);
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const port = (server.address() as net.AddressInfo).port;
      resolve({ port, got, close: () => server.close() });
    });
  });
}

const cfg = (port: number, extra: Partial<SmtpConfig> = {}): SmtpConfig => ({
  host: "127.0.0.1",
  port,
  user: USER,
  pass: PASS,
  // Certyfikat testowy: ufamy tylko jemu, bez sprawdzania nazwy (łączymy się po IP).
  tlsOptions: { ca: cert, checkServerIdentity: () => undefined },
  ...extra,
});

/** Odkodowuje nagłówek z polskimi znakami (=?UTF-8?B?...?=). */
function decodeWords(h: string): string {
  return h.replace(/\r\n /g, "").replace(/=\?UTF-8\?B\?([^?]+)\?=/g, (_, b) => Buffer.from(b, "base64").toString("utf8"));
}

function header(data: string, name: string): string {
  const m = data.match(new RegExp(`^${name}: (.*(?:\\r\\n .*)*)`, "m"));
  return m?.[1] ?? "";
}

describe("wysyłka SMTP", () => {
  it("wysyła mail przez STARTTLS z polskimi znakami", async () => {
    const s = await fakeServer();
    try {
      await smtpSend(cfg(s.port), {
        from: "Strona w 3 godziny <biuro@firma.pl>",
        to: "klient@example.com",
        subject: "Nowe zapytanie ze strony - Żółta Łódź, ąęśćźń",
        text: "Dzień dobry,\n\n.kropka na początku wiersza\nZażółć gęślą jaźń.",
        html: "<p>Zażółć gęślą jaźń</p>",
      });
      expect(s.got).toHaveLength(1);
      const m = s.got[0];
      expect(m.from).toBe("biuro@firma.pl");
      expect(m.to).toBe("klient@example.com");
      expect(decodeWords(header(m.data, "Subject"))).toBe("Nowe zapytanie ze strony - Żółta Łódź, ąęśćźń");
      expect(header(m.data, "From")).toBe('"Strona w 3 godziny" <biuro@firma.pl>');
      const parts = m.data.split(/--=_[0-9a-f]+/);
      const plain = parts.find((p) => p.includes("text/plain"))!.split("\r\n\r\n")[1].replace(/\r\n/g, "");
      expect(Buffer.from(plain, "base64").toString("utf8")).toBe("Dzień dobry,\r\n\r\n.kropka na początku wiersza\r\nZażółć gęślą jaźń.");
    } finally {
      s.close();
    }
  });

  it("łączy się przez TLS od początku i loguje przez AUTH LOGIN", async () => {
    const s = await fakeServer({ implicit: true, auth: "LOGIN" });
    try {
      await smtpVerify(cfg(s.port, { secure: true }));
      await smtpSend(cfg(s.port, { secure: true }), { from: "biuro@firma.pl", to: "a@b.pl", subject: "Test", text: "ok" });
      expect(s.got).toHaveLength(1);
    } finally {
      s.close();
    }
  });

  it("zgłasza złe hasło jako błąd logowania i nie pokazuje hasła", async () => {
    const s = await fakeServer();
    try {
      const err = await smtpVerify(cfg(s.port, { pass: "złe hasło" })).catch((e) => e);
      expect(err).toBeInstanceOf(SmtpError);
      expect(err.stage).toBe("logowanie");
      expect(err.code).toBe(535);
      expect(err.message).not.toContain("złe hasło");
      expect(err.message).not.toContain(Buffer.from("\0biuro@firma.pl\0złe hasło").toString("base64"));
    } finally {
      s.close();
    }
  });

  it("nie wysyła niczego bez szyfrowania", async () => {
    const s = await fakeServer({ starttls: false });
    try {
      const err = await smtpVerify(cfg(s.port)).catch((e) => e);
      expect(err).toBeInstanceOf(SmtpError);
      expect(err.stage).toBe("szyfrowanie");
    } finally {
      s.close();
    }
  });

  it("odrzuca certyfikat, któremu nie ufamy", async () => {
    const s = await fakeServer();
    try {
      const err = await smtpVerify(cfg(s.port, { tlsOptions: {} })).catch((e) => e);
      expect(err).toBeInstanceOf(SmtpError);
      expect(err.stage).toBe("szyfrowanie");
    } finally {
      s.close();
    }
  });

  it("zgłasza brak serwera jako błąd połączenia", async () => {
    const s = await fakeServer();
    s.close();
    const err = await smtpVerify(cfg(s.port)).catch((e) => e);
    expect(err).toBeInstanceOf(SmtpError);
    expect(err.stage).toBe("polaczenie");
  });
});

describe("format wiadomości", () => {
  it("wyciąga sam adres i odrzuca próby wstrzyknięcia nagłówków", () => {
    expect(address("Firma <biuro@firma.pl>")).toBe("biuro@firma.pl");
    expect(address("biuro@firma.pl")).toBe("biuro@firma.pl");
    expect(address("a@b.pl\r\nBcc: x@y.pl")).toBe("");
    expect(address("bez małpy")).toBe("");
  });
  it("dzieli długi temat na krótkie słowa zakodowane, bez nowych linii z treści", () => {
    const enc = encodeWords("Bardzo długi temat z polskimi znakami: zażółć gęślą jaźń ".repeat(3) + "\r\nBcc: x@y.pl");
    for (const w of enc.split("\r\n ")) expect(w.length).toBeLessThanOrEqual(75);
    expect(decodeWords(enc)).not.toMatch(/[\r\n]/);
  });
  it("buduje nagłówki bez znaków spoza ASCII", () => {
    const msg = buildMessage({ from: "Żółw <a@b.pl>", to: "c@d.pl", subject: "Cześć", text: "x" });
    expect(msg).toMatch(/^From: =\?UTF-8\?B\?/m);
    expect(/^[\x00-\x7f]*$/.test(msg)).toBe(true);
  });
});

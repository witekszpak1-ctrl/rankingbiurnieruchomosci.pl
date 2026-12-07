import { lookup } from "node:dns/promises";
import net from "node:net";

/**
 * Bezpieczne pobieranie cudzej strony do analizy: tylko http(s) na zwykłe porty, tylko publiczne adresy
 * (bez sieci lokalnej, localhost i adresów chmury), każde przekierowanie sprawdzane od nowa, limit czasu i rozmiaru.
 */

export const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 (compatible; StronaW20minut-analiza)";

export type Fetched = { url: string; status: number; contentType: string; body: string; bytes: number; ms: number; raw?: Uint8Array };

function privateV4(ip: string): boolean {
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) return privateV4(ip);
  const v6 = ip.toLowerCase();
  if (v6 === "::" || v6 === "::1") return true;
  const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return privateV4(mapped[1]);
  return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(v6) || v6.startsWith("64:ff9b:") || v6.startsWith("2001:db8");
}

async function assertPublic(u: URL): Promise<void> {
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("Obsługujemy tylko adresy http i https.");
  if (u.username || u.password) throw new Error("Adres z danymi logowania jest niedozwolony.");
  if (u.port && u.port !== "80" && u.port !== "443") throw new Error("Niedozwolony port.");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host)) throw new Error("Analizujemy strony pod domeną, nie pod adresem IP.");
  const addrs = await lookup(host, { all: true }).catch(() => []);
  if (!addrs.length) throw new Error("Nie znaleźliśmy tej domeny (sprawdź pisownię adresu).");
  if (addrs.some((a) => isPrivateIp(a.address))) throw new Error("Ten adres prowadzi do sieci prywatnej.");
}

function charsetOf(contentType: string, head: Uint8Array): string {
  const fromHeader = /charset=["']?([\w-]+)/i.exec(contentType)?.[1];
  if (fromHeader) return fromHeader.toLowerCase();
  const sniff = new TextDecoder("latin1").decode(head.slice(0, 2048));
  return (/<meta[^>]+charset=["']?([\w-]+)/i.exec(sniff)?.[1] ?? "utf-8").toLowerCase();
}

async function readCapped(res: Response, maxBytes: number): Promise<Uint8Array> {
  if (!res.body) return new Uint8Array();
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    chunks.push(value);
    total += value.length;
    if (total >= maxBytes) {
      await reader.cancel().catch(() => {});
      break;
    }
  }
  const out = new Uint8Array(Math.min(total, maxBytes));
  let off = 0;
  for (const c of chunks) {
    const part = c.subarray(0, Math.min(c.length, out.length - off));
    out.set(part, off);
    off += part.length;
    if (off >= out.length) break;
  }
  return out;
}

export async function safeFetch(rawUrl: string, opts: { maxBytes?: number; timeoutMs?: number; accept?: string; raw?: boolean } = {}): Promise<Fetched> {
  const maxBytes = opts.maxBytes ?? 2_000_000;
  const started = Date.now();
  const deadline = AbortSignal.timeout(opts.timeoutMs ?? 15_000);
  let url = new URL(rawUrl);
  for (let hop = 0; hop < 6; hop++) {
    await assertPublic(url);
    const res = await fetch(url, {
      redirect: "manual",
      signal: deadline,
      headers: { "User-Agent": UA, Accept: opts.accept ?? "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", "Accept-Language": "pl,en;q=0.6" },
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = new URL(res.headers.get("location")!, url);
      await res.body?.cancel().catch(() => {});
      continue;
    }
    const contentType = res.headers.get("content-type") ?? "";
    const raw = await readCapped(res, maxBytes);
    let body: string;
    try {
      body = new TextDecoder(charsetOf(contentType, raw)).decode(raw);
    } catch {
      body = new TextDecoder("utf-8").decode(raw);
    }
    return { url: url.toString(), status: res.status, contentType, body, bytes: raw.length, ms: Date.now() - started, ...(opts.raw ? { raw } : {}) };
  }
  throw new Error("Za dużo przekierowań.");
}

/** Z tego, co wpisał użytkownik, robi adres strony głównej i samą domenę. Null dla adresów, których nie analizujemy. */
export function normalizeSiteUrl(input: string): { url: string; domain: string } | null {
  const t = input.trim().replace(/\s+/g, "");
  if (!t || t.length > 300) return null;
  const scheme = /^([a-z][a-z0-9+.-]*):\/\//i.exec(t);
  if (scheme && !/^https?$/i.test(scheme[1])) return null;
  let u: URL;
  try {
    u = new URL(scheme ? t : `https://${t}`);
  } catch {
    return null;
  }
  if (u.username || u.password || (u.port && u.port !== "80" && u.port !== "443")) return null;
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  if (net.isIP(host.replace(/^\[|\]$/g, "")) || !host.includes(".") || host.length > 253) return null;
  const labels = host.split(".");
  if (!labels.every((l) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(l))) return null;
  const tld = labels[labels.length - 1];
  if (!/^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(tld)) return null;
  if (["local", "localhost", "internal", "lan", "home", "corp", "arpa", "invalid", "onion", "test", "example"].includes(tld)) return null;
  return { url: `${u.protocol}//${host}${u.pathname === "/" ? "" : u.pathname}`, domain: host.replace(/^www\./, "") };
}

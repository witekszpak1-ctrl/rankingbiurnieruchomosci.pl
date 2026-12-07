/**
 * Szukanie adresu e-mail firmy na jej stronie (strona główna i podstrony kontaktowe), własnym pobieraniem, bez płatnych API.
 * Bierzemy adresy z mailto: i z tekstu. Pomijamy adresy techniczne, z obrazków i przykładowe.
 * Wolimy adres w domenie firmy, potem popularne skrzynki (gmail, wp, onet...).
 */

const SKIP = /^(no-?reply|noreply|donotreply|postmaster|abuse|webmaster|hostmaster|privacy|rodo|iod|ado|admin|root|test|example|sentry|wordpress)@/i;
const BAD_DOMAIN = /(example\.|sentry|wixpress|domain\.com|email\.com|yourdomain|twojadomena|nazwa\.pl$|2x\.png|\.png$|\.jpe?g$|\.gif$|\.webp$|\.svg$)/i;
const FREE = /@(gmail\.com|wp\.pl|o2\.pl|onet\.pl|op\.pl|interia\.pl|poczta\.fm|tlen\.pl|gazeta\.pl|outlook\.com|hotmail\.com|yahoo\.com|icloud\.com|vp\.pl|int\.pl|onet\.eu|interia\.eu|go2\.pl)$/i;

function decode(html: string): string {
  return html
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&commat;|&#64;/gi, "@")
    .replace(/\s*(\[at\]|\(at\)|\[małpa\])\s*/gi, "@")
    .replace(/%40/g, "@");
}

/** Adresy e-mail z HTML, posortowane od najlepszego dla podanej domeny firmy. */
export function emailsFrom(html: string, host: string): string[] {
  const text = decode(html);
  const found = new Set<string>();
  for (const m of text.matchAll(/mailto:([^"'?\s>]+)/gi)) found.add(m[1].trim().toLowerCase());
  for (const m of text.matchAll(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi)) found.add(m[0].toLowerCase());
  const base = host.replace(/^www\./, "").toLowerCase();
  const ok = [...found]
    .map((e) => e.replace(/^\/+/, "").replace(/[.,;:]+$/, ""))
    .filter((e) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e) && !SKIP.test(e) && !BAD_DOMAIN.test(e.split("@")[1] ?? "") && e.length <= 80);
  const rank = (e: string) => {
    const d = e.split("@")[1];
    if (d === base || d.endsWith(`.${base}`) || base.endsWith(`.${d}`)) return 0;
    if (FREE.test(e)) return 1;
    return 2;
  };
  return [...new Set(ok)].sort((a, b) => rank(a) - rank(b)).filter((e) => rank(e) < 2);
}

async function get(url: string): Promise<string> {
  try {
    const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(12_000), headers: { "User-Agent": "Mozilla/5.0 (compatible; flyilo/1.0)" } });
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) return "";
    return (await res.text()).slice(0, 600_000);
  } catch {
    return "";
  }
}

/** Szuka e-maila na stronie firmy: strona główna, potem linki do kontaktu (najwyżej 3 podstrony). */
export async function findEmail(url: string, host: string): Promise<string | null> {
  const home = await get(url);
  let best = emailsFrom(home, host)[0];
  if (best) return best;
  const links = new Set<string>();
  for (const m of home.matchAll(/href=["']([^"'#]+)["']/gi)) {
    if (!/kontakt|contact|o-nas|about/i.test(m[1])) continue;
    try {
      const u = new URL(m[1], url);
      if (u.hostname.replace(/^www\./, "") === host.replace(/^www\./, "")) links.add(u.toString());
    } catch {}
  }
  for (const path of ["/kontakt", "/kontakt/", "/contact"]) links.add(new URL(path, url).toString());
  for (const link of [...links].slice(0, 3)) {
    best = emailsFrom(await get(link), host)[0];
    if (best) return best;
  }
  return null;
}

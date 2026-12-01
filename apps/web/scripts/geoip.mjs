// Pobiera darmową bazę DB-IP City Lite (CC BY 4.0, https://db-ip.com) do geoip/ przed budowaniem (npm run build).
// Korzysta z niej lib/geoip.ts. Nowe wydanie wychodzi co miesiąc, więc każde przebudowanie portalu bierze świeże.
// Brak bazy nie przerywa budowania: portal działa, tylko w statystykach nie ma kraju i miasta.
import { createWriteStream } from "node:fs";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";

const DIR = path.join(process.cwd(), "geoip");
const TARGET = path.join(DIR, "dbip-city-lite.mmdb");
const FRESH_MS = 20 * 24 * 60 * 60 * 1000;

/** Bieżący miesiąc i poprzedni (na początku miesiąca nowego pliku może jeszcze nie być), jako RRRR-MM. */
function months(now = new Date()) {
  return [0, 1].map((back) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1)).toISOString().slice(0, 7));
}

async function main() {
  // W testach na GitHubie i na Vercelu baza nie jest potrzebna, a waży kilkadziesiąt megabajtów.
  if (process.env.GITHUB_ACTIONS || process.env.VERCEL) return console.log("geoip: pomijam pobieranie bazy");
  const existing = await stat(TARGET).catch(() => null);
  if (existing && Date.now() - existing.mtimeMs < FRESH_MS) return console.log("geoip: baza już jest");

  await mkdir(DIR, { recursive: true });
  const partial = `${TARGET}.part`;
  for (const month of months()) {
    const url = `https://download.db-ip.com/free/dbip-city-lite-${month}.mmdb.gz`;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(300_000) });
      if (!response.ok || !response.body) throw new Error(`odpowiedź ${response.status}`);
      await pipeline(Readable.fromWeb(response.body), createGunzip(), createWriteStream(partial));
      await rename(partial, TARGET);
      const { size } = await stat(TARGET);
      return console.log(`geoip: pobrano bazę za ${month} (${Math.round(size / 1048576)} MB)`);
    } catch (error) {
      await rm(partial, { force: true });
      console.warn(`geoip: nie udało się pobrać bazy za ${month}: ${error instanceof Error ? error.message : error}`);
    }
  }
  console.warn("geoip: budowanie bez bazy, kraj i miasto w statystykach będą puste");
}

await main().catch((error) => console.warn(`geoip: pominięto (${error instanceof Error ? error.message : error})`));

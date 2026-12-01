/**
 * Kraj i miasto z adresu IP, z lokalnej bazy DB-IP City Lite (CC BY 4.0, https://db-ip.com), którą pobiera
 * scripts/geoip.mjs przed budowaniem. Adres nie wychodzi poza serwer i nie jest tu zapisywany. Bez pliku bazy wejścia
 * zapisują się jak dotąd, tylko kraj i miasto zostają puste.
 */

import { isIP } from "node:net";
import path from "node:path";

import { open, type CityResponse, type Reader } from "maxmind";

export type Place = { country: string | null; city: string | null };

const UNKNOWN: Place = { country: null, city: null };

export function databasePath(): string {
  return process.env.GEOIP_DB || path.join(process.cwd(), "geoip", "dbip-city-lite.mmdb");
}

/** Adres w postaci, którą rozumie baza (IPv4 zapisane jako IPv6 skracamy), albo null, gdy to nie jest adres IP. */
export function cleanIp(ip: string | null): string | null {
  const value = (ip ?? "").trim().replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/i, "");
  return isIP(value) ? value : null;
}

/** Dwuliterowy kod kraju i miasto bez dzielnicy w nawiasie. "ZZ" w bazie to adresy bez kraju (np. sieć lokalna). */
export function placeFrom(record: CityResponse | null | undefined): Place {
  const code = record?.country?.iso_code;
  if (!code || !/^[A-Z]{2}$/.test(code) || code === "ZZ") return UNKNOWN;
  const city = record?.city?.names?.en?.replace(/\s*\(.*$/, "").trim() || null;
  return { country: code, city };
}

let reader: Promise<Reader<CityResponse> | null> | null = null;

export async function lookupPlace(ip: string | null): Promise<Place> {
  const address = cleanIp(ip);
  if (!address) return UNKNOWN;
  reader ??= open<CityResponse>(databasePath()).catch(() => {
    console.warn("geoip: brak bazy, wejścia zapisują się bez kraju i miasta");
    return null;
  });
  try {
    return placeFrom((await reader)?.get(address));
  } catch {
    return UNKNOWN;
  }
}

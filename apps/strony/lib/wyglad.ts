import { promises as fs } from "node:fs";
import path from "node:path";
import { dataDir } from "./db";

/**
 * Wewnętrzna ocena wyglądu stron z bazy rankingu (tylko dla operatora, klient jej nie widzi).
 * Oceny i zrzuty robi operator poza aplikacją i wgrywa do katalogu danych:
 *   /data/wyglad.json           { "<host>": { score: 1-5, note, ratedAt } }
 *   /data/wyglad/<host>.jpg     zrzut ekranu strony z komputera
 * Aplikacja tylko czyta te pliki, więc nic nie nadpisuje bazy w trakcie pracy.
 */

export type DesignRating = { score: 1 | 2 | 3 | 4 | 5; note: string; ratedAt: number };

export const DESIGN_LABEL: Record<DesignRating["score"], string> = {
  1: "fatalna",
  2: "słaba",
  3: "przeciętna",
  4: "dobra",
  5: "nowoczesna",
};

/** Do przeróbki: wygląd 1-2. */
export const toRedo = (r: DesignRating | undefined) => !!r && r.score <= 2;

const g = globalThis as unknown as { __wyglad?: { mtime: number; data: Record<string, DesignRating> } };

export async function loadRatings(): Promise<Record<string, DesignRating>> {
  const file = path.join(dataDir(), "wyglad.json");
  try {
    const st = await fs.stat(file);
    if (g.__wyglad?.mtime === st.mtimeMs) return g.__wyglad.data;
    const raw = JSON.parse(await fs.readFile(file, "utf8")) as Record<string, DesignRating>;
    const data: Record<string, DesignRating> = {};
    for (const [host, r] of Object.entries(raw)) {
      const score = Math.round(Number(r?.score));
      if (score >= 1 && score <= 5) data[host.toLowerCase()] = { score: score as DesignRating["score"], note: String(r.note ?? "").slice(0, 300), ratedAt: Number(r.ratedAt) || 0 };
    }
    g.__wyglad = { mtime: st.mtimeMs, data };
    return data;
  } catch {
    return {};
  }
}

const SAFE = /^[a-z0-9.-]{3,120}$/;

export async function readShot(host: string): Promise<Uint8Array | null> {
  const h = host.toLowerCase().replace(/\.jpg$/, "");
  if (!SAFE.test(h) || h.includes("..")) return null;
  try {
    return new Uint8Array(await fs.readFile(path.join(dataDir(), "wyglad", `${h}.jpg`)));
  } catch {
    return null;
  }
}

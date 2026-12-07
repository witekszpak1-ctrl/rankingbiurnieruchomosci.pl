/**
 * Zrzuty stron, które podobają się klientowi (pole w formularzu pod raportem). Przeglądarka zmniejsza je przed wysłaniem
 * (components/ui/ShotsPicker.tsx), serwer sprawdza rodzaj pliku po pierwszych bajtach, a nie po nazwie.
 */

export const MAX_SHOTS = 5;
export const MAX_SHOT_BYTES = 4 * 1024 * 1024;

export type ShotType = "image/jpeg" | "image/png" | "image/webp";

/** Rodzaj obrazka po nagłówku pliku (JPG, PNG albo WEBP); inne pliki odrzucamy. */
export function imageType(b: Uint8Array): ShotType | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return "image/png";
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

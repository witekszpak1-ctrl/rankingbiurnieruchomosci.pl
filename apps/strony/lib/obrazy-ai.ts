import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { key } from "./config";
import { photoDir } from "./zdjecia";

/**
 * Zdjęcia z GPT Image (OpenAI), gdy biuro nie ma własnych (Witek 8.12: "Wez gpt", ElevenLabs odpada - słaba jakość).
 * Zapis jako WebP w /data/zdjecia/<slug>/, adres /api/zdjecia/<slug>/<plik>. Limit na stronę, żeby nie przepalić kosztów.
 */
export const aiPhotosReady = () => Boolean(key("OPENAI_API_KEY"));
const MODELS = ["gpt-image-2.6-sunburst", "gpt-image-2", "gpt-image-1"];
const PER_SITE = 14;
const used = new Map<string, number>();

const STYLE =
  "Professional real estate photograph, shot on a full-frame camera with a 24mm lens, natural daylight, realistic Polish setting, true-to-life colors, sharp focus, magazine quality, no people, no text, no logos, no watermark.";

export async function aiPhoto(slug: string, subject: string, opts: { wide?: boolean; quality?: "medium" | "high" } = {}): Promise<string | null> {
  const apiKey = key("OPENAI_API_KEY");
  if (!apiKey) return null;
  const n = used.get(slug) ?? 0;
  if (n >= PER_SITE) return null;
  used.set(slug, n + 1);
  const prompt = `${subject}. ${STYLE}`;
  for (const model of MODELS) {
    try {
      const r = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, prompt, size: opts.wide === false ? "1024x1024" : "1536x1024", quality: opts.quality ?? "medium", n: 1 }),
        signal: AbortSignal.timeout(180_000),
      });
      const j = (await r.json().catch(() => null)) as { data?: { b64_json?: string }[]; error?: { message?: string; code?: string } } | null;
      if (!r.ok) {
        // Nieznany model: próbujemy starszego. Inny błąd (klucz, limit, odmowa): kończymy.
        if (r.status === 400 || r.status === 404) {
          if (/model/i.test(j?.error?.message ?? "")) continue;
        }
        console.error(`[obrazy-ai] ${model}: ${r.status} ${j?.error?.message ?? ""}`.slice(0, 300));
        return null;
      }
      const b64 = j?.data?.[0]?.b64_json;
      if (!b64) return null;
      const webp = await sharp(Buffer.from(b64, "base64")).webp({ quality: 80 }).toBuffer();
      const file = `${createHash("sha1").update(`${slug}|${subject}|${Date.now()}`).digest("hex").slice(0, 20)}.webp`;
      await mkdir(photoDir(slug), { recursive: true });
      await writeFile(path.join(photoDir(slug), file), webp);
      return `/api/zdjecia/${slug}/${file}`;
    } catch (e) {
      console.error(`[obrazy-ai] ${model}: ${(e as Error).message}`);
      return null;
    }
  }
  return null;
}

/** Opis zdjęcia do oferty z jej tytułu (rodzaj nieruchomości), bez udawania, że to ta konkretna nieruchomość. */
export function offerSubject(title: string, place = ""): string {
  const t = title.toLowerCase();
  const where = place ? ` in the area of ${place}, Poland` : " in Poland";
  if (/działk|dzialk|grunt|teren/.test(t)) return `Wide view of a green building plot with a meadow, trees and a quiet rural road${where}, late afternoon light`;
  if (/kamienic/.test(t)) return `Facade of a renovated historic Polish tenement house (kamienica) on a quiet street${where}`;
  if (/lokal|biur|usług|uslug|hal|magazyn/.test(t)) return `Bright empty commercial space with large shop windows on a city street${where}`;
  if (/dom|bliźniak|blizniak|segment|szeregow/.test(t)) return `Modern detached family house with a garden and driveway${where}, golden hour`;
  return `Bright, tidy living room of an apartment with large windows and wooden floor${where}`;
}

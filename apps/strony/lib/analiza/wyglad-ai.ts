import Anthropic from "@anthropic-ai/sdk";
import { CHAT_MODEL, aiEnabled } from "../chat";
import { key } from "../config";
import { readShot } from "../wyglad";

/**
 * Ocena wyglądu strony 1-5 przez AI ze zrzutów (zgoda Witka 7.12, ok. 1-2 gr za stronę, model Haiku).
 * Zrzuty: zrzut z komputera operatora (/data/wyglad/<host>.jpg), jeśli jest, i zrzuty z pomiaru Google PageSpeed.
 * Bez klucza Anthropic albo bez zrzutów zwraca null i kryterium "Wygląd" zostaje puste.
 */
export type DesignAi = { score: 1 | 2 | 3 | 4 | 5; reasons: string[]; checkedAt: number };

const PROMPT = `Jesteś projektantem stron www. Oceniasz wygląd strony firmy (najczęściej biura nieruchomości) na zrzutach ekranu.
Skala 1-5:
1 = fatalna: wygląda na stronę sprzed 10+ lat, chaotyczna, toporna, nieczytelna
2 = słaba: przestarzała albo szablonowa (gotowy szablon z programu do ofert), uboga, amatorska, słabe zdjęcia
3 = przeciętna: poprawna, ale nijaka, bez wyrazu
4 = dobra: nowoczesna, czytelna, spójna
5 = świetna: dopracowana jak strona dużej marki
Bądź surowy: większość stron małych biur to 1-3. Gotowy szablon, pusta strona główna, brak ofert na starcie, ciasny tekst, stare czcionki, małe zdjęcia = maksymalnie 2.
Odpowiedz tylko JSON-em: {"score": liczba 1-5, "reasons": ["krótki powód po polsku", ...]} - 2 do 4 powodów, każdy do 90 znaków, bez długich myślników.`;

function toImage(data: string | Uint8Array): Anthropic.ImageBlockParam | null {
  if (typeof data !== "string") return { type: "image", source: { type: "base64", media_type: "image/jpeg", data: Buffer.from(data).toString("base64") } };
  const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(data);
  if (!m) return null;
  return { type: "image", source: { type: "base64", media_type: `image/${m[1]}` as "image/jpeg", data: m[2] } };
}

export function parseDesign(text: string): DesignAi | null {
  const m = /\{[\s\S]*\}/.exec(text);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]) as { score?: unknown; reasons?: unknown };
    const score = Math.round(Number(j.score));
    if (!(score >= 1 && score <= 5)) return null;
    const reasons = (Array.isArray(j.reasons) ? j.reasons : [])
      .map((r) => String(r).replace(/[—–]/g, "-").trim().replace(/[.\s]+$/, "").slice(0, 120))
      .filter(Boolean)
      .slice(0, 4);
    return { score: score as DesignAi["score"], reasons, checkedAt: Date.now() };
  } catch {
    return null;
  }
}

export async function rateDesign(host: string, shots: (string | null | undefined)[]): Promise<DesignAi | null> {
  if (!aiEnabled()) return null;
  const own = await readShot(host).catch(() => null);
  const images = [own, ...shots]
    .filter((x): x is string | Uint8Array => !!x)
    .map(toImage)
    .filter((x): x is Anthropic.ImageBlockParam => !!x)
    .slice(0, 3);
  if (!images.length) return null;
  const client = new Anthropic({ apiKey: key("ANTHROPIC_API_KEY"), maxRetries: 1, timeout: 40_000 });
  try {
    const res = await client.messages.create({
      model: CHAT_MODEL,
      max_tokens: 400,
      thinking: { type: "disabled" },
      output_config: { effort: "low" },
      messages: [{ role: "user", content: [...images, { type: "text", text: `${PROMPT}\n\nStrona: ${host}` }] }],
    });
    const text = res.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");
    return parseDesign(text);
  } catch (err) {
    console.error(`[wyglad-ai] ${host}: ${(err as Error).message}`);
    return null;
  }
}

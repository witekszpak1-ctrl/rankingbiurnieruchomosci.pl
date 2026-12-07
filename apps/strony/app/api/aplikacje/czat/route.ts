import { answerApps } from "@/lib/aplikacje-czat";
import { cleanTurns } from "@/lib/chat";
import { sameOrigin } from "@/lib/http";
import { clientIp, hit } from "@/lib/ratelimit";
import { addChat } from "@/lib/store";

/** Czat "jak możemy pomóc" na /aplikacje. Limity chronią kredyty API przed nadużyciem. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "Niedozwolone źródło" }, { status: 403 });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const turns = cleanTurns(body?.messages);
  if (!turns.length) return Response.json({ error: "Brak pytania" }, { status: 400 });
  const ip = clientIp(req);
  if (!hit(`czat-ap:${ip}`, 20, 10 * 60_000) || !hit("czat-ap-dzien", 600, 24 * 3600_000)) {
    return Response.json({ reply: "Za dużo pytań w krótkim czasie. Spróbuj za kilka minut albo opisz problem w formularzu niżej.", ai: false }, { status: 429 });
  }
  const result = await answerApps(turns);
  await addChat({ slug: "flyilo-aplikacje", mode: "public", question: turns[turns.length - 1].content.slice(0, 800), answer: result.reply.slice(0, 2000), ai: result.ai });
  return Response.json(result);
}

import { answer, cleanTurns } from "@/lib/chat";
import { sameOrigin } from "@/lib/http";
import { clientIp, hit } from "@/lib/ratelimit";
import { siteAccess } from "@/lib/panel";
import { addChat, listFiles } from "@/lib/store";

/** Czat AI: na stronie (mode=public) i w panelu (mode=internal). Limity chronią kredyty API przed nadużyciem. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "Niedozwolone źródło" }, { status: 403 });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const slug = typeof body?.slug === "string" ? body.slug.slice(0, 64) : "";
  const access = await siteAccess(slug);
  if (!access) return Response.json({ error: "Nie ma takiej strony" }, { status: 404 });
  const site = access.entry.site;

  const mode = body?.mode === "internal" ? "internal" : "public";
  if (mode === "internal" && !access.manage) return Response.json({ error: "Brak dostępu" }, { status: 403 });
  const turns = cleanTurns(body?.messages);
  if (!turns.length) return Response.json({ error: "Brak pytania" }, { status: 400 });
  const base = body?.base === "" ? "" : `/s/${slug}`;

  const ip = clientIp(req);
  if (!hit(`czat:${ip}`, 20, 10 * 60_000) || !hit(`czat-dzien:${slug}`, 400, 24 * 3600_000)) {
    return Response.json(
      { reply: `Za dużo pytań w krótkim czasie. Spróbuj za kilka minut albo zadzwoń: ${site.company.phone}.`, sources: [], ai: false },
      { status: 429 },
    );
  }

  const result = await answer({ site, base, mode, turns, files: await listFiles(slug) });
  await addChat({ slug, mode, question: turns[turns.length - 1].content.slice(0, 800), answer: result.reply.slice(0, 2000), ai: result.ai });
  return Response.json(result);
}

import { endSession } from "@/lib/auth";

/** „Wyloguj” w Content Studio. Tylko z formularza na tej samej stronie. */
export async function POST(req: Request): Promise<Response> {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return new Response("Niedozwolone źródło formularza", { status: 403 });
  await endSession();
  return new Response(null, { status: 303, headers: { Location: "/", "Cache-Control": "no-store" } });
}

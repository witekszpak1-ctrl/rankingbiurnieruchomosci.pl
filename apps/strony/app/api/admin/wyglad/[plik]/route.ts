import { isOperator, sessionEmail } from "@/lib/auth";
import { readShot } from "@/lib/wyglad";

/** Zrzut ekranu strony z bazy rankingu (tylko operator). */
export async function GET(_req: Request, { params }: { params: Promise<{ plik: string }> }) {
  if (!isOperator(await sessionEmail())) return new Response("Brak dostępu", { status: 403 });
  const { plik } = await params;
  const buf = await readShot(plik);
  if (!buf) return new Response("Brak zrzutu", { status: 404 });
  return new Response(buf as unknown as BodyInit, { headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=3600" } });
}

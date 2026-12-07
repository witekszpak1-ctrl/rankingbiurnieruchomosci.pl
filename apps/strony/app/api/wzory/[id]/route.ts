import { isOperator, sessionEmail } from "@/lib/auth";
import { getUpload } from "@/lib/store";

/** Zrzut strony, która podoba się klientowi. Widzą go tylko operatorzy serwisu (karta klienta w /admin). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const email = await sessionEmail();
  if (!email || !isOperator(email)) return new Response("Brak dostępu", { status: 403 });
  const { id } = await params;
  const up = await getUpload(id.slice(0, 40));
  if (!up) return new Response("Nie ma takiego pliku", { status: 404 });
  return new Response(Buffer.from(up.data, "base64"), {
    headers: { "Content-Type": up.type, "Cache-Control": "private, max-age=3600", "Content-Disposition": `inline; filename="zrzut-${up.id.slice(0, 8)}"` },
  });
}

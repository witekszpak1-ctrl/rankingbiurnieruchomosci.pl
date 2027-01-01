import { adminMenu } from "@/components/shell/AppShell";
import { currentUser } from "@/lib/auth";
import { countOpen } from "@/lib/zgloszenia-repo";
import { countUnreadMail } from "@/lib/poczta-repo";

export const dynamic = "force-dynamic";

/** Dla Content Studio (osobny kontener pod /admin/content-studio): kto jest zalogowany i jakie ma menu. Tylko administrator, według ciasteczka z zapytania. */
export async function GET(): Promise<Response> {
  const headers = { "Cache-Control": "private, no-store" };
  const user = await currentUser();
  if (!user) return Response.json({ error: "Zaloguj się" }, { status: 401, headers });
  if (!user.isAdmin) return Response.json({ error: "Tylko administrator" }, { status: 403, headers });
  const [waiting, mails] = await Promise.all([countOpen(), countUnreadMail()]);
  return Response.json({ email: user.email, name: user.name ?? "", menu: adminMenu([], waiting, mails), waiting }, { headers });
}

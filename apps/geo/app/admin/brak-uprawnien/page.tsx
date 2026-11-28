import Link from "next/link";

import { AppShell } from "@/components/shell/AppShell";
import { EmptyState, PageHeader } from "@/components/ui/ui";
import { currentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "Brak uprawnień administratora" };
export const dynamic = "force-dynamic";

/**
 * Strona dla zalogowanego konta bez roli administratora, które wejdzie pod /admin (requireAdmin w lib/auth.ts).
 * Nie wymaga roli administratora (inaczej wpadłaby w pętlę); niezalogowanych kieruje do logowania, administratorów do przeglądu.
 */
export default async function NoAdminAccess() {
  const user = await currentUser();
  if (!user) redirect(`/logowanie?next=${encodeURIComponent("/admin")}`);
  if (user.isAdmin) redirect("/admin");
  return (
    <AppShell user={user} current="/panel">
      <PageHeader eyebrow="Administracja" title="Brak uprawnień administratora" />
      <EmptyState icon="shield" title="To konto nie ma dostępu do administracji" action={<Link href="/panel" className="btn sm">Przejdź do panelu</Link>}>
        Jesteś zalogowany jako <b>{user.email}</b>. Ta część serwisu jest tylko dla administratorów. Jeśli powinieneś mieć do niej dostęp, poproś właściciela o nadanie roli administratora albo zaloguj się na inne konto.
      </EmptyState>
    </AppShell>
  );
}

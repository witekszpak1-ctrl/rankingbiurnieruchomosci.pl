import { setDescribePromptAction } from "@/app/admin/actions";
import { Notice, one, type SP } from "@/components/Notice";
import { AppShell } from "@/components/shell/AppShell";
import { Card, PageHeader } from "@/components/ui/ui";
import { formatDateTime } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { safely } from "@/lib/master-repo";
import { loadDescribePrompt } from "@/lib/portal-zarzadzanie";

export const metadata = { title: "Prompt opisów" };
export const dynamic = "force-dynamic";

export default async function DescribePromptPage({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin("/admin/prompt");
  const sp = await searchParams;
  const res = await safely(loadDescribePrompt);
  const p = res.ok ? res.value : null;
  const text = p?.text ?? p?.defaultText ?? "";
  const changed = Boolean(p?.text && p.defaultText && p.text !== p.defaultText);
  return (
    <AppShell user={me} current="/admin/prompt">
      <PageHeader eyebrow="Dane" title="Prompt opisów" sub="Instrukcja, według której powstają opisy firm na wszystkich portalach. Zmiana działa od najbliższej sesji pisania opisów." />
      <Notice error={one(sp.error)} ok={one(sp.ok)} />
      {!p ? <p className="error" role="alert">Prompt będzie dostępny po migracji bazy 0022_zarzadzanie_portalami.sql.</p> : (
        <Card title={changed ? "Wersja zmieniona" : "Wersja domyślna"} sub={p.updatedAt ? `Ostatnia zmiana: ${formatDateTime(p.updatedAt)}${p.updatedBy ? `, ${p.updatedBy}` : ""}` : undefined}>
          <form action={setDescribePromptAction} className="prompt-edit">
            <textarea name="text" aria-label="Treść promptu" defaultValue={text} rows={30} spellCheck={false} required minLength={200} maxLength={20000} />
            <div className="decide-row">
              <button className="btn" name="action" value="save">Zapisz prompt</button>
              {changed ? <button className="btn ghost" name="action" value="reset">Przywróć wersję domyślną</button> : null}
            </div>
          </form>
          <p className="note">Każdy opis i tak przechodzi test: od 80 do 1400 znaków, każde zdanie oparte na zebranych faktach, bez kopiowania ze strony firmy, bez telefonów i e-maili.</p>
        </Card>
      )}
    </AppShell>
  );
}

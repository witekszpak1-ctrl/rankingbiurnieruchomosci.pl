import Link from "next/link";

import { logoutAction } from "@/app/actions";
import { Notice, one, type SP } from "@/components/Notice";
import { AppShell } from "@/components/shell/AppShell";
import { Icon } from "@/components/ui/Icon";
import { Card, EmptyState, PageHeader, Pill } from "@/components/ui/ui";
import { requireUser } from "@/lib/auth";
import { loadPanelContext } from "@/lib/panel-repo";
import { MAX_COMPANY_NAME, MAX_USER_NAME } from "@/lib/settings";
import { loadEditableAccounts } from "@/lib/settings-repo";

import { changePasswordAction, saveCompanyAction, saveProfileAction } from "./actions";

export const metadata = { title: "Ustawienia" };
export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const user = await requireUser("/panel/ustawienia");
  const [ctx, accounts] = await Promise.all([loadPanelContext(user.id), loadEditableAccounts(user.id)]);
  const section = one(sp.sekcja);
  const error = one(sp.error);
  const ok = one(sp.zapisano);
  const noticeFor = (key: string) => (section === key ? <Notice error={error} ok={ok} /> : null);
  const planOf = (id: string) => ctx.facts.accounts.find((a) => a.id === id)?.planName ?? "Free";
  const catalogCity = ctx.primary && ctx.audit?.status === "ok" ? ctx.audit.city?.name ?? null : null;

  return (
    <AppShell user={user} current="/panel/ustawienia">
      <PageHeader eyebrow="Konto" title="Ustawienia" sub="Dane firmy, imię i hasło. Po zmianie adresu strony pulpit i audyt używają nowej domeny." />
      <div className="g2">
        <div className="stack-16">
          {accounts.length ? (
            accounts.map((a) => (
              <Card key={a.id} title="Dane firmy" sub={`Pakiet: ${planOf(a.id)}`}>
                {noticeFor(`firma-${a.id}`)}
                <form action={saveCompanyAction} className="stack" style={{ marginTop: noticeFor(`firma-${a.id}`) ? 14 : 0 }}>
                  <input type="hidden" name="accountId" value={a.id} />
                  <label>
                    Nazwa firmy
                    <input name="name" type="text" required maxLength={MAX_COMPANY_NAME} defaultValue={a.name} autoComplete="organization" />
                  </label>
                  <label>
                    Adres strony
                    <input name="domain" type="text" inputMode="url" placeholder="mojafirma.pl" defaultValue={a.domain ?? ""} autoCapitalize="off" spellCheck={false} />
                    <span className="small muted" style={{ fontWeight: 400 }}>Sama domena, bez sprawdzania strony w sieci. Z niej ustalamy audyt.</span>
                  </label>
                  <label>
                    NIP (opcjonalnie)
                    <input name="nip" type="text" inputMode="numeric" placeholder="10 cyfr" defaultValue={a.nip ?? ""} maxLength={16} />
                  </label>
                  <p className="note" style={{ margin: 0 }}>
                    Miasto i branżę ustalamy z katalogu na podstawie domeny{catalogCity ? ` (teraz: ${catalogCity}, biura nieruchomości)` : ""}. E-mail do kontaktu to adres logowania.
                  </p>
                  <div>
                    <button type="submit" className="btn">Zapisz dane firmy</button>
                  </div>
                </form>
              </Card>
            ))
          ) : (
            <Card title="Dane firmy">
              {noticeFor("uzytkownik")}
              <EmptyState icon="building" title="Brak firm" action={<Link href="/rejestracja" className="btn sm soft">Dodaj firmę</Link>}>
                Nie masz jeszcze konta firmy.
              </EmptyState>
            </Card>
          )}
        </div>
        <div className="stack-16">
          <Card title="Użytkownik">
            {accounts.length ? noticeFor("uzytkownik") : null}
            <dl style={{ margin: "0 0 16px", display: "grid", gridTemplateColumns: "auto 1fr", gap: "8px 16px", fontSize: 14 }}>
              <dt className="muted">E-mail</dt>
              <dd style={{ margin: 0, overflowWrap: "anywhere" }}>{user.email}</dd>
              <dt className="muted">Rola</dt>
              <dd style={{ margin: 0 }}>{user.isAdmin ? <Pill>Administrator</Pill> : "Użytkownik"}</dd>
              <dt className="muted">Partner</dt>
              <dd style={{ margin: 0 }}>{ctx.affiliateCode ? <>kod <b>{ctx.affiliateCode}</b>, <Link href="/partner/panel">panel partnera</Link></> : <Link href="/partner/dolacz">dołącz do programu</Link>}</dd>
            </dl>
            <form action={saveProfileAction} className="stack">
              <label>
                Imię
                <input name="name" type="text" maxLength={MAX_USER_NAME} defaultValue={user.name ?? ""} autoComplete="name" />
              </label>
              <div>
                <button type="submit" className="btn">Zapisz imię</button>
              </div>
            </form>
            <form action={logoutAction} style={{ marginTop: 18 }}>
              <button type="submit" className="btn ghost sm"><Icon name="logout" size={14} /> Wyloguj</button>
            </form>
          </Card>
          <Card title="Zmiana hasła" sub="Wymaga obecnego hasła">
            {noticeFor("haslo")}
            <form action={changePasswordAction} className="stack" style={{ marginTop: noticeFor("haslo") ? 14 : 0 }}>
              <label>
                Obecne hasło
                <input name="current" type="password" required autoComplete="current-password" />
              </label>
              <label>
                Nowe hasło (min. 10 znaków)
                <input name="next" type="password" required minLength={10} autoComplete="new-password" />
              </label>
              <label>
                Powtórz nowe hasło
                <input name="confirm" type="password" required minLength={10} autoComplete="new-password" />
              </label>
              <div>
                <button type="submit" className="btn">Zmień hasło</button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

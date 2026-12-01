import Link from "next/link";
import { redirect } from "next/navigation";

import { joinAffiliateAction } from "@/app/actions";
import { Notice, one, type SP } from "@/components/Notice";
import { PasswordField } from "@/components/site/PasswordField";
import { AuthShell, CardHead, CheckField, Field } from "@/components/site/forms";
import { Icon } from "@/components/ui/Icon";
import { affiliateByUser, currentTerms } from "@/lib/affiliate-repo";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Dołącz do programu partnerskiego" };
export const dynamic = "force-dynamic";

export default async function JoinPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const user = await currentUser().catch(() => null);
  if (user && (await affiliateByUser(user.id))) redirect("/partner/panel");
  const terms = await currentTerms().catch(() => null);
  const pct = terms ? terms.rateBps / 100 : 20;
  return (
    <AuthShell
      eyebrow="Program partnerski"
      grad={`${pct}% dożywotnio`}
      title="od każdej płatności"
      lead="Wygeneruj własny link i wysyłaj go firmom, które chcą być polecane przez AI. Prowizję dostajesz tak długo, jak klient płaci."
      points={[
        { icon: "link", title: "Własny link i kod", text: "Klient jest Twój, gdy kliknie link albo wpisze kod przy rejestracji." },
        { icon: "wallet", title: `${pct}% od każdej płatności netto`, text: "Co miesiąc, bez limitu czasu i liczby klientów." },
        { icon: "chart", title: "Panel partnera", text: "Kliknięcia, polecone konta, prowizje i wypłaty na bieżąco." },
      ]}
      extra={
        <p className="au-note">
          <Icon name="info" size={15} /> Zasady programu przeczytasz na stronie <Link href="/partner">Program partnerski</Link>.
        </p>
      }
    >
      <CardHead title="Dołącz do programu" sub={user ? `Dołączasz jako ${user.email}.` : <>Masz już konto? <Link href="/logowanie?next=/partner/dolacz">Zaloguj się</Link></>} />
      <Notice error={one(sp.error)} />
      <form action={joinAffiliateAction} className="fx-form">
        {user ? null : (
          <>
            <Field label="Imię i nazwisko lub nazwa firmy" icon="user" optional>
              <input name="name" type="text" maxLength={120} autoComplete="name" placeholder="np. Jan Kowalski" />
            </Field>
            <Field label="E-mail" icon="mail">
              <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="ty@twojafirma.pl" />
            </Field>
            <PasswordField label="Hasło" autoComplete="new-password" meter />
          </>
        )}
        <Field label="Twój kod do linku" icon="tag" hint="4-24 małe litery lub cyfry, bez spacji i polskich znaków.">
          <span className="fx-prefix" aria-hidden="true">aistats.pl/r/</span>
          <input name="code" type="text" required pattern="[a-zA-Z0-9]{4,24}" maxLength={24} placeholder="jankowalski" />
        </Field>
        <CheckField name="terms" required>
          Akceptuję <Link href="/partner">zasady programu</Link>, w tym zakaz spamu i wysyłania e-maili bez zgody odbiorców.
        </CheckField>
        <button type="submit" className="btn lg block">
          Dołącz i wygeneruj link <Icon name="arrow" size={18} />
        </button>
      </form>
    </AuthShell>
  );
}

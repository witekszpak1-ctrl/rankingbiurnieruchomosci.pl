import Link from "next/link";
import { redirect } from "next/navigation";

import { loginAction } from "@/app/actions";
import { Notice, one, type SP } from "@/components/Notice";
import { PasswordField } from "@/components/site/PasswordField";
import { AuthShell, CardHead, EngineStrip, Field } from "@/components/site/forms";
import { Icon } from "@/components/ui/Icon";
import { currentUser } from "@/lib/auth";
import { loggedInTarget } from "@/lib/login-target";

export const metadata = { title: "Logowanie" };

export default async function LoginPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  // Zalogowanemu nie pokazujemy formularza: sesja trwa 30 dni, więc od razu idzie tam, dokąd chciał.
  const me = await currentUser().catch(() => null);
  if (me) redirect(loggedInTarget(one(sp.next), me.isAdmin));
  return (
    <AuthShell
      eyebrow="Moje konto"
      grad="Witaj z powrotem"
      title="w AI Stats"
      lead="Zaloguj się, żeby zobaczyć wynik swojej firmy, konkurentów i źródła, z których korzysta AI."
      points={[
        { icon: "chart", title: "Pulpit firmy", text: "Wynik widoczności i odpowiedzi AI z datą pomiaru." },
        { icon: "gift", title: "Panel partnera", text: "Twój link polecający, kliknięcia i prowizje w jednym miejscu." },
      ]}
      extra={<EngineStrip />}
    >
      <CardHead
        title="Zaloguj się"
        sub={
          <>
            Nie masz konta? <Link href="/rejestracja">Załóż darmowe konto</Link>
          </>
        }
      />
      <Notice error={one(sp.error)} />
      <form action={loginAction} className="fx-form">
        <input type="hidden" name="next" value={one(sp.next) ?? "/panel"} />
        <Field label="E-mail" icon="mail">
          <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="ty@mojafirma.pl" />
        </Field>
        <PasswordField label="Hasło" autoComplete="current-password" />
        <button type="submit" className="btn lg block">
          Zaloguj się <Icon name="arrow" size={18} />
        </button>
      </form>
      <p className="au-alt">
        Polecasz AI Stats? <Link href="/partner/dolacz">Dołącz do programu partnerskiego</Link>
      </p>
    </AuthShell>
  );
}

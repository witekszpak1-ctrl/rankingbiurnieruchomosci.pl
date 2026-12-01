import { cookies } from "next/headers";
import Link from "next/link";

import { registerCustomerAction } from "@/app/actions";
import { Notice, one, type SP } from "@/components/Notice";
import { PasswordField } from "@/components/site/PasswordField";
import { AuthShell, CardHead, CheckField, EngineStrip, Field } from "@/components/site/forms";
import { Icon } from "@/components/ui/Icon";
import { REF_COOKIE, decodeRefCookie } from "@/lib/affiliate";

export const metadata = { title: "Załóż darmowe konto" };

export default async function RegisterPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const ref = decodeRefCookie((await cookies()).get(REF_COOKIE)?.value);
  return (
    <AuthShell
      eyebrow="Darmowe konto"
      grad="Zobacz, co AI"
      title="mówi o Twojej firmie"
      lead="Załóż konto w minutę. Konto jest bezpłatne, a pakiety płatne włączysz później w panelu, jeśli będziesz chciał."
      points={[
        { icon: "target", title: "Wynik widoczności 0-100", text: "Jedna liczba z wzmianek, poleceń i cytowań w odpowiedziach AI." },
        { icon: "users", title: "Kogo AI poleca zamiast Ciebie", text: "Firmy z Twojego miasta, które asystenci wymieniają najczęściej." },
        { icon: "link", title: "Z jakich stron korzysta AI", text: "Serwisy i katalogi, w których warto być widocznym." },
      ]}
      extra={<EngineStrip label="W pomiarach pytamy" />}
    >
      <CardHead
        title="Załóż konto firmy"
        sub={
          <>
            Masz już konto? <Link href="/logowanie">Zaloguj się</Link>
          </>
        }
      />
      <Notice error={one(sp.error)} />
      <form action={registerCustomerAction} className="fx-form">
        <div className="fx-row">
          <Field label="Nazwa firmy" icon="building">
            <input name="company" type="text" required maxLength={200} autoComplete="organization" placeholder="np. Kowalski Nieruchomości" />
          </Field>
          <Field label="Adres strony" icon="globe" optional>
            <input name="domain" type="text" maxLength={253} placeholder="mojafirma.pl" autoComplete="url" />
          </Field>
        </div>
        <Field label="E-mail" icon="mail">
          <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="ty@mojafirma.pl" />
        </Field>
        <PasswordField label="Hasło" autoComplete="new-password" meter />
        <details className="fx-more" open={Boolean(ref?.code)}>
          <summary>
            <Icon name="gift" size={16} /> Masz kod polecający?
          </summary>
          <Field label="Kod polecający" icon="tag" optional>
            <input name="ref" type="text" defaultValue={ref?.code ?? ""} pattern="[a-zA-Z0-9]{4,24}" maxLength={24} placeholder="np. jankowalski" />
          </Field>
        </details>
        <CheckField name="terms" required>Akceptuję regulamin i politykę prywatności (dokumenty w przygotowaniu przed startem sprzedaży).</CheckField>
        <button type="submit" className="btn lg block">
          Załóż darmowe konto <Icon name="arrow" size={18} />
        </button>
        <ul className="fx-perks">
          <li><Icon name="check" size={14} strokeWidth={2.6} /> Bez karty płatniczej</li>
          <li><Icon name="check" size={14} strokeWidth={2.6} /> Pakiet Free od razu</li>
        </ul>
      </form>
      <p className="au-alt">
        Chcesz polecać AI Stats innym? <Link href="/partner/dolacz">Dołącz do programu partnerskiego</Link>
      </p>
    </AuthShell>
  );
}

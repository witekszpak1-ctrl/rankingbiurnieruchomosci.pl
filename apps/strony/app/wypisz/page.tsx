import type { Metadata } from "next";
import { Shell } from "@/components/ui/Shell";
import { BRAND } from "@/lib/landing";
import { decodeEmail } from "@/lib/wysylka";

export const metadata: Metadata = { title: `Wypisanie z wiadomości | ${BRAND.name}`, robots: { index: false, follow: false } };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

/** Strona z linku "Wypisz się" w mailu do firmy. Wypisanie dopiero po kliknięciu przycisku. */
export default async function Wypisz({ searchParams }: Props) {
  const q = await searchParams;
  const email = q.e ? decodeEmail(q.e) : null;
  return (
    <Shell narrow>
      <article className="ui-legal">
        <p className="ui-kicker">{BRAND.name}</p>
        <h1 className="ui-h1">Wypisanie z wiadomości</h1>
        {q.gotowe ? (
          <p className="ui-lead">Gotowe. Nie wyślemy już żadnej wiadomości na ten adres.</p>
        ) : q.blad ? (
          <p className="ui-lead">Link jest niepełny albo nieaktualny. Odpisz na naszego maila słowem „wypisz”, a usuniemy adres ręcznie.</p>
        ) : email ? (
          <form method="post" action="/api/wypisz">
            <p className="ui-lead">Adres <b>{email}</b> nie dostanie od nas więcej wiadomości.</p>
            <input type="hidden" name="e" value={q.e} />
            <input type="hidden" name="t" value={q.t ?? ""} />
            <button className="ui-btn" type="submit">Wypisz mnie</button>
          </form>
        ) : (
          <p className="ui-lead">Brak adresu w linku. Odpisz na naszego maila słowem „wypisz”, a usuniemy adres ręcznie.</p>
        )}
      </article>
    </Shell>
  );
}

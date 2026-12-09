import type { Metadata } from "next";
import { Prose } from "@/components/site/Prose";
import { Shell } from "@/components/ui/Shell";
import { BRAND } from "@/lib/landing";
import { serviceTerms } from "@/lib/regulamin";

export const metadata: Metadata = { title: `Regulamin | ${BRAND.name}` };

/** Data ostatniej zmiany treści regulaminu. Zmieniasz tekst w lib/regulamin.ts: zmień też datę. */
const UPDATED = "9 grudnia 2026";

/** Regulamin serwisu. Na subdomenach stron klientów ten adres też prowadzi tutaj (middleware), bo link jest w panelu zamówienia. */
export default function Regulamin() {
  return (
    <Shell narrow>
      <article className="ui-legal">
        <p className="ui-kicker">{BRAND.name}</p>
        <h1 className="ui-h1">Regulamin</h1>
        <p className="ui-lead">Zasady darmowej analizy i podglądu, zakupu strony (jednorazowo albo na raty) i korzystania z panelu.</p>
        <Prose body={serviceTerms(UPDATED)} />
        <p className="ui-small">
          Zobacz też <a href="/polityka-prywatnosci">politykę prywatności</a>.
        </p>
      </article>
    </Shell>
  );
}

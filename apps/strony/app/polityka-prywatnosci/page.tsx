import type { Metadata } from "next";
import { Prose } from "@/components/site/Prose";
import { Shell } from "@/components/ui/Shell";
import { BRAND } from "@/lib/landing";
import { servicePolicy } from "@/lib/polityka";

export const metadata: Metadata = { title: `Polityka prywatności | ${BRAND.name}` };

/** Data ostatniej zmiany treści polityki serwisu. Zmieniasz tekst w lib/polityka.ts: zmień też datę. */
const UPDATED = "6 grudnia 2026";

/** Polityka prywatności samego serwisu (na stronach klientów pod tym adresem jest ich własna, patrz middleware). */
export default function PolitykaSerwisu() {
  return (
    <Shell narrow>
      <article className="ui-legal">
        <p className="ui-kicker">{BRAND.name}</p>
        <h1 className="ui-h1">Polityka prywatności</h1>
        <p className="ui-lead">Jakie dane zbieramy, gdy sprawdzasz stronę, zamawiasz nową i korzystasz z panelu, po co i jakie masz prawa.</p>
        <Prose body={servicePolicy(UPDATED)} />
      </article>
    </Shell>
  );
}

import type { Metadata } from "next";

import { PublicShell } from "@/components/SiteChrome";
import { decodeUnsubscribeEmail, verifyUnsubscribe } from "@/lib/award-mail";
import { CONTACT_EMAIL } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

import { unsubscribeAction } from "./actions";

export const metadata: Metadata = pageMetadata({
  title: "Rezygnacja z wiadomości",
  description: "Rezygnacja z wiadomości e-mail od redakcji rankingu.",
  path: "/wypisz",
  noindex: true,
});

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function UnsubscribePage({ searchParams }: Props) {
  const params = await searchParams;
  const e = one(params.e);
  const t = one(params.t);
  const email = decodeUnsubscribeEmail(e);
  const secret = process.env.ADMIN_SESSION_SECRET ?? "";
  const valid = Boolean(email && secret && verifyUnsubscribe(email, t, secret));
  const contact = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

  return (
    <PublicShell>
      <h1>Rezygnacja z wiadomości</h1>
      {params.gotowe === "1" ? (
        <p>Gotowe. Ten adres nie dostanie od nas żadnych wiadomości. Wpis w rankingu zostaje bez zmian; jeśli chcą go Państwo poprawić albo usunąć, prosimy o kontakt przez stronę <a href="/dla-firm">dla firm</a>.</p>
      ) : params.blad === "zapis" ? (
        <p>Nie udało się zapisać rezygnacji. Prosimy spróbować za chwilę albo napisać na {contact}.</p>
      ) : !valid ? (
        <p>Ten link jest niepełny albo nieważny. Jeśli nie chcą Państwo wiadomości od nas, prosimy napisać na {contact}.</p>
      ) : (
        <>
          <p>
            Adres <strong>{email}</strong> nie będzie dostawać od nas wiadomości. Potwierdź przyciskiem poniżej.
          </p>
          <form action={unsubscribeAction}>
            <input type="hidden" name="e" value={e} />
            <input type="hidden" name="t" value={t} />
            <button type="submit" className="btn">
              Nie chcę wiadomości
            </button>
          </form>
        </>
      )}
    </PublicShell>
  );
}

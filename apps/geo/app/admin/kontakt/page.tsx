import { toggleContactHandledAction } from "@/app/admin/actions";
import { Notice, one, type SP } from "@/components/Notice";
import { AppShell } from "@/components/shell/AppShell";
import { Card, EmptyState, PageHeader, Pill } from "@/components/ui/ui";
import { formatDateTime } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { CONTACT_TOPICS, isContactTopic } from "@/lib/contact";
import { listContactMessages } from "@/lib/contact-repo";

export const metadata = { title: "Wiadomości z formularza" };
export const dynamic = "force-dynamic";

export default async function AdminContact({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin("/admin/kontakt");
  const sp = await searchParams;
  const data = await listContactMessages();
  return (
    <AppShell user={me} current="/admin/kontakt">
      <PageHeader
        eyebrow="Administracja"
        title="Wiadomości z formularza"
        sub="Wiadomości wysłane przez formularz na stronie aistats.pl/kontakt. Otwarte są na górze; po odpowiedzi oznacz wiadomość jako załatwioną."
      />
      <Notice error={one(sp.error)} />
      {data === null ? (
        <EmptyState icon="database" title="Tabela wiadomości jeszcze nie istnieje">
          Uruchom migrację bazy (plik db/geo/0018_kontakt.sql, polecenie npm run migrate rolą właściciela bazy). Do tego czasu formularz
          prosi o kontakt mailowy.
        </EmptyState>
      ) : (
        <>
          <p>
            Otwarte: <b>{data.open}</b>, wszystkie: <b>{data.total}</b>
          </p>
          {data.rows.length ? (
            <div className="msg-list">
              {data.rows.map((r) => (
                <Card key={r.id} className={`msg${r.handledAt ? " done" : ""}`}>
                  <div className="msg-h">
                    <div>
                      <b>{r.name}</b> <a href={`mailto:${r.email}`}>{r.email}</a>
                      {r.company ? <span className="muted"> · {r.company}</span> : null}
                    </div>
                    <div className="msg-meta">
                      <Pill tone={r.handledAt ? "neutral" : "brand"} outline={Boolean(r.handledAt)}>
                        {isContactTopic(r.topic) ? CONTACT_TOPICS[r.topic] : r.topic}
                      </Pill>
                      <span className="muted small">{formatDateTime(r.createdAt)}</span>
                    </div>
                  </div>
                  <p className="msg-body">{r.message}</p>
                  <form action={toggleContactHandledAction} className="msg-act">
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="handled" value={r.handledAt ? "0" : "1"} />
                    {r.handledAt ? <span className="muted small">Załatwione {formatDateTime(r.handledAt)}</span> : null}
                    <button type="submit" className={`btn sm${r.handledAt ? " ghost" : ""}`}>
                      {r.handledAt ? "Przywróć do otwartych" : "Oznacz jako załatwione"}
                    </button>
                  </form>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState icon="mail" title="Brak wiadomości">
              Gdy ktoś wyśle formularz kontaktowy, wiadomość pojawi się tutaj.
            </EmptyState>
          )}
        </>
      )}
    </AppShell>
  );
}

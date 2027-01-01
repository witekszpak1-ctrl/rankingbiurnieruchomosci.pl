import { sendPortalMailAction } from "@/app/admin/actions";
import { formatDateTime } from "@/lib/admin-stats";
import { portalAddress, type PortalMail } from "@/lib/poczta";
import type { Mail } from "@/lib/poczta-repo";

/** Wspólne części poczty portali: wybór nadawcy, odpowiedź i korespondencja przy zgłoszeniu. */

export function PortalSelect({ portals, value }: { portals: PortalMail[]; value?: string | null }) {
  return (
    <label>Od
      <select name="portal" defaultValue={value ?? ""} required>
        <option value="" disabled>Wybierz portal</option>
        {portals.map((p) => <option key={p.slug} value={p.slug}>{portalAddress(p)}</option>)}
      </select>
    </label>
  );
}

export function ReplyForm({ portals, portal, back, source, id, mail }: { portals: PortalMail[]; portal: string | null; back: string; source?: string; id?: string; mail?: string }) {
  if (!portals.length) return null;
  return (
    <details className="mail-reply">
      <summary>Odpowiedz</summary>
      <form action={sendPortalMailAction} className="stack">
        <input type="hidden" name="back" value={back} />
        {mail ? <input type="hidden" name="mail" value={mail} /> : <><input type="hidden" name="source" value={source} /><input type="hidden" name="id" value={id} /></>}
        <PortalSelect portals={portals} value={portal} />
        <label>Treść
          <textarea name="text" rows={6} maxLength={20000} required placeholder="Podpis portalu dopisze się sam." />
        </label>
        <div><button type="submit">Wyślij</button></div>
      </form>
    </details>
  );
}

const KIND: Record<Mail["kind"], string> = { potwierdzenie: "Potwierdzenie", odpowiedz: "Nasza odpowiedź", mail: "Nasz mail", odebrany: "Odpowiedź nadawcy" };

export function MailStatus({ mail }: { mail: Mail }) {
  if (mail.status === "error") return <span className="mail-err">nie wyszedł: {mail.error}</span>;
  if (mail.status === "sending") return <span className="muted">wysyłanie przerwane, sprawdź, czy dotarł</span>;
  return null;
}

export function MailThread({ mails }: { mails: Mail[] }) {
  if (!mails.length) return null;
  return (
    <div className="mail-thread">
      {mails.map((m) => (
        <details key={m.id} open={m.status === "new"}>
          <summary><b>{KIND[m.kind]}</b> <span className="muted small">{formatDateTime(m.createdAt)}</span> <MailStatus mail={m} /></summary>
          <p className="msg-body">{m.body}</p>
        </details>
      ))}
    </div>
  );
}

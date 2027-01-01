import Link from "next/link";

import { sendPortalMailAction, setConfirmationsAction, setMailStatusAction } from "@/app/admin/actions";
import { Notice, one, type SP } from "@/components/Notice";
import { MailStatus, PortalSelect, ReplyForm } from "@/components/poczta/parts";
import { AppShell } from "@/components/shell/AppShell";
import { Card, EmptyState, PageHeader, Pill, Segmented } from "@/components/ui/ui";
import { formatDateTime } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { safely } from "@/lib/master-repo";
import { portalAddress, type PortalMail } from "@/lib/poczta";
import { type Box, listMailPortals, listMails, type Mail, mailState, MIGRATION_0021_HINT } from "@/lib/poczta-repo";
import { mailReady } from "@/lib/poczta-serwer";

export const metadata = { title: "Poczta portali" };
export const dynamic = "force-dynamic";

const BOXES: { key: Box; label: string }[] = [{ key: "odebrane", label: "Odebrane" }, { key: "wyslane", label: "Wysłane" }, { key: "spam", label: "Spam" }];

function href(box: Box, portal: string) {
  const q = new URLSearchParams({ ...(box === "odebrane" ? {} : { skrzynka: box }), ...(portal ? { portal } : {}) }).toString();
  return `/admin/poczta${q ? `?${q}` : ""}`;
}

function StatusButton({ mail, status, label, back }: { mail: Mail; status: string; label: string; back: string }) {
  return (
    <form action={setMailStatusAction}>
      <input type="hidden" name="id" value={mail.id} />
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="back" value={back} />
      <button type="submit" className="btn sm ghost">{label}</button>
    </form>
  );
}

function Item({ mail, portals, back }: { mail: Mail; portals: PortalMail[]; back: string }) {
  const incoming = mail.direction === "in";
  const portal = portals.find((p) => p.slug === mail.portal);
  return (
    <Card className={`msg${incoming && mail.status !== "new" ? " done" : ""}`}>
      <div className="msg-h">
        <div className="msg-who">
          <div className="msg-tags">
            <Pill tone={mail.status === "new" ? "brand" : "neutral"} outline={mail.status !== "new"}>{portal?.domain ?? "bez portalu"}</Pill>
            <b>{mail.subject}</b>
          </div>
          <div className="small">{incoming ? <>Od: {mail.fromName ? `${mail.fromName}, ` : ""}<a href={`mailto:${mail.from}`}>{mail.from}</a></> : <>Do: <a href={`mailto:${mail.to}`}>{mail.to}</a></>}</div>
          {mail.source ? <div className="muted small">Dotyczy zgłoszenia, całą rozmowę widać w <Link href="/admin/zgloszenia">Zgłoszeniach z portali</Link>.</div> : null}
        </div>
        <div className="msg-meta"><MailStatus mail={mail} /><span className="muted small">{formatDateTime(mail.createdAt)}</span></div>
      </div>
      <p className="msg-body">{mail.body || <span className="muted">Mail bez tekstu.</span>}</p>
      {mail.attachments.length ? <p className="muted small">Załączniki (są w skrzynce na serwerze poczty): {mail.attachments.map((a) => a.name).join(", ")}</p> : null}
      <ReplyForm portals={portals} portal={mail.portal} back={back} mail={mail.id} />
      {incoming ? (
        <div className="msg-act">
          {mail.status === "spam" ? <StatusButton mail={mail} status="read" label="To nie spam" back={back} /> : <StatusButton mail={mail} status="spam" label="Spam" back={back} />}
          {mail.status === "new" ? <StatusButton mail={mail} status="read" label="Oznacz jako przeczytane" back={back} /> : null}
          {mail.status === "read" ? <StatusButton mail={mail} status="new" label="Oznacz jako nowe" back={back} /> : null}
        </div>
      ) : null}
    </Card>
  );
}

export default async function AdminPoczta({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin("/admin/poczta");
  const sp = await searchParams;
  const box = BOXES.find((b) => b.key === one(sp.skrzynka))?.key ?? "odebrane";
  const wanted = one(sp.portal) ?? "";
  const res = await safely(async () => {
    const [portals, state, ready] = await Promise.all([listMailPortals(), mailState(), mailReady()]);
    const portal = portals.some((p) => p.slug === wanted) ? wanted : "";
    return { portals, state, ready, portal, mails: await listMails(box, portal) };
  });
  return (
    <AppShell user={me} current="/admin/poczta">
      <PageHeader eyebrow="Administracja" title="Poczta portali" sub="Maile ze wszystkich portali w jednym miejscu. Każdy portal pisze ze swojego adresu, a odpowiedzi wracają tutaj." />
      <Notice error={one(sp.error)} ok={one(sp.ok)} />
      {!res.ok ? <EmptyState icon="database" title="Poczta nie jest jeszcze gotowa">{MIGRATION_0021_HINT}</EmptyState> : (() => {
        const { portals, state, ready, portal, mails } = res.value;
        const back = href(box, portal);
        return (
          <>
            {!ready ? <p className="error" role="alert">Brak hasła do skrzynki. <Link href="/admin/ustawienia#klucze">Wpisz je w Ustawieniach</Link>, w polu „Poczta portali”.</p> : null}
            {ready && state.error ? <p className="error" role="alert">{state.error}</p> : null}
            <Card title="Potwierdzenia dla klientów i firm" sub="Po wysłaniu formularza na portalu człowiek dostaje maila z adresu tego portalu. Jedno zgłoszenie, jedno potwierdzenie.">
              <form action={setConfirmationsAction} className="msg-tags">
                <input type="hidden" name="on" value={state.confirmSince ? "0" : "1"} />
                <Pill tone={state.confirmSince ? "good" : "neutral"} dot>{state.confirmSince ? "włączone" : "wyłączone"}</Pill>
                <button type="submit" className="btn sm ghost">{state.confirmSince ? "Wyłącz" : "Włącz"}</button>
                {state.lastOk ? <span className="muted small">Ostatni odbiór poczty: {formatDateTime(state.lastOk)}</span> : null}
              </form>
            </Card>
            <details className="mail-new">
              <summary>Napisz nową wiadomość</summary>
              <form action={sendPortalMailAction} className="stack">
                <input type="hidden" name="back" value={back} />
                <PortalSelect portals={portals} value={portal} />
                <label>Do<input name="to" type="email" maxLength={254} required /></label>
                <label>Temat<input name="subject" maxLength={200} required /></label>
                <label>Treść<textarea name="text" rows={8} maxLength={20000} required placeholder="Podpis portalu dopisze się sam." /></label>
                <div><button type="submit">Wyślij</button></div>
              </form>
            </details>
            <Segmented wrap label="Skrzynka" items={BOXES.map((b) => ({ label: b.label, href: href(b.key, portal), active: b.key === box }))} />
            <nav className="msg-filters" aria-label="Portal">
              <Link className={`btn sm${portal ? " ghost" : ""}`} href={href(box, "")} aria-current={portal ? undefined : "page"}>Wszystkie portale</Link>
              {portals.map((p) => <Link key={p.slug} className={`btn sm${portal === p.slug ? "" : " ghost"}`} href={href(box, p.slug)} aria-current={portal === p.slug ? "page" : undefined}>{portalAddress(p)}</Link>)}
            </nav>
            {mails.length ? <div className="msg-list">{mails.map((m) => <Item key={m.id} mail={m} portals={portals} back={back} />)}</div> : <EmptyState icon="mail" title="Pusto">Tu pojawią się maile portali.</EmptyState>}
          </>
        );
      })()}
    </AppShell>
  );
}

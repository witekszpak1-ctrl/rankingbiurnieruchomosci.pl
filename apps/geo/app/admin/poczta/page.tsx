import Link from "next/link";

import { setConfirmationsAction, setMailStatusAction } from "@/app/admin/actions";
import { Notice, one, type SP } from "@/components/Notice";
import { AppShell } from "@/components/shell/AppShell";
import { Composer } from "@/components/skrzynka/Composer";
import { Inbox, MailTag, Message, PaneHead, Row, Search, Tabs } from "@/components/skrzynka/parts";
import { PortalFilter } from "@/components/skrzynka/PortalFilter";
import { Icon } from "@/components/ui/Icon";
import { PortalTag } from "@/components/ui/PortalTag";
import { EmptyState, PageHeader, Pill } from "@/components/ui/ui";
import { formatDateTime, UUID_RE } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { safely } from "@/lib/master-repo";
import { portalAddress, type PortalMail } from "@/lib/poczta";
import { type Box, conversation, getMail, listMailPortals, listMails, type Mail, mailState, markRead, MIGRATION_0021_HINT, unreadByPortal } from "@/lib/poczta-repo";
import { mailReady } from "@/lib/poczta-serwer";
import { itemKey, neighbour, snippet } from "@/lib/skrzynka";

export const metadata = { title: "Poczta portali" };
export const dynamic = "force-dynamic";

const PATH = "/admin/poczta";
const LIMIT = 200;
const BOXES: { key: Box; label: string }[] = [{ key: "odebrane", label: "Odebrane" }, { key: "wyslane", label: "Wysłane" }, { key: "spam", label: "Spam" }];

type View = { box: Box; portal: string; q: string };
function href(v: View, extra: { id?: string; obok?: string; nowa?: string } = {}) {
  const all = { skrzynka: v.box === "odebrane" ? "" : v.box, portal: v.portal, q: v.q, ...extra };
  const q = new URLSearchParams(Object.entries(all).filter(([, x]) => x) as [string, string][]).toString();
  return `${PATH}${q ? `?${q}` : ""}`;
}

const senders = (portals: PortalMail[]) => portals.map((p) => ({ slug: p.slug, address: portalAddress(p) }));

function StatusButton({ mail, status, label, back }: { mail: Mail; status: string; label: string; back: string }) {
  return (
    <form action={setMailStatusAction}>
      <input type="hidden" name="item" value={mail.id} />
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="back" value={back} />
      <button type="submit" className="btn sm ghost">{label}</button>
    </form>
  );
}

function Detail({ mail, thread, fresh, portals, view, nextId }: { mail: Mail; thread: Mail[]; fresh: Set<string>; portals: PortalMail[]; view: View; nextId: string }) {
  const incoming = mail.direction === "in";
  const portal = portals.find((p) => p.slug === mail.portal);
  const next = href(view, { obok: nextId });
  return (
    <>
      <PaneHead
        back={href(view)}
        backLabel="Wszystkie maile"
        title={mail.subject}
        meta={
          <>
            <span>{incoming ? "Od" : "Do"} {incoming && mail.fromName ? `${mail.fromName}, ` : ""}<a href={`mailto:${incoming ? mail.from : mail.to}`}>{incoming ? mail.from : mail.to}</a></span>
            <PortalTag slug={mail.portal ?? ""} name={portal?.domain ?? "portal nieznany"} />
            {mail.source && mail.sourceId ? <Link href={`/admin/zgloszenia?id=${itemKey({ source: mail.source, id: mail.sourceId })}`}>Zobacz zgłoszenie</Link> : null}
          </>
        }
        actions={incoming ? (
          <>
            {mail.status === "spam" ? <StatusButton mail={mail} status="read" label="To nie spam" back={next} /> : <StatusButton mail={mail} status="spam" label="Spam" back={next} />}
            {/* Powrót bez otwierania tego maila, inaczej od razu znów byłby przeczytany. */}
            {mail.status === "spam" ? null : <StatusButton mail={mail} status="new" label="Oznacz jako nieprzeczytane" back={href(view, { obok: mail.id })} />}
          </>
        ) : undefined}
      />
      <div className="ib-scroll">
        <div className="ib-thread">
          {thread.map((m, i) => <Message key={m.id} mail={m} open={m.id === mail.id || i === thread.length - 1 || fresh.has(m.id)} />)}
        </div>
      </div>
      <Composer senders={senders(portals)} portal={portal?.slug ?? null} back={href(view, { id: mail.id })} to={incoming ? mail.from : mail.to} mail={mail.id} />
    </>
  );
}

export default async function AdminPoczta({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin(PATH);
  const sp = await searchParams;
  const box = BOXES.find((b) => b.key === one(sp.skrzynka))?.key ?? "odebrane";
  const wanted = one(sp.portal) ?? "";
  const q = (one(sp.q) ?? "").trim().slice(0, 80);
  const clickedId = UUID_RE.test(one(sp.id) ?? "") ? one(sp.id)! : "";
  const writing = one(sp.nowa) === "1";
  const res = await safely(async () => {
    const [portals, state, ready] = await Promise.all([listMailPortals(), mailState(), mailReady()]);
    const view: View = { box, portal: portals.some((p) => p.slug === wanted) ? wanted : "", q };
    const mails = await listMails(box, view.portal, q, LIMIT);
    const openId = writing ? "" : clickedId || (mails.find((m) => m.id === one(sp.obok)) ?? mails[0])?.id || "";
    const mail = openId ? await getMail(openId) : null;
    const thread = mail ? await conversation(mail) : [];
    const fresh = new Set(thread.filter((m) => m.status === "new").map((m) => m.id));
    // Przeczytane dopiero po kliknięciu, nie wtedy, gdy mail otworzył się sam obok listy.
    if (clickedId && fresh.size) await markRead([...fresh]);
    return { portals, state, ready, view, mails, mail, thread, fresh, unread: await unreadByPortal() };
  });
  const open = Boolean(clickedId) || writing;
  return (
    <AppShell user={me} current={PATH}>
      <div className={`ib-page${open ? " is-open" : ""}`}>
        {!res.ok ? (
          <>
            <PageHeader title="Poczta portali" />
            <EmptyState icon="database" title="Poczta nie jest jeszcze gotowa">{MIGRATION_0021_HINT}</EmptyState>
          </>
        ) : (() => {
          const { portals, state, ready, view, mails, mail, thread, fresh, unread } = res.value;
          const unreadIn = (slug: string) => (slug ? unread.get(slug) ?? 0 : [...unread.values()].reduce((s, n) => s + n, 0));
          const on = Boolean(state.confirmSince);
          return (
            <>
              <PageHeader
                title="Poczta portali"
                sub={state.lastOk ? `Ostatni odbiór: ${formatDateTime(state.lastOk)}. Nowe maile przychodzą same co 2 minuty.` : "Nowe maile przychodzą same co 2 minuty."}
                actions={
                  <>
                    <details className="ib-pop">
                      <summary className="btn ghost"><Pill tone={on ? "good" : "neutral"} dot>{on ? "włączone" : "wyłączone"}</Pill>Potwierdzenia<Icon name="chevdown" size={15} /></summary>
                      <form action={setConfirmationsAction}>
                        <p>Po wysłaniu formularza na portalu człowiek dostaje maila z adresu tego portalu. Jedno zgłoszenie, jedno potwierdzenie.</p>
                        <input type="hidden" name="on" value={on ? "0" : "1"} />
                        <button type="submit" className="btn sm ghost">{on ? "Wyłącz potwierdzenia" : "Włącz potwierdzenia"}</button>
                      </form>
                    </details>
                    <Link className="btn" href={href(view, { nowa: "1" })} prefetch={false}><Icon name="plus" size={16} />Nowa wiadomość</Link>
                  </>
                }
              />
              <Notice error={one(sp.error)} ok={one(sp.ok)} />
              {!ready ? <p className="error" role="alert">Brak hasła do skrzynki. <Link href="/admin/ustawienia#klucze">Wpisz je w Ustawieniach</Link>, w polu „Poczta portali”.</p> : null}
              {ready && state.error ? <p className="error" role="alert">{state.error}</p> : null}
              <div className="ib-bar">
                <Tabs label="Skrzynka" items={BOXES.map((b) => ({ label: b.label, href: href({ ...view, box: b.key }), active: b.key === box, n: b.key === "odebrane" ? unreadIn(view.portal) : 0, alert: true }))} />
                <PortalFilter value={view.portal} options={[{ value: "", label: "Wszystkie portale", href: href({ ...view, portal: "" }) }, ...portals.map((p) => {
                  const n = box === "odebrane" ? unreadIn(p.slug) : 0;
                  return { value: p.slug, label: n ? `${portalAddress(p)} (${n})` : portalAddress(p), href: href({ ...view, portal: p.slug }) };
                })]} />
              </div>
              <Inbox
                open={open}
                list={
                  <>
                    <Search path={PATH} q={q} hidden={{ skrzynka: box === "odebrane" ? "" : box, portal: view.portal }} clear={href({ ...view, q: "" })} label="Szukaj: osoba, temat, treść" />
                    {mails.length ? (
                      <ul>
                        {mails.map((m) => (
                          <Row key={m.id} href={href(view, { id: m.id })} active={m.id === mail?.id} unread={m.status === "new" && !(clickedId && fresh.has(m.id))}
                            title={m.direction === "in" ? m.fromName || m.from : m.to} time={m.createdAt} kind={<em>{m.subject}</em>} text={snippet(m.body)}
                            portal={m.portal ? { slug: m.portal, name: portals.find((p) => p.slug === m.portal)?.domain ?? m.portal } : null}
                            state={<>{m.source && m.direction === "in" ? <span className="ib-state">Do zgłoszenia</span> : null}<MailTag mail={m} /></>} />
                        ))}
                        {mails.length === LIMIT ? <li className="ib-note">Widać {LIMIT} najnowszych. Starsze znajdziesz szukaniem.</li> : null}
                      </ul>
                    ) : (
                      <EmptyState icon={q ? "search" : "mail"} title={q ? "Nic nie znaleziono" : box === "spam" ? "Brak spamu" : box === "wyslane" ? "Nic jeszcze nie wysłano" : "Brak maili"}>{q ? "Sprawdź też inne zakładki." : null}</EmptyState>
                    )}
                  </>
                }
              >
                {writing ? (
                  <>
                    <PaneHead back={href(view)} backLabel="Wszystkie maile" title="Nowa wiadomość" meta={<span>Wychodzi z adresu wybranego portalu.</span>} />
                    <div className="ib-scroll"><Composer senders={senders(portals)} portal={view.portal || null} back={href({ ...view, box: "wyslane", q: "" })} /></div>
                  </>
                ) : mail ? (
                  <Detail key={mail.id} mail={mail} thread={thread} fresh={fresh} portals={portals} view={view} nextId={neighbour(mails.map((m) => m.id), mail.id)} />
                ) : (
                  <EmptyState icon="mail" title={clickedId ? "Nie ma takiego maila" : "Wybierz wiadomość z listy"} action={clickedId ? <Link className="btn sm ghost" href={href(view)}>Wszystkie maile</Link> : undefined} />
                )}
              </Inbox>
            </>
          );
        })()}
      </div>
    </AppShell>
  );
}

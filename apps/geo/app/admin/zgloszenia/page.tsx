import Link from "next/link";
import type { ReactNode } from "react";

import { setZgloszenieStatusAction } from "@/app/admin/actions";
import { Notice, one, type SP } from "@/components/Notice";
import { SubmissionStatus } from "@/components/portal/parts";
import { AppShell } from "@/components/shell/AppShell";
import { Composer } from "@/components/skrzynka/Composer";
import { Inbox, Message, PaneHead, Row, Search, Tabs } from "@/components/skrzynka/parts";
import { PortalFilter } from "@/components/skrzynka/PortalFilter";
import { Icon } from "@/components/ui/Icon";
import { PortalTag } from "@/components/ui/PortalTag";
import { EmptyState, PageHeader, Pill } from "@/components/ui/ui";
import { formatDateTime } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { safely } from "@/lib/master-repo";
import { portalAddress, type PortalMail } from "@/lib/poczta";
import { listMailPortals, type Mail, mailsFor, markRead } from "@/lib/poczta-repo";
import { itemKey, neighbour, parseItem, snippet, threadState } from "@/lib/skrzynka";
import { type Filter, FORM_LABEL, inboxHref, kindLabel, NO_PROFILE, nipCheck, parseFilter, profileUrl, splitMessage, TABS, TARGET_STATUSES, UNKNOWN_PORTAL } from "@/lib/zgloszenia";
import { getZgloszenie, LIST_LIMIT, listZgloszenia, loadOpenCounts, MIGRATION_0020_HINT, type Zgloszenie } from "@/lib/zgloszenia-repo";

export const metadata = { title: "Zgłoszenia z portali" };
export const dynamic = "force-dynamic";

const PATH = "/admin/zgloszenia";
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Przy zapytaniu klienta sam temat („sprzedaż”) nie mówi, co to jest. */
const kindText = (r: Zgloszenie) => (r.source === "leads" ? `Zapytanie klienta: ${kindLabel(r.source, r.kind)}` : upper(kindLabel(r.source, r.kind)));
const isOpen = (r: Zgloszenie) => r.status === "new" || r.status === "in_progress";

/** Nazwa firmy do pokazania: z katalogu, a bez niej to, co ktoś wpisał (z adresu profilu sama końcówka). */
function firmOf(row: Zgloszenie) {
  const { about, text } = splitMessage(row.source, row.message);
  const url = profileUrl(row.portalUrl, row.firmPath, about);
  const typed = about?.replace(/^https?:\/\/[^/]+\/?/, "") || about;
  return { about, text, url, name: row.firmName ? `${row.firmName}${row.cityName ? `, ${row.cityName}` : ""}` : typed };
}

function StatusButton({ row, status, label, back, ghost, icon }: { row: Pick<Zgloszenie, "source" | "id">; status: string; label: string; back: string; ghost?: boolean; icon?: boolean }) {
  return (
    <form action={setZgloszenieStatusAction}>
      <input type="hidden" name="source" value={row.source} />
      <input type="hidden" name="item" value={row.id} />
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="back" value={back} />
      <button type="submit" className={`btn sm${ghost ? " ghost" : ""}`}>{icon ? <Icon name="check" size={15} /> : null}{label}</button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt>{label}</dt><dd>{children ?? <span className="muted">nie podano</span>}</dd></div>;
}

function Detail({ row, filter, mails, fresh, portals, nextKey }: { row: Zgloszenie; filter: Filter; mails: Mail[]; /** Maile nowe w chwili otwarcia. */ fresh: Set<string>; portals: PortalMail[]; nextKey: string }) {
  const firm = firmOf(row);
  const nip = nipCheck(row.nip, row.registryNip);
  const open = isOpen(row);
  const here = inboxHref(filter, { id: itemKey(row) });
  const next = inboxHref(filter, { obok: nextKey });
  const last = mails.filter((m) => m.kind !== "potwierdzenie").at(-1)?.id;
  return (
    <>
      <PaneHead
        back={inboxHref(filter)}
        backLabel="Wszystkie zgłoszenia"
        title={firm.name ?? row.name ?? row.email}
        meta={<><b>{kindText(row)}</b><PortalTag slug={row.portal ?? ""} name={row.portalName ?? "portal nieznany"} /><SubmissionStatus status={row.status} /></>}
        actions={open ? (
          <>
            {TARGET_STATUSES[row.source].includes("rejected") ? <StatusButton row={row} status="rejected" label="Odrzuć" back={next} ghost /> : null}
            <StatusButton row={row} status="done" label="Załatwione" back={next} icon />
          </>
        ) : <StatusButton row={row} status="new" label="Przywróć do nowych" back={next} ghost />}
      />
      <div className="ib-scroll">
        <dl className="ib-facts">
          {row.source === "requests" ? null : <Field label={row.role ? upper(row.role) : "Kto"}>{row.name}</Field>}
          <Field label="E-mail"><a href={`mailto:${row.email}`}>{row.email}</a></Field>
          {row.source === "requests" ? null : <Field label="Telefon">{row.phone ? <a href={`tel:${row.phone.replace(/[^\d+]/g, "")}`}>{row.phone}</a> : null}</Field>}
          {row.source === "leads" ? null : <Field label="NIP">{row.nip ? <>{row.nip} {nip ? <Pill tone={nip.tone}>{nip.text}</Pill> : null}</> : null}</Field>}
          <Field label="Profil firmy">
            {firm.name ? (
              <>
                {firm.url ? <a href={firm.url} target="_blank" rel="noopener noreferrer">Otwórz na portalu</a> : <span>{firm.name}</span>}
                {row.source === "claims" && row.portal && row.listingId ? <Link href={`/admin/portale/${row.portal}/firmy/${row.listingId}`}>Karta w naszej bazie</Link> : null}
                {row.firmName && firm.about && firm.about !== firm.url ? <span className="muted">w zgłoszeniu: {firm.about}</span> : null}
              </>
            ) : <span className="muted">{NO_PROFILE}</span>}
          </Field>
        </dl>
        <div className="ib-thread">
          <article className="ib-msg">
            <header><b>{row.name ?? row.email}</b><span className="ib-snip">{FORM_LABEL[row.source]}</span><time dateTime={row.createdAt.toISOString()}>{formatDateTime(row.createdAt)}</time></header>
            <div className="ib-body"><p>{firm.text ?? <span className="muted">Bez wiadomości, sam formularz.</span>}</p></div>
          </article>
          {mails.map((m) => <Message key={m.id} mail={m} open={m.id === last || fresh.has(m.id) || m.status === "error"} />)}
          {row.handledAt && !open ? <p className="ib-note">Zamknięte {formatDateTime(row.handledAt)}</p> : null}
        </div>
      </div>
      {portals.length ? (
        <Composer senders={portals.map((p) => ({ slug: p.slug, address: portalAddress(p) }))} portal={row.portal && portals.some((p) => p.slug === row.portal) ? row.portal : null} back={here} to={row.email} source={row.source} item={row.id} next={open ? next : undefined} />
      ) : null}
    </>
  );
}

const STATE = { odpowiedzial: <span className="ib-state hot">Odpowiedział(a)</span>, odpisane: <span className="ib-state good">Odpisane</span> };

export default async function AdminZgloszenia({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin(PATH);
  const sp = await searchParams;
  const f = parseFilter(sp);
  const clicked = parseItem(one(sp.id));
  const beside = parseItem(one(sp.obok));
  const res = await safely(async () => {
    const [counts, rows, byId] = await Promise.all([loadOpenCounts(), listZgloszenia(f), clicked ? getZgloszenie(clicked.source, clicked.id) : null]);
    // Link może prowadzić do zgłoszenia spoza filtra (np. z poczty do już zamkniętego), wtedy i tak je otwieramy.
    const row = clicked ? byId : ((beside && rows.find((r) => itemKey(r) === itemKey(beside))) ?? rows[0] ?? null);
    return { counts, rows, row };
  });
  const { counts, rows, row } = res.ok ? res.value : { counts: [], rows: [], row: null };
  // Bez migracji 0021 skrzynka działa jak dotąd, tylko bez odpowiadania.
  const mailRes = await safely(async () => ({ portals: await listMailPortals(), mails: await mailsFor(row && !rows.some((r) => itemKey(r) === itemKey(row)) ? [...rows, row] : rows) }));
  const mailsOf = (r: Zgloszenie) => (mailRes.ok ? mailRes.value.mails.get(r.source + r.id) ?? [] : []);
  const fresh = new Set(row ? mailsOf(row).filter((m) => m.status === "new").map((m) => m.id) : []);
  // Przeczytane dopiero po kliknięciu, nie wtedy, gdy pozycja otworzyła się sama obok listy.
  if (clicked && fresh.size) await safely(() => markRead([...fresh]));

  const waiting = (source: string | null, portal = f.portal) =>
    counts.filter((c) => (!source || c.source === source) && (!portal || (c.portal ?? UNKNOWN_PORTAL) === portal)).reduce((s, c) => s + c.n, 0);
  const portals = [...new Map(counts.map((c) => [c.portal ?? UNKNOWN_PORTAL, c.portalName ?? c.portal ?? "Portal nieznany"])).entries()];
  // W zamkniętych są też portale, na których nic już nie czeka.
  for (const p of mailRes.ok ? mailRes.value.portals : []) if (!portals.some(([slug]) => slug === p.slug)) portals.push([p.slug, p.domain]);
  if (f.portal && !portals.some(([slug]) => slug === f.portal)) portals.push([f.portal, f.portal]);

  const closed = parseItem(one(sp.zamkniete));
  const ok = one(sp.ok);
  return (
    <AppShell user={me} current={PATH}>
      <div className={`ib-page${clicked ? " is-open" : ""}`}>
        <PageHeader title="Zgłoszenia z portali" sub="Formularze wysłane na portalach rankingowych. Załatwione znikają z licznika." />
        <Notice error={one(sp.error)} ok={closed ? null : ok} />
        {closed ? (
          <div className="ok ib-undo" role="status">
            <span>{ok ? `${ok} ` : ""}Zgłoszenie zamknięte.</span>
            <StatusButton row={closed} status="new" label="Cofnij" back={inboxHref({ ...f, open: true }, { id: itemKey(closed) })} ghost />
          </div>
        ) : null}
        {!res.ok ? (
          <EmptyState icon="database" title="Skrzynka nie jest jeszcze gotowa">{MIGRATION_0020_HINT}</EmptyState>
        ) : (
          <>
            <div className="ib-bar">
              <Tabs label="Stan zgłoszeń" items={[
                { label: "Czekają", href: inboxHref(f, { open: true }), active: f.open, n: waiting(null), alert: true },
                { label: "Zamknięte", href: inboxHref(f, { open: false }), active: !f.open },
              ]} />
              <PortalFilter value={f.portal} options={[["", "Wszystkie portale"], ...portals].map(([slug, name]) => {
                const n = slug && f.open ? waiting(f.source, slug) : 0;
                return { value: slug, label: n ? `${name} (${n})` : name, href: inboxHref(f, { portal: slug }) };
              })} />
            </div>
            <Inbox
              open={Boolean(clicked)}
              list={
                <>
                  <Search path={PATH} q={f.q} hidden={{ typ: f.tab, stan: f.open ? "" : "zalatwione", portal: f.portal }} clear={inboxHref(f, { q: "" })} label="Szukaj: firma, e-mail, treść" />
                  <nav className="ib-chips" aria-label="Rodzaj zgłoszeń">
                    {TABS.map((t) => {
                      const n = f.open ? waiting(t.source) : 0;
                      return <Link key={t.key} href={inboxHref(f, { tab: t.key })} scroll={false} prefetch={false} aria-current={t.key === f.tab ? "page" : undefined}>{t.short}{n ? ` ${n}` : ""}</Link>;
                    })}
                  </nav>
                  {rows.length ? (
                    <ul>
                      {rows.map((r) => {
                        const firm = firmOf(r);
                        const mails = mailsOf(r);
                        const state = threadState(mails);
                        return (
                          <Row key={itemKey(r)} href={inboxHref(f, { id: itemKey(r) })} active={Boolean(row && itemKey(r) === itemKey(row))} unread={mails.some((m) => m.status === "new" && !(clicked && fresh.has(m.id)))}
                            title={firm.name ?? r.name ?? r.email} time={r.createdAt} kind={<em className={/^remov/.test(r.kind) ? "bad" : undefined}>{kindText(r)}</em>}
                            text={snippet(firm.text ?? "")} portal={r.portal ? { slug: r.portal, name: r.portalName ?? r.portal } : null}
                            state={r.status === "rejected" ? <span className="ib-state bad">Odrzucone</span> : state ? STATE[state] : null} />
                        );
                      })}
                      {rows.length === LIST_LIMIT ? <li className="ib-note">Widać {LIST_LIMIT} najnowszych. Starsze znajdziesz szukaniem.</li> : null}
                    </ul>
                  ) : (
                    <EmptyState icon={f.q ? "search" : f.open ? "check" : "mail"} title={f.q ? "Nic nie znaleziono" : f.open ? "Nic nie czeka" : "Brak zamkniętych zgłoszeń"}
                      action={f.q ? <Link className="btn sm ghost" href={inboxHref(f, { open: !f.open })}>{f.open ? "Szukaj w zamkniętych" : "Szukaj w czekających"}</Link> : undefined}>
                      {f.q ? null : f.open ? "Nowe formularze z portali pojawią się tutaj." : "Tu trafiają zgłoszenia załatwione i odrzucone."}
                    </EmptyState>
                  )}
                </>
              }
            >
              {row ? (
                <Detail key={itemKey(row)} row={row} filter={f} mails={mailsOf(row)} fresh={fresh} portals={mailRes.ok ? mailRes.value.portals : []} nextKey={neighbour(rows.map(itemKey), itemKey(row))} />
              ) : (
                <EmptyState icon="list" title={clicked ? "Nie ma takiego zgłoszenia" : "Wybierz zgłoszenie z listy"} action={clicked ? <Link className="btn sm ghost" href={inboxHref(f)}>Wszystkie zgłoszenia</Link> : undefined} />
              )}
            </Inbox>
          </>
        )}
      </div>
    </AppShell>
  );
}

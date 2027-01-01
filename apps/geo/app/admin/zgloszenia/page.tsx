import Link from "next/link";
import type { ReactNode } from "react";

import { setZgloszenieStatusAction } from "@/app/admin/actions";
import { MailThread, ReplyForm } from "@/components/poczta/parts";
import { Notice, one, type SP } from "@/components/Notice";
import { SubmissionStatus } from "@/components/portal/parts";
import { AppShell } from "@/components/shell/AppShell";
import { Card, EmptyState, PageHeader, Pill, Segmented } from "@/components/ui/ui";
import { formatDateTime } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { safely } from "@/lib/master-repo";
import type { PortalMail } from "@/lib/poczta";
import { listMailPortals, type Mail, mailsFor } from "@/lib/poczta-repo";
import { type Filter, FORM_LABEL, inboxHref, kindLabel, nipCheck, parseFilter, profileUrl, SOURCE_LABEL, splitMessage, TABS, TARGET_STATUSES, UNKNOWN_PORTAL } from "@/lib/zgloszenia";
import { listZgloszenia, loadOpenCounts, MIGRATION_0020_HINT, type Zgloszenie } from "@/lib/zgloszenia-repo";

export const metadata = { title: "Zgłoszenia z portali" };
export const dynamic = "force-dynamic";

function StatusButton({ row, status, label, back, ghost }: { row: Zgloszenie; status: string; label: string; back: string; ghost?: boolean }) {
  return (
    <form action={setZgloszenieStatusAction}>
      <input type="hidden" name="source" value={row.source} />
      <input type="hidden" name="id" value={row.id} />
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="back" value={back} />
      <button type="submit" className={`btn sm${ghost ? " ghost" : ""}`}>{label}</button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children ?? <span className="muted">nie podano</span>}</dd>
    </div>
  );
}

function Item({ row, filter, mails, portals }: { row: Zgloszenie; filter: Filter; mails: Mail[]; portals: PortalMail[] }) {
  const back = inboxHref(filter);
  const nip = nipCheck(row.nip, row.registryNip);
  const open = row.status === "new" || row.status === "in_progress";
  const { about, text } = splitMessage(row.source, row.message);
  const firmUrl = profileUrl(row.portalUrl, row.firmPath, about);
  const firm = row.firmName ? `${row.firmName}${row.cityName ? `, ${row.cityName}` : ""}` : about;
  return (
    <Card className={`msg${open ? "" : " done"}`}>
      <div className="msg-h">
        <div className="msg-who">
          <div className="msg-tags">
            <Pill tone={open ? "brand" : "neutral"} outline={!open}>{SOURCE_LABEL[row.source]}</Pill>
            <b>{kindLabel(row.source, row.kind)}</b>
          </div>
          <div>
            Profil: {firm ? (firmUrl ? <a href={firmUrl} target="_blank" rel="noopener noreferrer">{firm}</a> : firm) : <Pill tone="bad">nie podano, którego dotyczy</Pill>}
            {row.firmName && about && about !== firmUrl ? <span className="muted small"> (w formularzu: {about})</span> : null}
          </div>
          {row.source === "claims" && row.portal && row.listingId ? (
            <div className="small"><Link href={`/admin/portale/${row.portal}/firmy/${row.listingId}`}>Karta firmy w naszej bazie</Link></div>
          ) : null}
          <div className="muted small">{row.portalName ?? "Portal nieznany (stara wiadomość)"}, {FORM_LABEL[row.source]}</div>
        </div>
        <div className="msg-meta">
          <SubmissionStatus status={row.status} />
          <span className="muted small">{formatDateTime(row.createdAt)}</span>
        </div>
      </div>
      <dl className="msg-contact">
        {row.source === "requests" ? null : <Field label="Kto">{row.name ? `${row.name}${row.role ? `, ${row.role}` : ""}` : null}</Field>}
        <Field label="E-mail"><a href={`mailto:${row.email}`}>{row.email}</a></Field>
        {row.source === "requests" ? null : <Field label="Telefon">{row.phone ? <a href={`tel:${row.phone.replace(/[^\d+]/g, "")}`}>{row.phone}</a> : null}</Field>}
        {row.source === "leads" ? null : (
          <Field label="NIP">{row.nip ? <>{row.nip} {nip ? <Pill tone={nip.tone}>{nip.text}</Pill> : null}</> : null}</Field>
        )}
      </dl>
      <p className="msg-body">{text ?? <span className="muted">Bez wiadomości.</span>}</p>
      <MailThread mails={mails} />
      <ReplyForm portals={portals} portal={row.portal} back={back} source={row.source} id={row.id} />
      <div className="msg-act">
        {row.handledAt ? <span className="muted small">Zamknięte {formatDateTime(row.handledAt)}</span> : null}
        {open ? (
          <>
            {TARGET_STATUSES[row.source].includes("rejected") ? <StatusButton row={row} status="rejected" label="Odrzuć" back={back} ghost /> : null}
            <StatusButton row={row} status="done" label="Oznacz jako załatwione" back={back} />
          </>
        ) : (
          <StatusButton row={row} status="new" label="Przywróć do nowych" back={back} ghost />
        )}
      </div>
    </Card>
  );
}

export default async function AdminZgloszenia({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin("/admin/zgloszenia");
  const sp = await searchParams;
  const f = parseFilter(sp);
  const res = await safely(async () => ({ counts: await loadOpenCounts(), rows: await listZgloszenia(f) }));
  // Bez migracji 0021 skrzynka działa jak dotąd, tylko bez odpowiadania.
  const mailRes = await safely(async () => ({ portals: await listMailPortals(), mails: await mailsFor(res.ok ? res.value.rows : []) }));
  const counts = res.ok ? res.value.counts : [];
  const waiting = (source: string | null, portal = f.portal) =>
    counts.filter((c) => (!source || c.source === source) && (!portal || (c.portal ?? UNKNOWN_PORTAL) === portal)).reduce((s, c) => s + c.n, 0);
  const portals = [...new Map(counts.map((c) => [c.portal ?? UNKNOWN_PORTAL, c.portalName ?? c.portal ?? "Portal nieznany"])).entries()];
  // Wybrany portal zostaje na liście także wtedy, gdy nic już na nim nie czeka.
  if (f.portal && !portals.some(([slug]) => slug === f.portal)) portals.push([f.portal, f.portal]);
  return (
    <AppShell user={me} current="/admin/zgloszenia">
      <PageHeader
        eyebrow="Administracja"
        title="Zgłoszenia z portali"
        sub="Wszystko, co ludzie wysłali na portalach rankingowych: zgłoszenia właścicieli, wiadomości od firm i zapytania klientów. Po odpowiedzi oznacz zgłoszenie jako załatwione, wtedy zniknie z licznika."
      />
      <Notice error={one(sp.error)} ok={one(sp.ok)} />
      {!res.ok ? (
        <EmptyState icon="database" title="Skrzynka nie jest jeszcze gotowa">{MIGRATION_0020_HINT}</EmptyState>
      ) : (
        <>
          <Segmented
            wrap
            label="Rodzaj zgłoszeń"
            items={TABS.map((t) => ({ label: `${t.label} (${waiting(t.source)})`, href: inboxHref(f, { tab: t.key }), active: t.key === f.tab }))}
          />
          <div className="msg-filters">
            <Link className={`btn sm${f.open ? "" : " ghost"}`} href={inboxHref(f, { open: true })} aria-current={f.open ? "page" : undefined}>Czekają</Link>
            <Link className={`btn sm${f.open ? " ghost" : ""}`} href={inboxHref(f, { open: false })} aria-current={f.open ? undefined : "page"}>Zamknięte</Link>
          </div>
          {portals.length > 1 || f.portal ? (
            <nav className="msg-filters" aria-label="Portal">
              <Link className={`btn sm${f.portal ? " ghost" : ""}`} href={inboxHref(f, { portal: "" })} aria-current={f.portal ? undefined : "page"}>Wszystkie portale</Link>
              {portals.map(([slug, name]) => (
                <Link key={slug} className={`btn sm${f.portal === slug ? "" : " ghost"}`} href={inboxHref(f, { portal: slug })} aria-current={f.portal === slug ? "page" : undefined}>
                  {name} ({waiting(f.source, slug)})
                </Link>
              ))}
            </nav>
          ) : null}
          {res.value.rows.length ? (
            <div className="msg-list">{res.value.rows.map((r) => <Item key={r.source + r.id} row={r} filter={f} mails={mailRes.ok ? mailRes.value.mails.get(r.source + r.id) ?? [] : []} portals={mailRes.ok ? mailRes.value.portals : []} />)}</div>
          ) : (
            <EmptyState icon={f.open ? "check" : "mail"} title={f.open ? "Nic nie czeka" : "Brak zamkniętych zgłoszeń"}>
              {f.open ? "Gdy ktoś wyśle formularz na którymś z portali, zobaczysz to tutaj." : "Tu trafiają zgłoszenia załatwione i odrzucone."}
            </EmptyState>
          )}
        </>
      )}
    </AppShell>
  );
}

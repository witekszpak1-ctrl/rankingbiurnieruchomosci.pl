import Link from "next/link";
import type { ReactNode } from "react";

import { PortalTag } from "@/components/ui/PortalTag";
import { Icon } from "@/components/ui/Icon";
import { formatDateTime } from "@/lib/admin-stats";
import type { Mail } from "@/lib/poczta-repo";
import { shortTime, snippet, splitQuote } from "@/lib/skrzynka";

/**
 * Skrzynka: lista po lewej, otwarta pozycja po prawej, na telefonie jedno albo drugie. Układ z modułu „Asystent DM” (panel flyilo,
 * /admin/messenger), przepisany na wygląd AI Stats. Używają go /admin/zgloszenia i /admin/poczta.
 */
export function Inbox({ open, list, children }: { /** Otwarte kliknięciem: na telefonie widać wtedy pozycję zamiast listy. */ open: boolean; list: ReactNode; children: ReactNode }) {
  return (
    <div className={`ib${open ? " is-open" : ""}`}>
      <div className="ib-list">{list}</div>
      <div className="ib-pane">{children}</div>
    </div>
  );
}

export function Tabs({ items, label }: { items: { label: string; href: string; active: boolean; n?: number; alert?: boolean }[]; label: string }) {
  return (
    <nav className="ib-tabs" aria-label={label}>
      {items.map((i) => (
        <Link key={i.label} href={i.href} scroll={false} prefetch={false} aria-current={i.active ? "page" : undefined}>
          {i.label}{i.n ? <span className={i.alert ? "ib-n alert" : "ib-n"}>{i.n}</span> : null}
        </Link>
      ))}
    </nav>
  );
}

/** Szukanie nad listą, której dotyczy. `hidden` to filtry, które mają zostać. */
export function Search({ path, q, hidden, clear, label }: { path: string; q: string; hidden: Record<string, string>; clear: string; label: string }) {
  return (
    <form action={path} className="ib-search" role="search">
      {Object.entries(hidden).filter(([, v]) => v).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <Icon name="search" size={16} />
      <input key={q} type="text" name="q" defaultValue={q} maxLength={80} placeholder={label} aria-label={label} autoComplete="off" />
      {q ? <Link href={clear} prefetch={false} aria-label="Wyczyść szukanie"><Icon name="x" size={16} /></Link> : null}
    </form>
  );
}

export function Row({ href, active, unread, title, time, kind, text, portal, state }: {
  href: string; active: boolean; unread?: boolean; title: string; time: Date; kind?: ReactNode; text: string;
  portal: { slug: string; name: string } | null; state?: ReactNode;
}) {
  return (
    <li>
      <Link href={href} scroll={false} prefetch={false} className={`ib-row${unread ? " unread" : ""}`} aria-current={active ? "true" : undefined}>
        <span className="ib-r1">{unread ? <i className="ib-dot" role="img" aria-label="Nowe" /> : null}<b>{title}</b><time dateTime={time.toISOString()}>{shortTime(time)}</time></span>
        <span className="ib-r2">{kind}{text}</span>
        <span className="ib-r3">{portal ? <PortalTag slug={portal.slug} name={portal.name} /> : <PortalTag slug="" name="portal nieznany" />}{state}</span>
      </Link>
    </li>
  );
}

export function PaneHead({ back, backLabel, title, meta, actions }: { back: string; backLabel: string; title: ReactNode; meta: ReactNode; actions?: ReactNode }) {
  return (
    <header className="ib-head">
      <Link href={back} prefetch={false} className="ib-back"><Icon name="chevron" size={16} />{backLabel}</Link>
      <div className="ib-head-t"><h2>{title}</h2><div className="ib-meta">{meta}</div></div>
      {actions ? <div className="ib-acts">{actions}</div> : null}
    </header>
  );
}

export function Body({ text }: { text: string }) {
  const { text: main, quote } = splitQuote(text);
  return (
    <div className="ib-body">
      <p>{main || <span className="muted">Wiadomość bez tekstu.</span>}</p>
      {quote ? <details><summary>Pokaż cytowaną wiadomość</summary><p className="muted">{quote}</p></details> : null}
    </div>
  );
}

const OUT: Partial<Record<Mail["kind"], string>> = { potwierdzenie: "Automatyczne potwierdzenie", odpowiedz: "My", mail: "My" };

/** Jedna wiadomość w rozmowie. Zwinięta pokazuje początek treści. */
export function Message({ mail, open }: { mail: Mail; open: boolean }) {
  const out = mail.direction === "out";
  return (
    <details className={`ib-msg${out ? " out" : ""}`} open={open}>
      <summary>
        <b>{out ? OUT[mail.kind] : mail.fromName || mail.from}</b>
        <span className="ib-snip">{snippet(mail.body)}</span>
        <time dateTime={mail.createdAt.toISOString()}>{formatDateTime(mail.createdAt)}</time>
      </summary>
      {mail.status === "error" ? <p className="error" role="alert">Mail nie wyszedł: {mail.error}</p> : null}
      {mail.status === "sending" ? <p className="error" role="alert">Wysyłanie zostało przerwane. Sprawdź, czy mail dotarł, zanim wyślesz go drugi raz.</p> : null}
      <Body text={mail.body} />
      {mail.attachments.length ? (
        <p className="ib-files" title="Pliki są w skrzynce na serwerze poczty">
          <Icon name="file" size={15} />Załączniki (do otwarcia w skrzynce na serwerze poczty): {mail.attachments.map((a) => a.name).join(", ")}
        </p>
      ) : null}
    </details>
  );
}

export function MailTag({ mail }: { mail: Pick<Mail, "status" | "kind" | "direction"> }) {
  if (mail.status === "error") return <span className="ib-state bad">Nie wyszedł</span>;
  if (mail.status === "sending") return <span className="ib-state bad">Wysyłanie przerwane</span>;
  if (mail.kind === "potwierdzenie") return <span className="ib-state">Automatyczne</span>;
  return null;
}

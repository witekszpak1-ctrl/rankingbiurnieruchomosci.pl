import Link from "next/link";

import { Pill } from "@/components/ui/ui";
import type { Tone } from "@/lib/score";
import { CLASSIFICATION_LABEL, FIRM_STATUS_LABEL, SUBMISSION_STATUS_LABEL, VERIFICATION_LABEL } from "@/lib/portal-detail";

export const firmTone = (s: string): Tone => (s === "published" ? "good" : s === "rejected" || s === "removed" ? "bad" : s === "candidate" ? "neutral" : "warn");
export const domainTone = (s: string): Tone => (s === "verified" ? "good" : s === "rejected" ? "bad" : s === "candidate" ? "neutral" : "warn");
export const submissionTone = (s: string): Tone => (s === "new" ? "warn" : s === "done" ? "good" : s === "rejected" ? "bad" : "neutral");

export function FirmStatus({ status }: { status: string | null }) {
  if (!status) return <>-</>;
  return <Pill tone={firmTone(status)} dot>{FIRM_STATUS_LABEL[status] ?? status}</Pill>;
}

export function DomainStatus({ status }: { status: string | null }) {
  if (!status) return <>-</>;
  return <Pill tone={domainTone(status)} dot>{VERIFICATION_LABEL[status] ?? status}</Pill>;
}

export function SubmissionStatus({ status }: { status: string }) {
  return <Pill tone={submissionTone(status)} dot>{SUBMISSION_STATUS_LABEL[status] ?? status}</Pill>;
}

export const classificationLabel = (c: string | null) => (c ? (CLASSIFICATION_LABEL[c] ?? c) : "-");

export function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <p className="pager">
      {page > 0 ? <Link className="btn ghost sm" href={href(page - 1)}>Poprzednia strona</Link> : null}
      <span className="muted small">Strona {page + 1} z {pages}</span>
      {page + 1 < pages ? <Link className="btn ghost sm" href={href(page + 1)}>Następna strona</Link> : null}
    </p>
  );
}

export function ReadOnlyNote({ children }: { children?: React.ReactNode }) {
  return <p className="ro-note">{children ?? "Podgląd tylko do odczytu. Decyzje (zatwierdzanie, odrzucanie, publikacja) podejmujesz w panelu portalu."}</p>;
}

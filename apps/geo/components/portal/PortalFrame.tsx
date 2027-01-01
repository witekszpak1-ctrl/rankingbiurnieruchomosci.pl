import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { AppShell } from "@/components/shell/AppShell";
import { PageHeader, Pill } from "@/components/ui/ui";
import type { User } from "@/lib/auth";
import { PORTAL_STATUS_LABEL, portalTone } from "@/lib/master";
import { getPortal, MIGRATION_HINT, safely } from "@/lib/master-repo";
import { portalAdminUrl, portalTabs } from "@/lib/portal-detail";

const SLUG_RE = /^[a-z0-9-]{2,40}$/;

export function validSlug(slug: string): boolean {
  return SLUG_RE.test(slug);
}

/**
 * Wspólna rama stron szczegółów portalu: powłoka, nagłówek z przyciskami (portal, panel portalu) i zakładki.
 * Zakładki to osobne adresy (/admin/portale/<slug>/firmy itd.). Decyzje (firmy, domeny, miasta)
 * zapisują akcje z app/admin/actions.ts przez funkcje bazy (lib/portal-zarzadzanie.ts).
 */
export async function PortalFrame({ me, slug, tab, children, eyebrowExtra }: { me: User; slug: string; tab: string; children: (portal: NonNullable<Awaited<ReturnType<typeof getPortal>>>) => ReactNode | Promise<ReactNode>; eyebrowExtra?: ReactNode }) {
  if (!validSlug(slug)) notFound();
  const pres = await safely(() => getPortal(slug));
  if (pres.ok && !pres.value) notFound();
  const portal = pres.ok ? pres.value : null;
  // Własny panel ma już tylko portal nieruchomości (limity i klucz API, teksty miast, oferty); pozostałe odsyłają tutaj.
  const adminUrl = slug === "nieruchomosci" && portal?.url?.startsWith("https://") ? portalAdminUrl(portal.url) : null;
  const tabs = portalTabs(slug);
  const content = portal ? await children(portal) : null;
  return (
    <AppShell user={me} current={`/admin/portale/${slug}`}>
      <PageHeader
        eyebrow={<><Link href="/admin/portale">Portale</Link>{eyebrowExtra}</>}
        title={portal?.name ?? slug}
        sub={portal ? <><Pill tone={portalTone(portal.status)} dot>{PORTAL_STATUS_LABEL[portal.status]}</Pill> {portal.domain ?? "brak domeny"}{portal.notes ? `. ${portal.notes}` : ""}</> : undefined}
        actions={
          <>
            {adminUrl ? <a className="btn sm" href={adminUrl} target="_blank" rel="noopener noreferrer">Otwórz panel portalu</a> : null}
            {portal?.url ? <a className="btn ghost sm" href={portal.url} target="_blank" rel="noopener noreferrer">Portal</a> : null}
          </>
        }
      />
      <nav className="ptabs" aria-label={`Sekcje portalu ${portal?.name ?? slug}`}>
        {tabs.map((t) => (
          <Link key={t.key} href={t.path} aria-current={t.key === tab ? "page" : undefined}>{t.label}</Link>
        ))}
      </nav>
      {!portal ? <p className="error" role="alert">{MIGRATION_HINT}</p> : content}
    </AppShell>
  );
}

/** Odnośnik do panelu portalu, tylko tam, gdzie panel jeszcze jest (portal nieruchomości). */
export function PortalAdminLink({ portalUrl, path, children }: { portalUrl: string | null | undefined; path: string; children: ReactNode }) {
  const href = portalUrl?.includes("rankingbiurnieruchomosci.pl") ? portalAdminUrl(portalUrl, path) : null;
  if (!href) return null;
  return <a className="btn ghost sm" href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

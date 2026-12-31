import Link from "next/link";
import { notFound } from "next/navigation";

import { PortalAdminLink, PortalFrame } from "@/components/portal/PortalFrame";
import { classificationLabel, DomainStatus, FirmStatus, ReadOnlyNote, SubmissionStatus } from "@/components/portal/parts";
import { Card, DataTable, StatTile } from "@/components/ui/ui";
import { formatDate, formatDateTime, UUID_RE } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { formatInt } from "@/lib/chart";
import { safely } from "@/lib/master-repo";
import { loadOwnerContacts, type OwnerContact } from "@/lib/zgloszenia-repo";
import { loadFirm, MIGRATION_0007_HINT } from "@/lib/portal-detail-repo";

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<string, string> = { jdg: "jednoosobowa działalność", spolka: "spółka", inne: "inna forma" };

export default async function PortalFirm({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const me = await requireAdmin(`/admin/portale/${slug}/firmy/${id}`);
  if (!UUID_RE.test(id)) notFound();
  const base = `/admin/portale/${slug}`;
  return (
    <PortalFrame me={me} slug={slug} tab="firmy" eyebrowExtra={<> / <Link href={`${base}/firmy`}>Firmy</Link></>}>
      {async (portal) => {
        const res = await safely(() => loadFirm(slug, id));
        if (!res.ok) return <p className="error" role="alert">{MIGRATION_0007_HINT}</p>;
        if (!res.value) notFound(); // także gdy wpis należy do innej branży
        const { firm, domains, facts } = res.value;
        // Brak migracji 0020 nie może zabrać całej karty firmy.
        const owner = await safely(() => loadOwnerContacts(id));
        const factsTotal = facts.reduce((s, x) => s + x.n, 0);
        return (
          <>
            <ReadOnlyNote>Karta firmy tylko do odczytu. Publikację, odrzucenie i zatwierdzenie domeny wykonasz w panelu portalu.</ReadOnlyNote>
            <h2 className="sec" style={{ marginTop: 0 }}>{firm.firmName} <span className="muted small">{firm.cityName}</span></h2>
            <p>
              <FirmStatus status={firm.status} />{" "}
              <PortalAdminLink portalUrl={portal.url} path={`/firms/${firm.listingId}`}>Otwórz firmę w panelu portalu</PortalAdminLink>{" "}
              {firm.status === "published" && firm.listingSlug && portal.url ? (
                <a className="btn ghost sm" href={`${portal.url.replace(/\/+$/, "")}/${firm.citySlug}/${firm.listingSlug}`} target="_blank" rel="noopener noreferrer">Profil na portalu</a>
              ) : null}
            </p>
            <div className="g4">
              <StatTile label="Opublikowana" value={formatDate(firm.publishedAt)} note={`dodana ${formatDate(firm.createdAt)}`} />
              <StatTile label="Zebrane informacje" value={formatInt(firm.factsCount)} note={`ceny: ${formatInt(firm.pricesCount)}`} />
              <StatTile label="Opis" value={firm.hasDescription ? "jest" : "brak"} note={firm.descriptionStatus ? `status: ${firm.descriptionStatus}` : "brak opisu"} />
              <StatTile label="Ocena Google" value={firm.googleRating === null ? "brak" : firm.googleRating.toFixed(1).replace(".", ",")} note={firm.googleRatingCount ? `opinii: ${formatInt(firm.googleRatingCount)}` : undefined} />
            </div>
            {owner.ok && owner.value.length ? (
              <Card flush className="mt-16" title="Kontakt od właściciela" sub="Z formularza „Jestem właścicielem”. Widoczny tylko tutaj, nie na publicznym profilu.">
                <DataTable
                  columns={[
                    { header: "Kto", cell: (o: OwnerContact) => <>{o.name ?? "-"}{o.role ? <div className="muted small">{o.role}</div> : null}</> },
                    { header: "Telefon", cell: (o) => (o.phone ? <a href={`tel:${o.phone.replace(/[^\d+]/g, "")}`}>{o.phone}</a> : "-") },
                    { header: "E-mail", cell: (o) => <a href={`mailto:${o.email}`}>{o.email}</a> },
                    { header: "Zgłoszenie", cell: (o) => <SubmissionStatus status={o.status} /> },
                    { header: "Data", cell: (o) => formatDate(o.createdAt) },
                  ]}
                  rows={owner.value}
                  rowKey={(o) => o.id}
                />
              </Card>
            ) : null}
            <div className="g2 mt-16">
              <Card title="Podmiot z rejestru" sub="Tylko forma i status (bez numerów i nazw podmiotu)">
                <p className="small">Forma prawna: {firm.legalForm ?? "-"}</p>
                <p className="small">Rodzaj: {firm.entityKind ? (KIND_LABEL[firm.entityKind] ?? firm.entityKind) : "-"}</p>
                <p className="small">Status VAT: {firm.vatStatus ?? "-"}</p>
                <p className="small">Początek działalności: {formatDate(firm.entityStartDate)}</p>
              </Card>
              <Card title="Zebrane informacje według rodzaju" sub={`Razem ${formatInt(factsTotal)}`}>
                <DataTable
                  columns={[
                    { header: "Rodzaj", cell: (x: (typeof facts)[number]) => x.type },
                    { header: "Liczba", num: true, cell: (x) => x.n },
                    { header: "Ostatnio", cell: (x) => formatDate(x.lastObservedAt) },
                  ]}
                  rows={facts}
                  rowKey={(x) => x.type}
                  empty="Brak zebranych informacji."
                />
              </Card>
            </div>
            <Card flush className="mt-16" title="Domeny firmy" sub="Weryfikacja i klasyfikacja z powodami (jak w panelu portalu)">
              <DataTable
                columns={[
                  { header: "Domena", cell: (d: (typeof domains)[number]) => (d.canonicalUrl ? <a href={d.canonicalUrl} target="_blank" rel="noopener noreferrer nofollow">{d.host}</a> : d.host) },
                  { header: "Weryfikacja", cell: (d) => <DomainStatus status={d.verificationStatus} /> },
                  { header: "Wynik", num: true, cell: (d) => d.verificationScore ?? "-" },
                  { header: "Klasyfikacja", cell: (d) => classificationLabel(d.classification) },
                  { header: "Powody", cell: (d) => <ul className="plain small">{[...d.verificationReasons, ...d.classificationReasons].map((r, i) => <li key={i}>{r}</li>)}</ul> },
                  { header: "Sprawdzona", cell: (d) => formatDateTime(d.lastCheckedAt) },
                ]}
                rows={domains}
                rowKey={(d) => d.host}
                empty="Brak domen."
              />
            </Card>
          </>
        );
      }}
    </PortalFrame>
  );
}

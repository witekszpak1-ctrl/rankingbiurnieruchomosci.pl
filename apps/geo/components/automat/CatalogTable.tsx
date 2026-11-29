import Link from "next/link";

import { Card, DataTable } from "@/components/ui/ui";
import { formatInt } from "@/lib/chart";
import { loadCatalogSummary, MIGRATION_HINT, safely, type CatalogRow } from "@/lib/master-repo";

const COLS: [keyof Omit<CatalogRow, "slug" | "name">, string][] = [
  ["domains", "Strony w bazie"],
  ["newDomains7d", "Nowe strony, 7 dni"],
  ["described24h", "Opisane, 24 godz."],
  ["describePending", "Czeka na opis"],
  ["published", "Opublikowane"],
  ["calls24h", "LiteScrape, 24 godz."],
  ["calls7d", "LiteScrape, 7 dni"],
];

/** Praca robota rozbita na katalogi (portale), z wierszem razem. */
export async function CatalogTable() {
  const res = await safely(loadCatalogSummary);
  if (!res.ok) return <p className="error" role="alert">{MIGRATION_HINT}</p>;
  const total: CatalogRow = { slug: "", name: "Razem", domains: 0, newDomains7d: 0, described24h: 0, describePending: 0, published: 0, calls24h: 0, calls7d: 0 };
  for (const r of res.value) for (const [k] of COLS) total[k] += r[k];
  return (
    <Card flush className="mt-16" title="Na katalogi" sub="Każdy portal osobno i razem">
      <DataTable
        columns={[
          { header: "Katalog", cell: (r: CatalogRow) => (r.slug ? <Link href={`/admin/portale/${r.slug}`}>{r.name}</Link> : <strong>{r.name}</strong>) },
          ...COLS.map(([k, header]) => ({ header, num: true, cell: (r: CatalogRow) => formatInt(r[k]) })),
        ]}
        rows={[...res.value, total]}
        rowKey={(r) => r.slug || "razem"}
        empty="Brak katalogów."
      />
    </Card>
  );
}

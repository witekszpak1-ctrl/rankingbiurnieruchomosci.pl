/** Nazwa portalu w jego stałym kolorze, żeby w tabelach od razu było widać, którego portalu dotyczy wiersz. */
const KNOWN = ["nieruchomosci", "rachunkowe", "oze", "remonty", "budowlane", "warsztaty", "przeprowadzki", "weterynarze"];

export function PortalTag({ slug, name }: { slug: string; name?: string }) {
  return <span className={`ptag ${KNOWN.includes(slug) ? `p-${slug}` : "p-inne"}`}>{name ?? slug}</span>;
}

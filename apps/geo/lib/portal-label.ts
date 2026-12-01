/**
 * Nazwa portalu w panelu: domena, jeśli portal ją ma, inaczej nazwa z rejestru (planowane portale bez domeny).
 * Decyzja właściciela z 1.12.2026: wszędzie nazwy domen zamiast nazw roboczych ("Prąd i Ciepło" -> rankingfirmoze.pl).
 */
export function portalLabelSql(alias = "p"): string {
  return `coalesce(nullif(${alias}.domain, ''), ${alias}.name)`;
}

export function portalLabel(p: { domain: string | null; name: string }): string {
  return p.domain?.trim() ? p.domain.trim() : p.name;
}

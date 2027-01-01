import { query } from "./db";

/**
 * Decyzje o portalach podejmowane w AI Stats (db/geo/0022_zarzadzanie_portalami.sql), te same co w panelu /admin portalu.
 * Zapis idzie tylko przez funkcje bazy, które pilnują branży i zapisują historię. Wynik: null = zrobione, tekst = powód odmowy.
 */

export const FIRM_ACTIONS = { publish: "Firma jest w katalogu.", unpublish: "Firma ukryta z katalogu.", reject: "Firma usunięta z katalogu." } as const;
export const CITY_ACTIONS = {
  enable: "Szukanie w mieście włączone.",
  disable: "Szukanie w mieście wyłączone.",
  next: "Miasto będzie szukane jako następne.",
  deep: "Miasto zostanie przeszukane dokładnie, po dzielnicach.",
} as const;

export const isFirmAction = (v: string): v is keyof typeof FIRM_ACTIONS => Object.hasOwn(FIRM_ACTIONS, v);
export const isCityAction = (v: string): v is keyof typeof CITY_ACTIONS => Object.hasOwn(CITY_ACTIONS, v);

/** Adres z nazwy, jak w katalogu: bez polskich znaków, małe litery, łączniki. */
export function slugify(text: string): string {
  return text
    .replace(/[łŁ]/g, "l")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const cleanPrompt = (text: string) => text.replace(/\r\n/g, "\n").replace(/[\u2013\u2014]/g, "-").trim();

async function decide(sql: string, params: unknown[]): Promise<string | null> {
  const rows = await query<{ error: string | null }>(`select ${sql} as error`, params);
  return rows[0]?.error ?? null;
}

export const setFirmStatus = (portal: string, listingId: string, action: string, firmName: string, force: boolean, actor: string) =>
  decide("geo.set_firm_status($1, $2, $3, $4, $5, $6)", [portal, listingId, action, slugify(firmName) || "firma", force, actor]);
export const setDomainDecision = (portal: string, domainId: string, approve: boolean, actor: string) =>
  decide("geo.set_domain_decision($1, $2, $3, $4)", [portal, domainId, approve, actor]);
export const setCityQueue = (portal: string, cityId: string, action: string, actor: string) =>
  decide("geo.set_city_queue($1, $2, $3, $4)", [portal, cityId, action, actor]);
export const addCity = (portal: string, name: string, actor: string) => decide("geo.add_city($1, $2, $3, $4)", [portal, name, slugify(name), actor]);
/** `null` przywraca wersję domyślną. */
export const setDescribePrompt = (text: string | null, actor: string) => decide("geo.set_describe_prompt($1, $2)", [text, actor]);

export type DescribePrompt = { text: string | null; defaultText: string | null; updatedAt: Date | null; updatedBy: string | null };

export async function loadDescribePrompt(): Promise<DescribePrompt> {
  const rows = await query<DescribePrompt>(
    `select text, default_text as "defaultText", updated_at as "updatedAt", updated_by as "updatedBy" from geo.v_describe_prompt`,
  );
  return rows[0];
}

export type AuditRow = { id: string; at: Date; actor: string; action: string; entityName: string | null; entityType: string | null };

export async function loadAuditLog(limit = 200): Promise<AuditRow[]> {
  return query<AuditRow>(
    `select id::text, at, actor, action, entity_name as "entityName", entity_type as "entityType" from geo.v_audit_log order by at desc, id desc limit $1`,
    [limit],
  );
}

const ACTION_LABEL: Record<string, string> = {
  "listing.publish": "dodanie firmy do katalogu", "listing.unpublish": "ukrycie firmy", "listing.reject": "usunięcie firmy z katalogu",
  "domain.approve": "zatwierdzenie strony firmy", "domain.reject": "odrzucenie strony firmy",
  "city.add": "dodanie miasta", "city.enable": "włączenie szukania w mieście", "city.disable": "wyłączenie szukania w mieście",
  "city.next": "miasto jako następne", "city.deep": "dokładne szukanie w mieście", "city.editorial": "tekst na stronie miasta",
  "prompt.update": "zmiana promptu opisów", "prompt.reset": "domyślny prompt opisów",
};
export const auditLabel = (action: string) => ACTION_LABEL[action] ?? action;

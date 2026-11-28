/**
 * Zakres danych panelu administratora portalu: baza katalogu jest wspólna dla branż, więc każde zapytanie panelu
 * (/admin) ogranicza dane do branży bieżącego portalu (PORTAL). Zasady (jak w robocie, `Repo.domain_scope`):
 * - wpisy (listings) zawsze mają branżę, filtrujemy po `listings.vertical_id`;
 * - domeny i przebiegi (domains, pipeline_runs, search_queries) mogą mieć branżę pustą, a pusta oznacza nieruchomości;
 * - marki, oferty, fakty itp. należą do branży przez swój wpis (listing) albo domenę;
 * - zgłoszenia (leads, owner_claims) przez wpis lub markę; wiadomości od firm (requests) nie mają powiązania z wpisem,
 *   więc przypisujemy je po NIP (patrz `requestScope`).
 * Slug wstawiamy jako literał po sprawdzeniu postaci (`verticalSlug`), tak samo jak w `vertical-scope.ts`.
 */
import type { PortalConfig } from "./portal";
import { inVertical, verticalIdSql, verticalSlug } from "./vertical-scope";

/** Branża z pustą wartością w kolumnach nullable (domeny, przebiegi) to nieruchomości. */
export const DEFAULT_VERTICAL = "nieruchomosci";

export function isDefaultVertical(portal?: PortalConfig): boolean {
  return verticalSlug(portal) === DEFAULT_VERTICAL;
}

/** Domeny, przebiegi i zapytania wyszukiwania: kolumna `<alias>.vertical_id`, pusta tylko dla nieruchomości. */
export function nullableVerticalScope(alias: string, portal?: PortalConfig): string {
  return `(${alias}.vertical_id = ${verticalIdSql(portal)}${isDefaultVertical(portal) ? ` or ${alias}.vertical_id is null` : ""})`;
}

export const domainScope = (alias = "d", portal?: PortalConfig) => nullableVerticalScope(alias, portal);
export const runScope = (alias = "r", portal?: PortalConfig) => nullableVerticalScope(alias, portal);
export const listingScope = (alias = "l", portal?: PortalConfig) => inVertical(alias, portal);

/** Marka (kolumna z identyfikatorem marki) ma wpis w branży portalu. */
export function brandScope(brandCol: string, portal?: PortalConfig): string {
  return `exists (select 1 from listings lz where lz.brand_id = ${brandCol} and ${inVertical("lz", portal)})`;
}

/** Wpis (kolumna z identyfikatorem wpisu) należy do branży portalu. */
export function listingIdScope(listingCol: string, portal?: PortalConfig): string {
  return `exists (select 1 from listings lz where lz.id = ${listingCol} and ${inVertical("lz", portal)})`;
}

/**
 * Zgłoszenia z formularzy: wpis albo marka w branży. Zgłoszenie bez wpisu i marki (firma usunięta) dostaje tylko
 * portal nieruchomości, żeby nie zginęło z panelu produkcyjnego.
 */
export function leadScope(alias: string, portal?: PortalConfig): string {
  const own = `(${brandScope(`${alias}.brand_id`, portal)} or ${listingIdScope(`${alias}.listing_id`, portal)})`;
  return isDefaultVertical(portal) ? `(${own} or (${alias}.brand_id is null and ${alias}.listing_id is null))` : own;
}

/**
 * Wiadomości od firm (tabela requests) nie mają powiązania z wpisem, tylko opcjonalny NIP. Przypisanie: NIP firmy
 * z wpisem w branży portalu. Wiadomości bez rozpoznanego NIP (puste albo nieznane) są widoczne w panelu nieruchomości
 * (jak dotąd). Dokładne przypisanie wymagałoby nowej kolumny (zmiana schematu, rola właściciela).
 */
export function requestScope(alias = "r", portal?: PortalConfig): string {
  const mine = `exists (select 1 from legal_entities lx join brands bx on bx.legal_entity_id = lx.id
        join listings lz on lz.brand_id = bx.id where lx.nip = ${alias}.nip and ${inVertical("lz", portal)})`;
  if (!isDefaultVertical(portal)) return `(${alias}.nip is not null and ${mine})`;
  return `(${mine} or ${alias}.nip is null or not exists (select 1 from legal_entities ly where ly.nip = ${alias}.nip))`;
}

/** Kolejka miast: nieruchomości w kolumnach `cities.*`, pozostałe branże w `vertical_cities`. */
export function usesVerticalCities(portal?: PortalConfig): boolean {
  return !isDefaultVertical(portal);
}

import { Pool } from "pg";

/**
 * Odczyt firm z katalogu rankingów (rankingbiurnieruchomosci.pl i inne portale, apps/web) do bazy firm we flyilo.
 * Tylko SELECT, przez osobny adres bazy KATALOG_DATABASE_URL (najlepiej rola tylko do odczytu).
 * Bierzemy wszystkie opublikowane firmy (jedna pozycja na firmę), z oficjalną stroną, jeśli jest (także niepotwierdzoną),
 * i adresem e-mail firmy (role, nie osobisty), z pominięciem
 * adresów z listy mail_suppressions (wypisani, odbicia, prośby o usunięcie).
 */

export type RankingFirm = {
  brandId: string;
  name: string;
  city: string;
  rankingUrl: string | null;
  /** Oficjalna strona firmy; null, gdy ranking jej nie zna (firma bez strony). */
  url: string | null;
  host: string | null;
  /** potwierdzona = zweryfikowana w katalogu, niepewna = oficjalna, ale niepotwierdzona, brak = bez strony. */
  site: SiteKind;
  email: string | null;
};

export type SiteKind = "potwierdzona" | "niepewna" | "brak";

const g = globalThis as unknown as { __katalogPool?: Pool };

export const katalogReady = () => Boolean((process.env.KATALOG_DATABASE_URL ?? "").trim());

function pool(): Pool {
  if (!g.__katalogPool) g.__katalogPool = new Pool({ connectionString: process.env.KATALOG_DATABASE_URL, max: 2 });
  return g.__katalogPool;
}

const SQL = `
with firms as (
  select distinct on (b.id)
    b.id as brand_id, b.name, c.name as city, c.slug as city_slug, l.slug as listing_slug, v.domain as portal
  from listings l
  join verticals v on v.id = l.vertical_id and v.slug = $1
  join brands b on b.id = l.brand_id
  join cities c on c.id = l.city_id
  where l.status = 'published'
  order by b.id, l.published_at desc nulls last
),
sites as (
  select distinct on (d.brand_id) d.brand_id, d.host, d.canonical_url,
    (d.classification = 'official' and d.verification_status in ('verified', 'probable')) as confirmed
  from domains d
  where d.brand_id is not null
    and d.classification in ('official', 'uncertain')
    and d.verification_status <> 'rejected'
    and coalesce(d.robots_status, 'unknown') <> 'disallowed'
  order by d.brand_id, (d.classification = 'official') desc, (d.verification_status = 'verified') desc, (d.verification_status = 'probable') desc,
    d.verification_score desc nulls last
),
mails as (
  select distinct on (ct.brand_id) ct.brand_id, ct.value as email
  from contacts ct
  where ct.kind = 'email'
    and coalesce(ct.mx_ok, true)
    and not exists (select 1 from mail_suppressions s where s.email_norm = lower(trim(ct.value)))
  order by ct.brand_id, (ct.email_kind = 'role') desc, ct.created_at
)
select f.brand_id, f.name, f.city, f.city_slug, f.listing_slug, f.portal, s.host, s.canonical_url, s.confirmed, m.email
from firms f
left join sites s on s.brand_id = f.brand_id
left join mails m on m.brand_id = f.brand_id
order by f.city, f.name
limit 20000`;

/** Firmy z rankingu danej branży (slug branży w katalogu, np. "nieruchomosci"). */
export async function fetchRankingFirms(vertical = "nieruchomosci"): Promise<RankingFirm[]> {
  const { rows } = await pool().query(SQL, [vertical]);
  return rows.map((r) => {
    const host = r.host ? String(r.host).toLowerCase() : null;
    const url = !host ? null : typeof r.canonical_url === "string" && /^https?:\/\//.test(r.canonical_url) ? r.canonical_url : `https://${host}/`;
    const site: SiteKind = !host ? "brak" : r.confirmed ? "potwierdzona" : "niepewna";
    return {
      brandId: String(r.brand_id),
      name: String(r.name),
      city: String(r.city ?? ""),
      rankingUrl: r.portal && r.city_slug && r.listing_slug ? `https://${r.portal}/${r.city_slug}/${r.listing_slug}` : null,
      url,
      host,
      site,
      email: r.email ? String(r.email).trim().toLowerCase() : null,
    };
  });
}

import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { GOALS, type Goal } from "@/lib/city-view";
import { query } from "@/lib/db";
import { inVertical } from "@/lib/vertical-scope";
import { slugify } from "@/lib/slug";

/**
 * Wyszukiwarka ze strony głównej: nazwa miasta -> strona miasta. Nieznane miasto wraca na stronę główną.
 * Wybrany cel (?cel=sprzedaz|kupno|wynajem) przechodzi do strony miasta jako gotowy filtr listy.
 *
 * Przekierowanie podaje samą ścieżkę, bez domeny. Na własnym serwerze (next start za serwerem proxy) request.nextUrl
 * ma adres https://localhost:3000, więc pełny adres odsyłał użytkownika na jego własny komputer (3.12.2026).
 */
export async function GET(request: NextRequest) {
  const raw = (request.nextUrl.searchParams.get("miasto") ?? "").trim().slice(0, 60);
  const slug = slugify(raw);
  const cel = request.nextUrl.searchParams.get("cel");
  const goal = (Object.keys(GOALS) as Goal[]).find((g) => g === cel) ?? null;
  if (slug) {
    const rows = await query<{ slug: string }>(
      `select c.slug from cities c where c.slug = $1
         and exists (select 1 from listings l where l.city_id = c.id and l.status = 'published' and ${inVertical("l")})`,
      [slug],
    );
    if (rows[0]) redirect(goal ? `/${rows[0].slug}?cel=${goal}#lista` : `/${rows[0].slug}`);
  }
  redirect(raw ? `/?brak=${encodeURIComponent(raw)}#miasta` : "/#miasta");
}

import { safeBack, sameOrigin, seeOther, withQuery } from "@/lib/http";
import { siteAccess } from "@/lib/panel";
import { getStoredSite, saveStoredSite } from "@/lib/store";
import { parseTracking } from "@/lib/tracking";
import { field } from "@/lib/text";

/**
 * Zapis kodów śledzących z panelu klienta (zakładka Integracje i piksele). Zapisujemy tylko identyfikatory
 * wyciągnięte z tego, co wkleił klient, nigdy surowy HTML ani skrypty. Strony demo są tylko do podglądu.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });

  const slug = field(form.get("slug"), 64);
  const access = await siteAccess(slug);
  if (!access) return new Response("Nie ma takiej strony", { status: 404 });
  if (!access.manage) return new Response("Brak dostępu", { status: 403 });
  const back = safeBack(form.get("back"), `/s/${slug}/panel/integracje`);
  if (access.entry.demo) return seeOther(withQuery(back, { blad: "demo" }));

  const stored = await getStoredSite(slug);
  if (!stored) return seeOther(withQuery(back, { blad: "demo" }));

  const raw = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : "";
  };
  const { value, bad } = parseTracking(raw, stored.tracking);
  await saveStoredSite({ ...stored, tracking: value });
  if (bad.length) return seeOther(withQuery(back, { zapisano: "1", blad: bad.join(",") }, `t-${bad[0]}`));
  return seeOther(withQuery(back, { zapisano: "1" }));
}

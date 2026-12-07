import { normalizeSiteUrl } from "@/lib/analiza/fetch";
import { notifyOperators } from "@/lib/mail";
import { originFrom } from "@/lib/config";
import { safeBack, sameOrigin, seeOther, withQuery } from "@/lib/http";
import { startAnalysis } from "@/lib/jobs";
import { clientIp, hit } from "@/lib/ratelimit";
import { createAnalysis } from "@/lib/store";
import { field } from "@/lib/text";

/**
 * Formularz z landingu: adres strony do darmowej analizy. Zakłada analizę, uruchamia ją w tle i przenosi na stronę
 * raportu, która pokazuje postęp, a potem wyniki i propozycję darmowej nowej strony.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  const back = safeBack(form.get("back"), "/");
  const which = field(form.get("form"), 10).replace(/[^a-z]/g, "") || "hero";
  const anchor = which === "final" ? "koniec" : "start";

  const ip = clientIp(req);
  if (!hit(`zgloszenie:${ip}`, 6, 10 * 60_000) || !hit(`zgloszenie-dzien:${ip}`, 20, 24 * 3600_000)) {
    return seeOther(withQuery(back, { zgloszenie: "limit", f: which }, anchor));
  }
  const site = normalizeSiteUrl(field(form.get("url"), 300));
  if (!site) return seeOther(withQuery(back, { zgloszenie: "blad", f: which }, anchor));

  const branza = field(form.get("branza"), 40).replace(/[^a-z0-9-]/g, "") || "ogolny";
  const a = await createAnalysis({ url: site.url, domain: site.domain, branza });
  startAnalysis(a.id, site.url, site.domain);
  await notifyOperators(`Nowa analiza: ${site.domain}`, `Ktoś sprawdza stronę ${site.url} (landing: ${branza}).\n\nRaport: ${originFrom(req)}/analiza/${a.id}`).catch(() => {});
  return seeOther(`/analiza/${a.id}`);
}

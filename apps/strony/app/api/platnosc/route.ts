import { originFrom, paymentSimulation, stripeReady } from "@/lib/config";
import { safeBack, sameOrigin, seeOther, withQuery } from "@/lib/http";
import { getPlan, isBilling } from "@/lib/landing";
import { siteAccess } from "@/lib/panel";
import { clientIp, hit } from "@/lib/ratelimit";
import { loadSettings } from "@/lib/settings";
import { savePayment } from "@/lib/store";
import { amountFor, createCheckout, markPaid } from "@/lib/stripe";
import { field } from "@/lib/text";

/**
 * "Przejdź do płatności" w panelu zamówienia: wybrany pakiet (strona albo pro) i sposób płatności (jednorazowo
 * albo abonament). Tylko właściciel strony (albo operator), tylko strona klienta w podglądzie.
 * Ze Stripe: zakładamy sesję Checkout i przekierowujemy do płatności. Lokalnie bez kluczy: płatność testowa.
 */
export async function POST(req: Request) {
  await loadSettings();
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  const slug = field(form.get("slug"), 64);
  const access = await siteAccess(slug);
  if (!access) return new Response("Nie ma takiej strony", { status: 404 });
  const back = safeBack(form.get("back"), `/s/${slug}/panel`);
  if (!access.manage || !access.entry.stored) return seeOther(withQuery(back, { platnosc: "brak_dostepu" }));
  const { site, ownerEmail } = access.entry.stored;
  if (site.status === "kupiona") return seeOther(withQuery(back, { platnosc: "ok" }));
  const plan = getPlan(field(form.get("plan"), 20));
  const billing = field(form.get("billing"), 20);
  if (!plan || !isBilling(billing)) return seeOther(withQuery(back, { platnosc: "pakiet" }));
  if (form.get("regulamin") !== "tak") return seeOther(withQuery(back, { platnosc: "regulamin" }));
  if (!hit(`platnosc:${clientIp(req)}`, 10, 15 * 60_000)) return seeOther(withQuery(back, { platnosc: "limit" }));
  const origin = originFrom(req);
  const amount = amountFor(plan, billing);

  if (paymentSimulation()) {
    const test = crypto.randomUUID();
    await markPaid(
      { id: `test-${test}`, slug, email: ownerEmail, amount, currency: "pln", simulated: true, plan: plan.id, billing, subscriptionId: billing === "abonament" ? `test-sub-${test}` : null },
      origin,
    );
    return seeOther(withQuery(back, { platnosc: "ok" }));
  }
  if (!stripeReady()) return seeOther(withQuery(back, { platnosc: "wylaczone" }));

  try {
    const s = await createCheckout({ site, email: ownerEmail, origin, cancelPath: back, plan, billing });
    const now = Date.now();
    await savePayment({ id: s.id, slug, email: ownerEmail, amount, currency: "pln", status: "oczekuje", simulated: false, invoiceUrl: null, createdAt: now, paidAt: null, plan: plan.id, billing, subscriptionId: null });
    return seeOther(s.url);
  } catch (err) {
    console.error(`[platnosc] ${slug}: ${(err as Error).message}`);
    return seeOther(withQuery(back, { platnosc: "blad" }));
  }
}

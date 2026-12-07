import { originFrom, siteUrl, stripeReady } from "@/lib/config";
import { seeOther, withQuery } from "@/lib/http";
import { loadSettings } from "@/lib/settings";
import { getSession, markPaid, sessionToPayment } from "@/lib/stripe";

/** Powrót klienta ze Stripe: sprawdzamy sesję u Stripe (nie ufamy samemu adresowi) i wracamy do panelu strony. */
export async function GET(req: Request) {
  await loadSettings();
  const id = new URL(req.url).searchParams.get("sesja") ?? "";
  const origin = originFrom(req);
  if (!stripeReady()) return seeOther("/");
  try {
    const s = await getSession(id);
    const p = sessionToPayment(s);
    if (!p.slug) return seeOther("/");
    const panel = `${siteUrl(origin, p.slug)}/panel`;
    if (s.payment_status === "paid") {
      await markPaid(p, origin);
      return seeOther(withQuery(panel, { platnosc: "ok" }));
    }
    // Przelewy24 i podobne metody potwierdzają płatność później (webhook checkout.session.async_payment_succeeded).
    return seeOther(withQuery(panel, { platnosc: "czeka" }));
  } catch (err) {
    console.error(`[platnosc] powrót: ${(err as Error).message}`);
    return seeOther("/");
  }
}

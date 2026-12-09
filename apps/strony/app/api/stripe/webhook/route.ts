import { key, originFrom } from "@/lib/config";
import { loadSettings } from "@/lib/settings";
import { getPayment, savePayment } from "@/lib/store";
import {
  endAfterInstallments,
  markPaid,
  recordInvoiceFailed,
  recordInvoicePaid,
  recordSubscriptionEnded,
  sessionToPayment,
  verifyStripeSignature,
  type StripeInvoice,
  type StripeSession,
  type StripeSubscription,
} from "@/lib/stripe";

/**
 * Webhook Stripe (adres do wpisania w panelu Stripe: <STRONY_URL>/api/stripe/webhook). Zdarzenia do zaznaczenia:
 * checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed,
 * checkout.session.expired (zakup strony), invoice.paid i invoice.payment_failed (kolejne raty),
 * customer.subscription.deleted (koniec rat). Podpis zawsze sprawdzany.
 */
export async function POST(req: Request) {
  await loadSettings();
  const secret = key("STRIPE_WEBHOOK_SECRET");
  const payload = await req.text();
  if (!secret || !verifyStripeSignature(payload, req.headers.get("stripe-signature"), secret)) {
    return new Response("Błędny podpis", { status: 400 });
  }
  let event: { type?: string; data?: { object?: { id?: string } } };
  try {
    event = JSON.parse(payload);
  } catch {
    return new Response("Błędne dane", { status: 400 });
  }
  const obj = event.data?.object;
  if (!obj?.id) return Response.json({ received: true });
  const origin = originFrom(req);
  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const s = obj as StripeSession;
        if (event.type === "checkout.session.async_payment_succeeded" || s.payment_status === "paid") {
          const p = sessionToPayment(s);
          await markPaid(p, origin);
          // Raty: po 12. racie koniec płatności (subskrypcja sama wygasa).
          if (p.subscriptionId) await endAfterInstallments(p.subscriptionId).catch((e) => console.error(`[stripe] koniec rat: ${(e as Error).message}`));
        }
        break;
      }
      case "checkout.session.async_payment_failed":
      case "checkout.session.expired": {
        const prev = await getPayment(obj.id);
        if (prev && prev.status === "oczekuje") await savePayment({ ...prev, status: "anulowana" });
        break;
      }
      case "invoice.paid":
        await recordInvoicePaid(obj as StripeInvoice);
        break;
      case "invoice.payment_failed":
        await recordInvoiceFailed(obj as StripeInvoice, origin);
        break;
      case "customer.subscription.deleted":
        await recordSubscriptionEnded(obj as StripeSubscription, origin);
        break;
    }
  } catch (err) {
    console.error(`[stripe] ${event.type}: ${(err as Error).message}`);
    return new Response("Błąd zapisu", { status: 500 }); // Stripe ponowi
  }
  return Response.json({ received: true });
}

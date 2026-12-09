import { createHmac, timingSafeEqual } from "node:crypto";
import { key, siteUrl, stripeReady } from "./config";
import { getPlan, isBilling, planAmount, RATY, totalInstallments, type Billing, type Plan, type PlanId } from "./landing";
import { mails, notifyOperators, sendMail } from "./mail";
import { loadSettings } from "./settings";
import { getPayment, getStoredSite, savePayment, saveStoredSite, type Payment, type SitePlan } from "./store";
import type { Site } from "./types";

/**
 * Płatność za stronę przez Stripe Checkout, zwykłymi zapytaniami HTTP (bez SDK). Kwota w groszach, waluta PLN.
 * Dwa pakiety (lib/landing.ts PLANS), każdy jednorazowo albo w abonamencie miesięcznym na co najmniej 12 miesięcy.
 * Jednorazowo: metody płatności włączone w panelu Stripe (karta, BLIK, Przelewy24), Stripe wystawia fakturę
 * (invoice_creation). Abonament: Stripe sam wystawia fakturę co miesiąc, płatność kartą (BLIK i Przelewy24
 * nie obsługują płatności cyklicznych). Potwierdzenie przychodzi webhookiem, a na wszelki wypadek sprawdzamy też
 * sesję po powrocie klienta ze Stripe. Oznaczenie płatności jest jednorazowe (drugi raz niczego nie zmienia).
 */

const API = "https://api.stripe.com/v1";

type StripeSession = {
  id: string;
  url?: string | null;
  mode?: "payment" | "subscription" | "setup";
  subscription?: string | { id?: string } | null;
  payment_status?: "paid" | "unpaid" | "no_payment_required";
  status?: string;
  amount_total?: number | null;
  currency?: string | null;
  metadata?: Record<string, string> | null;
  customer_details?: { email?: string | null } | null;
  customer_email?: string | null;
  invoice?: string | { id?: string; hosted_invoice_url?: string | null } | null;
};

async function stripe<T>(path: string, init: { method?: string; body?: URLSearchParams } = {}): Promise<T> {
  await loadSettings();
  const res = await fetch(`${API}${path}`, {
    method: init.method ?? "GET",
    headers: { Authorization: `Bearer ${key("STRIPE_SECRET_KEY")}`, ...(init.body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    body: init.body,
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!res.ok) throw new Error(`Stripe ${res.status}: ${data.error?.message ?? "błąd"}`.slice(0, 300));
  return data;
}

/** Kwota do zapłaty teraz, w groszach: cała cena albo pierwsza rata. */
export function amountFor(plan: Plan, billing: Billing): number {
  return Math.round((billing === "abonament" ? plan.monthly : plan.price) * 100);
}

export async function createCheckout(opts: { site: Site; email: string; origin: string; cancelPath: string; plan: Plan; billing: Billing }): Promise<{ id: string; url: string }> {
  const { site, email, origin, cancelPath, plan, billing } = opts;
  const sub = billing === "abonament";
  const meta = { slug: site.slug, plan: plan.id, billing };
  const b = new URLSearchParams();
  b.set("mode", sub ? "subscription" : "payment");
  b.set("locale", "pl");
  b.set("line_items[0][quantity]", "1");
  b.set("line_items[0][price_data][currency]", "pln");
  b.set("line_items[0][price_data][unit_amount]", String(amountFor(plan, billing)));
  b.set("line_items[0][price_data][product_data][name]", `${plan.name}${sub ? ` - ${RATY} rat` : ""} - ${site.company.name}`.slice(0, 250));
  b.set("customer_email", email);
  b.set("client_reference_id", site.slug);
  for (const [k, v] of Object.entries(meta)) b.set(`metadata[${k}]`, v);
  if (sub) {
    b.set("line_items[0][price_data][recurring][interval]", "month");
    for (const [k, v] of Object.entries(meta)) b.set(`subscription_data[metadata][${k}]`, v);
    b.set(
      "custom_text[submit][message]",
      `Zakup na raty: ${planAmount(plan, "abonament")}, razem ${totalInstallments(plan).toLocaleString("pl-PL")} zł. Po ${RATY} ratach płatności same się kończą, strona jest Twoja. Fakturę za każdą ratę wyślemy e-mailem.`,
    );
  } else {
    b.set("customer_creation", "always");
    for (const [k, v] of Object.entries(meta)) b.set(`payment_intent_data[metadata][${k}]`, v);
    b.set("invoice_creation[enabled]", "true");
    for (const [k, v] of Object.entries(meta)) b.set(`invoice_creation[invoice_data][metadata][${k}]`, v);
  }
  b.set("tax_id_collection[enabled]", "true");
  b.set("billing_address_collection", "required");
  b.set("success_url", `${origin}/api/platnosc/powrot?sesja={CHECKOUT_SESSION_ID}`);
  b.set("cancel_url", `${origin}${cancelPath}?platnosc=anulowana`);
  const s = await stripe<StripeSession>("/checkout/sessions", { method: "POST", body: b });
  if (!s.url) throw new Error("Stripe nie zwrócił adresu płatności.");
  return { id: s.id, url: s.url };
}

export async function getSession(id: string): Promise<StripeSession> {
  if (!/^cs_[A-Za-z0-9_]{10,200}$/.test(id)) throw new Error("Błędny identyfikator sesji.");
  return stripe<StripeSession>(`/checkout/sessions/${id}?expand[]=invoice`);
}

async function invoiceUrl(inv: StripeSession["invoice"]): Promise<string | null> {
  if (!inv) return null;
  if (typeof inv === "object") return inv.hosted_invoice_url ?? null;
  if (!stripeReady() || !/^in_[A-Za-z0-9]+$/.test(inv)) return null;
  const i = await stripe<{ hosted_invoice_url?: string | null }>(`/invoices/${inv}`).catch(() => null);
  return i?.hosted_invoice_url ?? null;
}

type PaidInput = {
  id: string;
  slug: string;
  email: string;
  amount: number;
  currency: string;
  simulated: boolean;
  invoice?: StripeSession["invoice"];
  plan: PlanId | null;
  billing: Billing | null;
  subscriptionId: string | null;
};

/** Zapisuje płatność i oznacza stronę jako kupioną. Zwraca slug strony albo null, gdy nie ma czego oznaczać. */
export async function markPaid(p: PaidInput, origin: string): Promise<string | null> {
  const stored = await getStoredSite(p.slug);
  if (!stored) {
    console.error(`[platnosc] ${p.id}: nie ma strony ${p.slug}`);
    return null;
  }
  const prev = await getPayment(p.id);
  if (prev?.status === "oplacona") return p.slug;
  const now = Date.now();
  const payment: Payment = {
    id: p.id,
    slug: p.slug,
    email: p.email || stored.ownerEmail,
    amount: p.amount,
    currency: p.currency || "pln",
    status: "oplacona",
    simulated: p.simulated,
    invoiceUrl: await invoiceUrl(p.invoice),
    createdAt: prev?.createdAt ?? now,
    paidAt: now,
    plan: p.plan ?? prev?.plan,
    billing: p.billing ?? prev?.billing,
    subscriptionId: p.subscriptionId,
  };
  await savePayment(payment);
  const plan: SitePlan | null =
    payment.plan && payment.billing
      ? { id: payment.plan, billing: payment.billing, subscriptionId: p.subscriptionId, subscriptionStatus: payment.billing === "abonament" ? "aktywny" : null }
      : (stored.plan ?? null);
  await saveStoredSite({ ...stored, site: { ...stored.site, status: "kupiona" }, paidAt: now, plan });
  const panel = `${siteUrl(origin, p.slug)}/panel`;
  const what = planLabel(plan);
  await sendMail(mails.paid(stored.ownerEmail, stored.site.company.name, panel, what)).catch(() => {});
  await notifyOperators(
    `${p.simulated ? "[TEST] " : ""}Płatność: ${stored.site.company.name}`,
    `Strona ${stored.site.company.name} (${p.slug}) opłacona: ${(p.amount / 100).toLocaleString("pl-PL")} ${payment.currency.toUpperCase()}.\nPakiet: ${what || "-"}\nKlient: ${payment.email}\n\nPanel: ${panel}\nPłatności: ${origin}/admin/platnosci`,
  ).catch(() => {});
  return p.slug;
}

/** "Strona z panelem, 12 × 249 zł na raty" albo pusty tekst, gdy nie wiemy, co kupiono. */
export function planLabel(plan: { id: string; billing: string } | null | undefined): string {
  const p = getPlan(plan?.id);
  if (!p || !plan || !isBilling(plan.billing)) return "";
  return `${p.name}, ${planAmount(p, plan.billing)}`;
}

const idOf = (v: string | { id?: string } | null | undefined) => (typeof v === "string" ? v : (v?.id ?? null));

export function sessionToPayment(s: StripeSession): PaidInput {
  const plan = getPlan(s.metadata?.plan)?.id ?? null;
  const billing = s.metadata?.billing;
  return {
    id: s.id,
    slug: s.metadata?.slug ?? "",
    email: s.customer_details?.email ?? s.customer_email ?? "",
    amount: s.amount_total ?? 0,
    currency: s.currency ?? "pln",
    simulated: false,
    invoice: s.invoice,
    plan,
    billing: isBilling(billing) ? billing : null,
    subscriptionId: s.mode === "subscription" ? idOf(s.subscription) : null,
  };
}

/**
 * Zakup na raty (Witek 9.12.2026): po 12 ratach płatności same się kończą. Subskrypcję w Stripe ustawiamy tak, żeby
 * wygasła po 12. racie: koniec = start + 11 miesięcy + 15 dni (przed 13. fakturą), bez proporcjonalnych dopłat.
 */
export function installmentsEnd(startSeconds: number): number {
  const d = new Date(startSeconds * 1000);
  d.setUTCMonth(d.getUTCMonth() + RATY - 1);
  return Math.floor(d.getTime() / 1000) + 15 * 86400;
}

export async function endAfterInstallments(subscriptionId: string, startSeconds = Math.floor(Date.now() / 1000)): Promise<void> {
  const b = new URLSearchParams();
  b.set("cancel_at", String(installmentsEnd(startSeconds)));
  b.set("proration_behavior", "none");
  await stripe(`/subscriptions/${subscriptionId}`, { method: "POST", body: b });
}

// ---------- Raty: kolejne raty i koniec płatności (webhook) ----------

type StripeInvoice = {
  id: string;
  billing_reason?: string | null;
  amount_paid?: number;
  currency?: string;
  customer_email?: string | null;
  hosted_invoice_url?: string | null;
  subscription?: string | { id?: string } | null;
  subscription_details?: { metadata?: Record<string, string> | null } | null;
  parent?: { subscription_details?: { subscription?: string | null; metadata?: Record<string, string> | null } | null } | null;
};

type StripeSubscription = { id: string; status?: string; metadata?: Record<string, string> | null };

/** Metadane abonamentu na fakturze: starsze wersje API mają subscription_details, nowsze parent.subscription_details. */
function invoiceMeta(inv: StripeInvoice): { meta: Record<string, string>; subscriptionId: string | null } {
  const meta = inv.parent?.subscription_details?.metadata ?? inv.subscription_details?.metadata ?? {};
  return { meta, subscriptionId: inv.parent?.subscription_details?.subscription ?? idOf(inv.subscription) };
}

/** Zapłacona faktura abonamentu. Pierwszą ratę zapisuje już sesja Checkout, tu dopisujemy kolejne miesiące. */
export async function recordInvoicePaid(inv: StripeInvoice): Promise<void> {
  if (inv.billing_reason !== "subscription_cycle") return;
  const { meta, subscriptionId } = invoiceMeta(inv);
  const stored = meta.slug ? await getStoredSite(meta.slug) : null;
  if (!stored) return;
  if ((await getPayment(inv.id))?.status === "oplacona") return;
  const now = Date.now();
  const plan = getPlan(meta.plan)?.id;
  await savePayment({
    id: inv.id,
    slug: stored.site.slug,
    email: inv.customer_email ?? stored.ownerEmail,
    amount: inv.amount_paid ?? 0,
    currency: inv.currency ?? "pln",
    status: "oplacona",
    simulated: false,
    invoiceUrl: inv.hosted_invoice_url ?? null,
    createdAt: now,
    paidAt: now,
    plan,
    billing: "abonament",
    subscriptionId,
  });
  if (stored.plan?.subscriptionStatus === "zalegly") await saveStoredSite({ ...stored, plan: { ...stored.plan, subscriptionStatus: "aktywny" } });
}

/** Nieudana rata abonamentu: oznaczamy zaległość i dajemy znać operatorom (Stripe sam ponawia próby). */
export async function recordInvoiceFailed(inv: StripeInvoice, origin: string): Promise<void> {
  const { meta } = invoiceMeta(inv);
  const stored = meta.slug ? await getStoredSite(meta.slug) : null;
  if (!stored?.plan) return;
  await saveStoredSite({ ...stored, plan: { ...stored.plan, subscriptionStatus: "zalegly" } });
  await notifyOperators(
    `Nieudana rata abonamentu: ${stored.site.company.name}`,
    `Stripe nie pobrał raty za stronę ${stored.site.company.name} (${stored.site.slug}). Stripe ponowi próbę sam.\nKlient: ${stored.ownerEmail}\n\nPłatności: ${origin}/admin/platnosci`,
  ).catch(() => {});
}

/** Raty zakończone w Stripe (po 12. racie, anulowane albo po nieudanych ratach). Strony nie wyłączamy, decyduje operator. */
export async function recordSubscriptionEnded(sub: StripeSubscription, origin: string): Promise<void> {
  const slug = sub.metadata?.slug;
  const stored = slug ? await getStoredSite(slug) : null;
  if (!stored?.plan || stored.plan.subscriptionId !== sub.id) return;
  await saveStoredSite({ ...stored, plan: { ...stored.plan, subscriptionStatus: "zakonczony" } });
  await notifyOperators(
    `Koniec rat: ${stored.site.company.name}`,
    `Płatności ratalne strony ${stored.site.company.name} (${stored.site.slug}) zakończyły się w Stripe. Po ${RATY} opłaconych ratach to normalny koniec. Jeśli rat było mniej, sprawdź zaległość w płatnościach.\nKlient: ${stored.ownerEmail}\n\nPłatności: ${origin}/admin/platnosci`,
  ).catch(() => {});
}

/** Podpis webhooka (nagłówek Stripe-Signature: t=...,v1=...): HMAC-SHA256 z "<t>.<body>", tolerancja 5 minut. */
export function verifyStripeSignature(payload: string, header: string | null, secret: string, nowSeconds = Math.floor(Date.now() / 1000), tolerance = 300): boolean {
  if (!header || !secret) return false;
  let t: number | null = null;
  const sigs: string[] = [];
  for (const part of header.split(",")) {
    const [k, v] = part.split("=", 2).map((s) => s?.trim());
    if (k === "t" && v) t = Number(v);
    if (k === "v1" && v) sigs.push(v);
  }
  if (t === null || !Number.isFinite(t) || !sigs.length || Math.abs(nowSeconds - t) > tolerance) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${payload}`).digest();
  return sigs.some((sig) => {
    if (!/^[0-9a-f]{64}$/.test(sig)) return false;
    const got = Buffer.from(sig, "hex");
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}

export type { StripeInvoice, StripeSession, StripeSubscription };

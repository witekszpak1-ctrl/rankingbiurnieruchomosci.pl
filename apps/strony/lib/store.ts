import type { SiteInventory } from "./analiza/crawl";
import type { Report } from "./analiza/types";
import { db } from "./db";
import type { Billing, PlanId } from "./landing";
import type { Tracking } from "./tracking";
import type { Site } from "./types";

/**
 * Dane serwisu: leady, zamówienia, pliki, czaty, analizy, wygenerowane strony, poczta i płatności.
 * Zapis trwały przez lib/db.ts (baza Postgres albo plik JSON), więc nic nie znika po restarcie.
 */

export type LeadStatus = "nowy" | "kontakt" | "oferta" | "wygrany" | "przegrany";

export const LEAD_STATUSES: { id: LeadStatus; label: string }[] = [
  { id: "nowy", label: "Nowy" },
  { id: "kontakt", label: "W kontakcie" },
  { id: "oferta", label: "Oferta / spotkanie" },
  { id: "wygrany", label: "Umowa" },
  { id: "przegrany", label: "Bez umowy" },
];

export type Lead = {
  id: string;
  slug: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  source: string;
  status: LeadStatus;
  note: string;
  createdAt: number;
};

export type OrderKind = "kupuje" | "pytanie" | "poprawki" | "rezygnacja";

export const ORDER_KINDS: { id: OrderKind; label: string }[] = [
  { id: "kupuje", label: "Kupuję stronę" },
  { id: "pytanie", label: "Mam pytanie" },
  { id: "poprawki", label: "Chcę poprawki" },
  { id: "rezygnacja", label: "Nie jestem zainteresowany" },
];

export type OrderMsg = {
  id: string;
  slug: string;
  kind: OrderKind;
  name: string;
  email: string;
  message: string;
  createdAt: number;
  /** Obsługa przez nas (brak pola = nowa wiadomość). */
  status?: OrderStatus;
  note?: string;
  handledAt?: number | null;
};

export type OrderStatus = "nowe" | "w-toku" | "zalatwione";
export const ORDER_STATUSES: { id: OrderStatus; label: string }[] = [
  { id: "nowe", label: "Nowe" },
  { id: "w-toku", label: "W toku" },
  { id: "zalatwione", label: "Załatwione" },
];

export type FileDoc = {
  id: string;
  slug: string;
  name: string;
  size: number;
  type: string;
  text: string | null; // null = format, którego jeszcze nie czytamy (PDF, DOCX, zdjęcia)
  createdAt: number;
};

export type ChatLog = {
  id: string;
  slug: string;
  mode: "public" | "internal";
  question: string;
  answer: string;
  ai: boolean;
  createdAt: number;
};

/** Darmowa analiza strony z landingu, a po podaniu e-maila także robienie nowej strony. */
/** Zgody z formularza pod raportem. Wiadomości e-mail są potrzebne do wysłania kodu i linku, reszta jest dobrowolna. */
export type Consents = {
  email: boolean; // wiadomości e-mail w sprawie strony
  phone: boolean; // kontakt telefoniczny konsultanta
  whatsapp: boolean; // kontakt przez WhatsApp
  portfolio: boolean; // pokazanie gotowej strony z nazwą i logo w naszych realizacjach
  at: number;
};

export type AnalysisStatus = "czeka" | "trwa" | "gotowa" | "blad";
export type GenStatus = "brak" | "czeka" | "trwa" | "gotowa" | "blad";

export type Analysis = {
  id: string;
  url: string;
  domain: string;
  branza: string;
  status: AnalysisStatus;
  step: string; // co właśnie robimy (do paska postępu)
  error: string | null;
  report: Report | null;
  /** Pełny przegląd starej strony (wszystkie podstrony, oferty, formularze, zdjęcia), robiony przy zleceniu nowej strony. */
  inventory?: SiteInventory | null;
  contact: {
    name: string;
    email: string;
    phone?: string;
    wishes: string;
    /** Zrzuty stron, które klientowi się podobają (identyfikatory rekordów "upload"), najwyżej 5. */
    shots?: string[];
    consents?: Consents;
    confirmedAt: number | null;
    /** "ranking": stronę zamówił operator z bazy firm (/admin/baza), firma o niej nie wie, więc nie wysyłamy jej maila. */
    source?: "ranking";
  } | null;
  gen: {
    status: GenStatus;
    step: string;
    error: string | null;
    slug: string | null;
    ai: boolean; // true = treść napisało AI, false = szablon (brak klucza albo błąd API)
    startedAt: number | null;
    finishedAt: number | null;
    /** Ponowne zrobienie strony: zachowujemy jej dotychczasowy adres. */
    redoSlug?: string | null;
    usage: { input: number; output: number } | null;
  };
  /** Mail do firmy z linkiem do jej nowej strony (strony z bazy firm): kto i kiedy wysłał, albo czemu nie poszedł. */
  outreach?: { sentAt: number | null; to: string; by: "auto" | "operator"; error: string | null; operator?: string | null; clicks?: import("./klik").Clicks };
  /** Pomiar Google PageSpeed naszej nowej strony (lib/nowa-szybkosc.ts), do porównania w raporcie. */
  newSpeed?: import("./nowa-szybkosc").NewSpeed;
  /** Nasz CRM: etap ustawiony ręcznie (null = liczony z danych) i notatka operatora. */
  crm?: { stage: string | null; note: string; updatedAt: number };
  createdAt: number;
  updatedAt: number;
};

/** Strona wygenerowana dla klienta (strony demo są w kodzie, lib/demo). */
export type Completeness = { checkedAt: number; ok: boolean; items: { label: string; before: number; after: number; ok: boolean; missing: string[] }[] };

export type StoredSite = {
  site: Site;
  ownerEmail: string;
  analysisId: string | null;
  source: "ai" | "szablon";
  notes: string; // uwagi generatora dla nas (czego brakowało w materiałach)
  /** Kontrola kompletności: co było na starej stronie i czy jest na nowej (oferty, formularze, zdjęcia, podstrony). */
  completeness?: Completeness | null;
  paidAt: number | null;
  createdAt: number;
  /** Kupiony pakiet i sposób płatności (po pierwszej udanej płatności). */
  plan?: SitePlan | null;
  /** Kody śledzące i weryfikacja wyszukiwarek z panelu klienta (Integracje i piksele). */
  tracking?: Tracking | null;
  /** Kiedy przenieśliśmy oferty ze starej strony do panelu (podstrony /oferty/...). Brak = jeszcze nie. */
  offersScannedAt?: number | null;
};

export type SitePlan = {
  id: PlanId;
  billing: Billing;
  subscriptionId: string | null; // abonament w Stripe (sub_...), przy płatności jednorazowej null
  subscriptionStatus: "aktywny" | "zalegly" | "zakonczony" | null;
};

export type Mail = {
  id: string;
  to: string;
  subject: string;
  text: string;
  tag: string; // kod, strona-gotowa, platnosc, nowy-lead, operator
  status: "wyslany" | "testowy" | "blad";
  error: string | null;
  createdAt: number;
};

export type PaymentStatus = "oczekuje" | "oplacona" | "anulowana";

export type Payment = {
  id: string; // sesja Stripe Checkout (cs_...), kolejna rata abonamentu (in_...) albo "test-..." w trybie testowym
  slug: string;
  email: string;
  amount: number; // grosze
  currency: string;
  status: PaymentStatus;
  simulated: boolean;
  invoiceUrl: string | null;
  createdAt: number;
  paidAt: number | null;
  plan?: PlanId;
  billing?: Billing;
  subscriptionId?: string | null;
};

const newId = () => crypto.randomUUID();

// ---------- Leady ----------

export async function addLead(data: Omit<Lead, "id" | "status" | "note" | "createdAt">): Promise<Lead> {
  const lead: Lead = { ...data, id: newId(), status: "nowy", note: "", createdAt: Date.now() };
  await db.put("lead", lead.id, lead.slug, lead, lead.createdAt);
  return lead;
}

export async function listLeads(slug: string): Promise<Lead[]> {
  return (await db.list<Lead>("lead", { slug })).map((r) => r.data);
}

export async function countLeads(opts: { slug?: string; since?: number } = {}): Promise<number> {
  return db.count("lead", opts);
}

export async function updateLead(slug: string, leadId: string, patch: { status?: LeadStatus; note?: string }): Promise<boolean> {
  const row = await db.get<Lead>("lead", leadId);
  if (!row || row.data.slug !== slug) return false;
  const lead = { ...row.data };
  if (patch.status) lead.status = patch.status;
  if (patch.note !== undefined) lead.note = patch.note;
  await db.put("lead", lead.id, slug, lead, lead.createdAt);
  return true;
}

// ---------- Zamówienia i rozmowa z nami ----------

export async function addOrder(data: Omit<OrderMsg, "id" | "createdAt">): Promise<OrderMsg> {
  const msg: OrderMsg = { ...data, id: newId(), createdAt: Date.now() };
  await db.put("order", msg.id, msg.slug, msg, msg.createdAt);
  return msg;
}

export async function listOrders(slug?: string): Promise<OrderMsg[]> {
  return (await db.list<OrderMsg>("order", slug === undefined ? {} : { slug })).map((r) => r.data);
}

export async function updateOrder(id: string, patch: { status?: OrderStatus; note?: string }): Promise<boolean> {
  const row = await db.get<OrderMsg>("order", id);
  if (!row) return false;
  const msg = { ...row.data };
  if (patch.status) {
    msg.status = patch.status;
    msg.handledAt = patch.status === "zalatwione" ? Date.now() : null;
  }
  if (patch.note !== undefined) msg.note = patch.note;
  await db.put("order", msg.id, msg.slug, msg, msg.createdAt);
  return true;
}

// ---------- Zapytania o aplikacje na zamówienie (strona /aplikacje) ----------

export type Inquiry = {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  message: string;
  createdAt: number;
  /** Obsługa przez nas, te same etapy co pytania klientów (brak pola = nowe). */
  status?: OrderStatus;
  note?: string;
  handledAt?: number | null;
};

export async function addInquiry(data: Omit<Inquiry, "id" | "createdAt">): Promise<Inquiry> {
  const q: Inquiry = { ...data, id: newId(), createdAt: Date.now() };
  await db.put("inquiry", q.id, null, q, q.createdAt);
  return q;
}

export async function listInquiries(): Promise<Inquiry[]> {
  return (await db.list<Inquiry>("inquiry")).map((r) => r.data);
}

export async function updateInquiry(id: string, patch: { status?: OrderStatus; note?: string }): Promise<boolean> {
  const row = await db.get<Inquiry>("inquiry", id);
  if (!row) return false;
  const q = { ...row.data };
  if (patch.status) {
    q.status = patch.status;
    q.handledAt = patch.status === "zalatwione" ? Date.now() : null;
  }
  if (patch.note !== undefined) q.note = patch.note;
  await db.put("inquiry", q.id, null, q, q.createdAt);
  return true;
}

// ---------- Pliki bazy wiedzy ----------

export async function addFile(data: Omit<FileDoc, "id" | "createdAt">): Promise<FileDoc> {
  const file: FileDoc = { ...data, id: newId(), createdAt: Date.now() };
  await db.put("file", file.id, file.slug, file, file.createdAt);
  return file;
}

export async function listFiles(slug: string): Promise<FileDoc[]> {
  return (await db.list<FileDoc>("file", { slug })).map((r) => r.data);
}

export async function removeFile(slug: string, fileId: string): Promise<boolean> {
  const row = await db.get<FileDoc>("file", fileId);
  if (!row || row.data.slug !== slug) return false;
  return db.remove("file", fileId);
}

// ---------- Zrzuty stron, które podobają się klientowi (z formularza pod raportem) ----------

export type Upload = { id: string; analysisId: string; name: string; type: string; size: number; data: string; createdAt: number };

export async function addUpload(data: Omit<Upload, "id" | "createdAt">): Promise<Upload> {
  const up: Upload = { ...data, id: newId(), createdAt: Date.now() };
  await db.put("upload", up.id, null, up, up.createdAt);
  return up;
}

export async function getUpload(id: string): Promise<Upload | null> {
  if (!id) return null;
  return (await db.get<Upload>("upload", id))?.data ?? null;
}

/** Zrzuty w kolejności z listy identyfikatorów; brakujące pomijamy. */
export async function getUploads(ids: string[] | undefined): Promise<Upload[]> {
  const rows = await Promise.all((ids ?? []).map(getUpload));
  return rows.filter((x): x is Upload => x !== null);
}

export async function removeUpload(id: string): Promise<boolean> {
  return db.remove("upload", id);
}

// ---------- Czat ----------

export async function addChat(data: Omit<ChatLog, "id" | "createdAt">): Promise<ChatLog> {
  const log: ChatLog = { ...data, id: newId(), createdAt: Date.now() };
  await db.put("chat", log.id, log.slug, log, log.createdAt);
  return log;
}

export async function listChats(slug: string, mode?: ChatLog["mode"]): Promise<ChatLog[]> {
  return (await db.list<ChatLog>("chat", { slug })).map((r) => r.data).filter((c) => !mode || c.mode === mode);
}

// ---------- Analizy ----------

export async function createAnalysis(data: { url: string; domain: string; branza: string }): Promise<Analysis> {
  const now = Date.now();
  const a: Analysis = {
    ...data,
    id: newId(),
    status: "czeka",
    step: "Czekamy na start",
    error: null,
    report: null,
    contact: null,
    gen: { status: "brak", step: "", error: null, slug: null, ai: false, startedAt: null, finishedAt: null, usage: null },
    createdAt: now,
    updatedAt: now,
  };
  await db.put("analysis", a.id, null, a, now);
  return a;
}

export async function getAnalysis(id: string): Promise<Analysis | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  return (await db.get<Analysis>("analysis", id))?.data ?? null;
}

export async function saveAnalysis(a: Analysis): Promise<void> {
  a.updatedAt = Date.now();
  await db.put("analysis", a.id, a.gen.slug, a, a.createdAt);
}

/** Zmiana analizy na świeżo odczytanej kopii (zadania w tle i formularze nie nadpisują sobie nawzajem pól). */
export async function patchAnalysis(id: string, fn: (a: Analysis) => void): Promise<Analysis | null> {
  const a = await getAnalysis(id);
  if (!a) return null;
  fn(a);
  await saveAnalysis(a);
  return a;
}

export async function listAnalyses(limit = 300): Promise<Analysis[]> {
  return (await db.list<Analysis>("analysis", { limit })).map((r) => r.data);
}

export async function countAnalyses(since?: number): Promise<number> {
  return db.count("analysis", since === undefined ? {} : { since });
}

// ---------- Wygenerowane strony ----------

export async function saveStoredSite(s: StoredSite): Promise<void> {
  await db.put("site", s.site.slug, s.site.slug, s, s.createdAt);
}

export async function getStoredSite(slug: string): Promise<StoredSite | null> {
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(slug)) return null;
  return (await db.get<StoredSite>("site", slug))?.data ?? null;
}

export async function listStoredSites(limit = 1000): Promise<StoredSite[]> {
  return (await db.list<StoredSite>("site", { limit })).map((r) => r.data);
}

export async function sitesOwnedBy(email: string): Promise<StoredSite[]> {
  return (await listStoredSites()).filter((s) => s.ownerEmail === email);
}

export async function countStoredSites(since?: number): Promise<number> {
  return db.count("site", since === undefined ? {} : { since });
}

// ---------- Poczta ----------

export async function addMail(m: Omit<Mail, "id" | "createdAt">): Promise<Mail> {
  const mail: Mail = { ...m, id: newId(), createdAt: Date.now() };
  await db.put("mail", mail.id, null, mail, mail.createdAt);
  return mail;
}

export async function listMails(limit = 300): Promise<Mail[]> {
  return (await db.list<Mail>("mail", { limit })).map((r) => r.data);
}

export async function getMail(id: string): Promise<Mail | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  return (await db.get<Mail>("mail", id))?.data ?? null;
}

// ---------- Płatności ----------

export async function savePayment(p: Payment): Promise<void> {
  await db.put("payment", p.id, p.slug, p, p.createdAt);
}

export async function getPayment(id: string): Promise<Payment | null> {
  return (await db.get<Payment>("payment", id))?.data ?? null;
}

export async function listPayments(slug?: string): Promise<Payment[]> {
  return (await db.list<Payment>("payment", slug === undefined ? {} : { slug })).map((r) => r.data);
}

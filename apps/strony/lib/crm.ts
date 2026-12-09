import { listAnalyses, listOrders, listPayments, listStoredSites, type Analysis, type Consents, type OrderMsg, type StoredSite } from "./store";

/**
 * Nasz CRM: każda analiza to jeden potencjalny klient. Etap liczymy z danych (czy podał e-mail, czy potwierdził kod,
 * czy strona jest gotowa, czy pisał do nas, czy zapłacił). Operator może ustawić etap ręcznie i dopisać notatkę.
 */

export type StageId = "analiza" | "kod" | "robimy" | "blad" | "gotowa" | "pytania" | "chce-kupic" | "kupil" | "rezygnacja";

/** Kolejność etapów w lejku i ich kolory (RGB do rgb(var(--tc))). */
export const STAGES: { id: StageId; label: string; hint: string; color: string }[] = [
  { id: "analiza", label: "Tylko analiza", hint: "Wpisał adres strony, nie podał e-maila", color: "100 116 139" },
  { id: "kod", label: "E-mail bez kodu", hint: "Podał e-mail, ale nie wpisał kodu", color: "245 158 11" },
  { id: "robimy", label: "Robimy stronę", hint: "Strona w kolejce albo w trakcie", color: "6 182 212" },
  { id: "blad", label: "Błąd strony", hint: "Generowanie nie wyszło, trzeba sprawdzić", color: "239 68 68" },
  { id: "gotowa", label: "Strona gotowa", hint: "Dostał link, czekamy na decyzję", color: "37 99 235" },
  { id: "pytania", label: "Ma pytania", hint: "Pytanie albo prośba o poprawki bez odpowiedzi", color: "234 88 12" },
  { id: "chce-kupic", label: "Chce kupić", hint: "Kliknął Kupuję, płatności jeszcze nie ma", color: "16 185 129" },
  { id: "kupil", label: "Kupił", hint: "Opłacona strona (jednorazowo albo na raty)", color: "5 150 105" },
  { id: "rezygnacja", label: "Rezygnacja", hint: "Nie jest zainteresowany", color: "148 163 184" },
];

export function isStage(v: string): v is StageId {
  return STAGES.some((s) => s.id === v);
}

export type Prospect = {
  id: string; // id analizy
  domain: string;
  url: string;
  createdAt: number;
  lastAt: number; // ostatnia aktywność (analiza, strona, wiadomość, płatność, notatka)
  name: string;
  email: string;
  phone: string;
  consents: Consents | null;
  wishes: string;
  slug: string | null;
  site: StoredSite | null;
  orders: OrderMsg[];
  openOrders: number;
  paid: boolean;
  auto: StageId;
  stage: StageId;
  manual: boolean;
  note: string;
};

function autoStage(a: Analysis, site: StoredSite | null, orders: OrderMsg[], paid: boolean): StageId {
  if (paid || site?.paidAt) return "kupil";
  const open = orders.filter((o) => (o.status ?? "nowe") !== "zalatwione");
  if (open.some((o) => o.kind === "kupuje")) return "chce-kupic";
  if (open.some((o) => o.kind === "pytanie" || o.kind === "poprawki")) return "pytania";
  if (orders.some((o) => o.kind === "rezygnacja")) return "rezygnacja";
  if (a.gen.status === "gotowa" || site) return "gotowa";
  if (a.gen.status === "blad") return "blad";
  if (a.gen.status === "czeka" || a.gen.status === "trwa") return "robimy";
  if (a.contact && !a.contact.confirmedAt) return "kod";
  if (a.contact?.confirmedAt) return "robimy";
  return "analiza";
}

/** Wszyscy potencjalni klienci, od ostatniej aktywności. */
export async function listProspects(): Promise<Prospect[]> {
  const [analyses, sites, orders, payments] = await Promise.all([listAnalyses(2000), listStoredSites(), listOrders(), listPayments()]);
  const siteBySlug = new Map(sites.map((s) => [s.site.slug, s]));
  const paidSlugs = new Set(payments.filter((p) => p.status === "oplacona").map((p) => p.slug));
  return analyses
    .map((a): Prospect => {
      const slug = a.gen.slug;
      const site = slug ? (siteBySlug.get(slug) ?? null) : null;
      const own = slug ? orders.filter((o) => o.slug === slug) : [];
      const paid = Boolean(slug && paidSlugs.has(slug));
      const auto = autoStage(a, site, own, paid);
      const manual = a.crm?.stage && isStage(a.crm.stage) ? a.crm.stage : null;
      const times = [a.updatedAt, site?.createdAt ?? 0, a.crm?.updatedAt ?? 0, ...own.map((o) => o.createdAt)];
      return {
        id: a.id,
        domain: a.domain,
        url: a.url,
        createdAt: a.createdAt,
        lastAt: Math.max(...times),
        name: a.contact?.name ?? "",
        email: a.contact?.email ?? "",
        phone: a.contact?.phone ?? "",
        consents: a.contact?.consents ?? null,
        wishes: a.contact?.wishes ?? "",
        slug,
        site,
        orders: own,
        openOrders: own.filter((o) => (o.status ?? "nowe") !== "zalatwione").length,
        paid,
        auto,
        stage: manual ?? auto,
        manual: Boolean(manual),
        note: a.crm?.note ?? "",
      };
    })
    .sort((x, y) => y.lastAt - x.lastAt);
}

/** Ile osób jest na każdym etapie. */
export function countByStage(list: Prospect[]): Record<StageId, number> {
  const out = Object.fromEntries(STAGES.map((s) => [s.id, 0])) as Record<StageId, number>;
  for (const p of list) out[p.stage]++;
  return out;
}

/** Numer telefonu do linku wa.me (same cyfry, polski numer bez kierunkowego dostaje 48). */
export function waNumber(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (d.length === 9) return `48${d}`;
  return d.replace(/^00/, "");
}

/** Jeden klient (karta klienta w panelu operatora). */
export async function getProspect(id: string): Promise<Prospect | null> {
  return (await listProspects()).find((p) => p.id === id) ?? null;
}

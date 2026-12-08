import { db } from "./db";
import { isSample, sampleLeads } from "./crm-przyklady";
import { listLeads, type Lead } from "./store";
import type { Site } from "./types";

/** Kontakty w panelu strony: osoby z formularzy (leady) połączone po telefonie lub e-mailu oraz kontakty dodane ręcznie. */
export type ContactKind = "kupujacy" | "sprzedajacy" | "najemca" | "wynajmujacy" | "inny";
export const CONTACT_KINDS: { id: ContactKind; label: string }[] = [
  { id: "kupujacy", label: "Kupujący" },
  { id: "sprzedajacy", label: "Sprzedający" },
  { id: "najemca", label: "Najemca" },
  { id: "wynajmujacy", label: "Wynajmujący" },
  { id: "inny", label: "Inny" },
];

export type Contact = { id: string; slug: string; name: string; phone: string; email: string; kind: ContactKind; note: string; createdAt: number };
export type ContactRow = Contact & { leads: number; lastAt: number; fromLeads: boolean; sample: boolean };

export async function addContact(data: Omit<Contact, "id" | "createdAt">): Promise<Contact> {
  const c: Contact = { ...data, id: crypto.randomUUID(), createdAt: Date.now() };
  await db.put("contact", c.id, c.slug, c, c.createdAt);
  return c;
}

export async function removeContact(slug: string, id: string): Promise<boolean> {
  const row = await db.get<Contact>("contact", id);
  if (!row || row.data.slug !== slug) return false;
  return db.remove("contact", id);
}

const keyOf = (phone: string, email: string) => phone.replace(/\D/g, "").slice(-9) || email.trim().toLowerCase();

/** Zgaduje rodzaj kontaktu z treści zgłoszenia (tylko podpowiedź do listy). */
function guessKind(msg: string): ContactKind {
  const t = msg.toLowerCase();
  if (/do wynaj[eę]cia|wynajm[eę] (moje|swoje)|szukam najemcy/.test(t)) return "wynajmujacy";
  if (/sprzeda|wycen/.test(t)) return "sprzedajacy";
  if (/wynaj|najem/.test(t)) return "najemca";
  if (/szukam|kupi|kupuj|interesuje/.test(t)) return "kupujacy";
  return "inny";
}

export async function listContacts(site: Pick<Site, "slug" | "industry">): Promise<{ rows: ContactRow[]; sample: boolean }> {
  const [manual, real] = await Promise.all([db.list<Contact>("contact", { slug: site.slug }).then((r) => r.map((x) => x.data)), listLeads(site.slug)]);
  const sample = manual.length === 0 && real.length === 0;
  const leads: Lead[] = sample ? sampleLeads(site) : real;
  const map = new Map<string, ContactRow>();
  for (const c of manual) map.set(keyOf(c.phone, c.email) || c.id, { ...c, leads: 0, lastAt: c.createdAt, fromLeads: false, sample: false });
  for (const l of [...leads].sort((a, b) => a.createdAt - b.createdAt)) {
    const k = keyOf(l.phone, l.email) || l.id;
    const was = map.get(k);
    if (was) {
      was.leads += 1;
      was.lastAt = Math.max(was.lastAt, l.createdAt);
      if (!was.email && l.email) was.email = l.email;
      if (!was.name && l.name) was.name = l.name;
    } else {
      map.set(k, { id: l.id, slug: site.slug, name: l.name, phone: l.phone, email: l.email, kind: guessKind(l.message), note: l.note, createdAt: l.createdAt, leads: 1, lastAt: l.createdAt, fromLeads: true, sample: isSample(l.id) });
    }
  }
  return { rows: [...map.values()].sort((a, b) => b.lastAt - a.lastAt), sample };
}

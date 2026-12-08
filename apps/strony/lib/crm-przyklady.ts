import type { Lead, LeadStatus } from "./store";
import type { Site } from "./types";

/**
 * Przykładowe zgłoszenia do CRM w panelu, gdy strona nie ma jeszcze żadnego prawdziwego leada (Witek 8.12: "w CRM leady daj przykładowe").
 * Nie zapisujemy ich w bazie - pokazujemy tylko na ekranie, z wyraźnym oznaczeniem. Znikają same po pierwszym prawdziwym zgłoszeniu.
 */
type Wzor = { name: string; phone: string; email: string; message: string; source: string; status: LeadStatus; note: string; h: number };

const NIERUCHOMOSCI: Wzor[] = [
  { name: "Anna Kowalczyk", phone: "+48 601 234 518", email: "anna.kowalczyk@poczta.pl", message: "Chcę sprzedać mieszkanie 3-pokojowe, 62 m², 2 piętro. Ile realnie mogę dostać i jak szybko?", source: "hero", status: "nowy", note: "", h: 2 },
  { name: "Tomasz Wieczorek", phone: "+48 512 908 331", email: "", message: "Szukam domu z ogrodem do 750 tys. zł, najlepiej z garażem.", source: "kontakt", status: "kontakt", note: "Oddzwonić w czwartek po 17", h: 26 },
  { name: "Magdalena Nowicka", phone: "+48 698 115 207", email: "m.nowicka@firma.pl", message: "Interesuje mnie lokal usługowy na wynajem w centrum, ok. 60 m², z witryną.", source: "cta", status: "oferta", note: "Oglądanie 2 lokali w sobotę 11:00", h: 50 },
  { name: "Krzysztof Zieliński", phone: "+48 503 667 940", email: "", message: "Potrzebuję wyceny działki dla banku pod kredyt.", source: "hero", status: "wygrany", note: "Umowa na wycenę podpisana", h: 96 },
  { name: "Ewa Mazur", phone: "+48 664 302 118", email: "ewa.mazur@gmail.com", message: "Czy pomożecie z kredytem hipotecznym, jeśli kupuję mieszkanie od dewelopera?", source: "artykul", status: "kontakt", note: "Umówić z doradcą kredytowym", h: 30 },
  { name: "Paweł Lewandowski", phone: "+48 728 441 093", email: "", message: "Mam do wynajęcia kawalerkę, szukam najemcy od zaraz.", source: "kontakt", status: "nowy", note: "", h: 5 },
  { name: "Joanna Dąbrowska", phone: "+48 605 873 226", email: "j.dabrowska@onet.pl", message: "Chcemy zamienić mieszkanie na większe, mamy 48 m² w bloku.", source: "hero", status: "przegrany", note: "Zrezygnowali, zostają na razie", h: 170 },
];

const OGOLNE: Wzor[] = [
  { name: "Anna Kowalczyk", phone: "+48 601 234 518", email: "anna.kowalczyk@poczta.pl", message: "Dzień dobry, proszę o wycenę i wolny termin w przyszłym tygodniu.", source: "hero", status: "nowy", note: "", h: 2 },
  { name: "Tomasz Wieczorek", phone: "+48 512 908 331", email: "", message: "Proszę o kontakt telefoniczny po 16.", source: "cta", status: "kontakt", note: "Oddzwonić w czwartek", h: 26 },
  { name: "Magdalena Nowicka", phone: "+48 698 115 207", email: "m.nowicka@firma.pl", message: "Potrzebuję oferty dla firmy, ok. 20 osób.", source: "kontakt", status: "oferta", note: "Wysłana oferta mailem", h: 50 },
  { name: "Krzysztof Zieliński", phone: "+48 503 667 940", email: "", message: "Jaki jest najbliższy wolny termin?", source: "hero", status: "wygrany", note: "Zlecenie przyjęte", h: 96 },
  { name: "Ewa Mazur", phone: "+48 664 302 118", email: "ewa.mazur@gmail.com", message: "Czy działacie także w sobotę?", source: "artykul", status: "nowy", note: "", h: 6 },
];

export function sampleLeads(site: Pick<Site, "slug" | "industry">): Lead[] {
  const wzory = /nieruch/i.test(site.industry ?? "") ? NIERUCHOMOSCI : OGOLNE;
  const now = Date.now();
  return wzory.map((w, i) => ({
    id: `przyklad-${i + 1}`,
    slug: site.slug,
    name: w.name,
    phone: w.phone,
    email: w.email,
    message: w.message,
    source: w.source,
    status: w.status,
    note: w.note,
    createdAt: now - w.h * 3600_000,
  }));
}

export const isSample = (id: string) => id.startsWith("przyklad-");

import { EMAIL_RE } from "./email";

/** Formularz kontaktowy AI Stats (/kontakt): adres, tematy i sprawdzanie pól. Zapis: app/actions.ts, tabela geo.contact_messages. */

export const CONTACT_EMAIL = "kontakt@aistats.pl";

export const CONTACT_TOPICS = {
  audyt: "Darmowy audyt i raport",
  pakiety: "Pakiety i cennik",
  partner: "Program partnerski",
  wspolpraca: "Współpraca",
  inne: "Inne",
} as const;

export type ContactTopic = keyof typeof CONTACT_TOPICS;

export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 4000;

export type ContactInput = { name: string; email: string; company: string | null; topic: ContactTopic; message: string };

export type ContactRaw = { name: string; email: string; company: string; topic: string; message: string; consent: boolean };

export function isContactTopic(v: string): v is ContactTopic {
  return Object.hasOwn(CONTACT_TOPICS, v);
}

/** Sprawdza pola formularza. Zwraca gotowe wartości albo pierwszy błąd do pokazania nad formularzem. */
export function parseContact(raw: ContactRaw): { value: ContactInput } | { error: string } {
  const name = raw.name.trim().replace(/\s+/g, " ").slice(0, 120);
  const email = raw.email.trim().slice(0, 254);
  const company = raw.company.trim().replace(/\s+/g, " ").slice(0, 200);
  const message = raw.message.replace(/\r\n/g, "\n").trim();
  if (!name) return { error: "Podaj imię albo nazwę firmy." };
  if (!EMAIL_RE.test(email)) return { error: "Podaj poprawny adres e-mail, żebyśmy mogli odpowiedzieć." };
  if (!isContactTopic(raw.topic)) return { error: "Wybierz temat wiadomości." };
  if (message.length < MESSAGE_MIN) return { error: `Wiadomość jest za krótka (minimum ${MESSAGE_MIN} znaków).` };
  if (message.length > MESSAGE_MAX) return { error: `Wiadomość jest za długa (maksimum ${MESSAGE_MAX} znaków).` };
  if (!raw.consent) return { error: "Zaznacz zgodę na użycie danych do odpowiedzi na wiadomość." };
  return { value: { name, email, company: company || null, topic: raw.topic, message } };
}

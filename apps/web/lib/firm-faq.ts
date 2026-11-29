/**
 * Pytania i odpowiedzi na profilu biura, złożone wyłącznie z danych, które mamy (bez wymyślania).
 * Pytanie bez danych do odpowiedzi pomijamy, zamiast pisać ogólniki.
 */
import { inCity } from "./cities";
import { formatPhone, formatPrice } from "./format";
import { nLatGen, offersLabel } from "./plural";
import { firmPhrase, currentPortal } from "./portal";
import { unitForms } from "./unit";
import { priceBasis } from "./prices";
import type { FaqItem } from "./city-content";

export type FirmFaqInput = {
  name: string;
  cityName: string;
  address: string | null;
  phone: string | null;
  services: string[];
  prices: { service: string; unit: "percent" | "pln" | "pln_per_month" | "other" | null; amountMin: number | null; amountMax: number | null; taxMode: "net" | "gross" | "plus_vat" | "unknown" | null }[];
  /** Pozycje i adres cennika odczytane ze strony firmy (gdy nie ma cen przy opisie). */
  priceRows?: { label: string; price: string }[];
  priceUrl?: string | null;
  registryConfirmed: boolean;
  registryYears: number | null;
  offersCount: number;
  score: number;
  position: number | null;
  cityCount: number | null;
};

export function firmFaq(f: FirmFaqInput): FaqItem[] {
  const where = inCity(f.cityName);
  const faq: FaqItem[] = [];
  if (f.services.length > 0) {
    const list = f.services.slice(0, 6).join(", ");
    faq.push({
      q: `Czym zajmuje się ${f.name}?`,
      a: `${f.name} to ${firmPhrase("one")} ${where}. Na swojej stronie wymienia m.in.: ${list}${f.services.length > 6 ? " i inne usługi" : ""}.`,
    });
  }
  faq.push({
    q: `Gdzie działa ${f.name}?`,
    a: f.address ? `${unitForms().Sg.nom} ma siedzibę pod adresem ${f.address}. W naszym katalogu jest w zestawieniu ${firmPhrase("many")} ${where}.` : `W naszym katalogu ${f.name} jest w zestawieniu ${firmPhrase("many")} ${where}. Dokładnego adresu ${unitForms().sg.nom} nie podaje na swojej stronie.`,
  });
  faq.push({
    q: `Ile wynosi ${currentPortal().terms.fee.nom} w ${f.name}?`,
    a:
      f.prices.length > 0
        ? `Według cennika na stronie ${unitForms().sg.gen}: ${f.prices
            .slice(0, 3)
            .map((p) => `${p.service}: ${formatPrice(p)}${priceBasis(p) ? ` ${priceBasis(p)}` : ""}`)
            .join("; ")}. Ostateczne wynagrodzenie określa ${currentPortal().texts.contractName}.`
        : f.priceRows && f.priceRows.length > 0
          ? `Według cennika na stronie ${unitForms().sg.gen}: ${f.priceRows
              .slice(0, 3)
              .map((r) => `${r.label}: ${r.price}`)
              .join("; ")}. Ostateczne wynagrodzenie określa ${currentPortal().texts.contractName}.`
          : f.priceUrl
            ? `${f.name} publikuje cennik na swojej stronie; odnośnik do niego jest na tym profilu.`
            : currentPortal().texts.firmNoRates(f.name),
  });
  faq.push({
    q: `Czy ${f.name} jest firmą wpisaną do rejestru?`,
    a: f.registryConfirmed
      ? `Tak. NIP ze strony ${unitForms().sg.gen} zgadza się z rejestrem publicznym (KRS lub wykaz podatników VAT)${f.registryYears ? `, a firma jest w rejestrze od ${nLatGen(f.registryYears)}` : ""}.`
      : `Nie udało się tego potwierdzić: strona ${unitForms().sg.gen} nie podaje NIP albo dane nie zgadzają się z rejestrem. Przed podpisaniem umowy poproś o NIP i sprawdź go w wykazie podatników VAT.`,
  });
  if (f.offersCount > 0 && currentPortal().features.offers) {
    faq.push({
      q: `Czy ${f.name} ma aktualne oferty?`,
      a: `Tak, przy ostatnim sprawdzeniu na stronie ${unitForms().sg.gen} było ${offersLabel(f.offersCount).replace(" na stronie", "")}. Najnowsze z nich pokazujemy na tym profilu z linkami do strony ${unitForms().sg.gen}.`,
    });
  }
  faq.push({
    q: `Jak ${f.name} wypada w rankingu?`,
    a:
      f.position && f.cityCount
        ? `W rankingu ${firmPhrase("many")} ${where} ${f.name} zajmuje ${f.position}. miejsce na ${f.cityCount} z wynikiem ${f.score}/100. Wynik liczymy według jawnej metodologii, a nie z opinii klientów.`
        : `${f.name} ma wynik ${f.score}/100 według jawnej metodologii katalogu.`,
  });
  faq.push({
    q: `Jak skontaktować się z ${f.name}?`,
    a: f.phone
      ? `Telefon ${unitForms().sg.gen}: ${formatPhone(f.phone)}. Możesz też wysłać zapytanie przez formularz na tej stronie.`
      : `Wyślij zapytanie przez formularz na tej stronie, a przekażemy je do ${unitForms().sg.gen}.`,
  });
  return faq.slice(0, 7);
}

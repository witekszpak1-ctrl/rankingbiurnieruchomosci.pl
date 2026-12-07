import type { SiteInventory } from "./analiza/crawl";
import type { Completeness } from "./store";
import type { FormBlock, GalleryBlock, OffersBlock, Site } from "./types";

/**
 * Kontrola kompletności nowej strony względem starej: czy przenieśliśmy wszystkie oferty, formularze i zdjęcia,
 * i które ważne podstrony (usługi, o nas, kontakt) miały treść. Wynik widzi operator przy kliencie, zanim wyśle stronę.
 */

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

export function checkCompleteness(inv: SiteInventory, site: Site): Completeness {
  const offersBlock = site.blocks.find((b): b is OffersBlock => b.type === "oferty");
  const gallery = site.blocks.find((b): b is GalleryBlock => b.type === "galeria");
  const forms = site.blocks.filter((b): b is FormBlock => b.type === "formularz");
  const items: Completeness["items"] = [];

  const onSite = new Set((offersBlock?.items ?? []).map((o) => o.url || norm(o.title)));
  const missingOffers = inv.offers.filter((o) => !onSite.has(o.url) && !onSite.has(norm(o.title)));
  items.push({
    label: "Oferty",
    before: inv.offers.length,
    after: offersBlock?.items.length ?? 0,
    ok: missingOffers.length === 0,
    missing: missingOffers.slice(0, 30).map((o) => `${o.title} (${o.price})`),
  });

  const withPhotos = (offersBlock?.items ?? []).filter((o) => o.photo).length;
  const offersWithPhotos = inv.offers.filter((o) => o.photos.length).length;
  items.push({ label: "Zdjęcia ofert", before: offersWithPhotos, after: withPhotos, ok: withPhotos >= Math.min(offersWithPhotos, offersBlock?.items.length ?? 0), missing: [] });

  const photos = gallery?.photos.length ?? 0;
  items.push({ label: "Zdjęcia firmy (galeria)", before: inv.photos.length, after: photos, ok: inv.photos.length < 3 || photos >= 3, missing: [] });

  // Formularz kontaktowy jest na każdej nowej stronie; liczymy formularze ze specjalnymi polami (np. wycena, zgłoszenie).
  const special = inv.forms.filter((f) => f.fields.some((x) => !STANDARD.test(x.label)));
  const formTitles = new Set(forms.map((f) => norm(f.title)));
  const missingForms = special.filter((f) => !formTitles.has(norm(f.title)));
  items.push({
    label: "Formularze (poza kontaktowym)",
    before: special.length,
    after: forms.length,
    ok: missingForms.length === 0,
    missing: missingForms.map((f) => `${f.title}: ${f.fields.map((x) => x.label).join(", ")}`),
  });

  items.push({
    label: "Przejrzane podstrony",
    before: inv.pages.length,
    after: inv.pages.length,
    ok: !inv.limitReached,
    missing: inv.limitReached ? ["Stara strona ma więcej podstron niż przejrzany limit, sprawdź ręcznie resztę ofert."] : [],
  });
  return { checkedAt: Date.now(), ok: items.every((i) => i.ok), items };
}

/** Pola, które ma każdy nasz formularz (imię, telefon, e-mail, wiadomość, zgody). */
export const STANDARD = /^(imi|nazwisk|name|telefon|tel\b|phone|komórk|e-?mail|wiadomo|treść|tresc|message|zgod|zgoda|rodo|akceptuj)/i;

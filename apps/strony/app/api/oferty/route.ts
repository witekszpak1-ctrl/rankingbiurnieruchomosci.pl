import { safeBack, sameOrigin, seeOther, withQuery } from "@/lib/http";
import {
  addPhoto,
  csvToInputs,
  DEALS,
  getListing,
  importFromUrls,
  KINDS,
  LISTING_STATUSES,
  listListings,
  MAX_LISTINGS,
  MAX_PHOTO_BYTES,
  MAX_PHOTOS,
  parseArea,
  parsePrice,
  removeListing,
  removePhoto,
  saveListing,
  type ListingDeal,
  type ListingKind,
  type ListingStatus,
} from "@/lib/oferty";
import { siteAccess } from "@/lib/panel";
import { field } from "@/lib/text";
import { imageType } from "@/lib/zrzuty";

/**
 * Oferty w panelu strony: dodanie i edycja ręczna (ze zdjęciami), zmiana statusu, usunięcie, import z linków
 * do ogłoszeń i z pliku CSV. W wersji demo nic nie zapisujemy (panel demo jest otwarty dla każdego).
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  const slug = field(form.get("slug"), 64);
  const access = await siteAccess(slug);
  if (!access) return new Response("Nie ma takiej strony", { status: 404 });
  if (!access.manage) return new Response("Brak dostępu", { status: 403 });
  const back = safeBack(form.get("back"), `/s/${slug}/panel/oferty`);
  if (access.entry.demo) return seeOther(withQuery(back, { info: "demo" }));

  const action = field(form.get("action"), 40);
  const id = field(form.get("id"), 20) || null;

  if (action === "zapisz") {
    const prev = id ? await getListing(slug, id) : null;
    if (!prev && (await listListings(slug)).length >= MAX_LISTINGS) return seeOther(withQuery(back, { info: "limit" }));
    const keep = form.getAll("photo").map((v) => field(v, 600)).filter((p) => /^https:\/\/|^\/api\/zdjecie\//.test(p));
    const added = form
      .get("photoUrls")
      ?.toString()
      .split(/\s+/)
      .filter((p) => /^https:\/\/\S+$/.test(p)) ?? [];
    const uploaded: string[] = [];
    for (const f of form.getAll("files")) {
      if (!(f instanceof File) || !f.size) continue;
      if (f.size > MAX_PHOTO_BYTES) continue;
      const bytes = new Uint8Array(await f.arrayBuffer());
      const type = imageType(bytes);
      if (type) uploaded.push(await addPhoto(type, bytes));
    }
    const photos = [...keep, ...added, ...uploaded].slice(0, MAX_PHOTOS);
    for (const p of prev?.photos ?? []) if (!photos.includes(p)) await removePhoto(p);
    const kind = field(form.get("kind"), 20) as ListingKind;
    const deal = field(form.get("deal"), 20) as ListingDeal;
    const status = field(form.get("status"), 20) as ListingStatus;
    const l = await saveListing(slug, prev?.id ?? null, {
      title: field(form.get("title"), 140),
      kind: KINDS.some((k) => k.id === kind) ? kind : "mieszkanie",
      deal: DEALS.some((d) => d.id === deal) ? deal : "sprzedaz",
      status: LISTING_STATUSES.some((s) => s.id === status) ? status : "aktywna",
      price: parsePrice(field(form.get("price"), 30)),
      area: parseArea(field(form.get("area"), 20)),
      rooms: parsePrice(field(form.get("rooms"), 5)),
      place: field(form.get("place"), 160),
      description: field(form.get("description"), 8000),
      photos,
      ...(prev ? {} : { source: "panel" as const }),
    });
    return seeOther(withQuery(`/s/${slug}/panel/oferty`, { info: prev ? "zapisano" : "dodano", edytuj: l.id }));
  }

  if (action === "usun" && id) {
    await removeListing(slug, id);
    return seeOther(withQuery(back.replace(/[?&]edytuj=[^&]*/, ""), { info: "usunieto" }));
  }

  if (action === "status" && id) {
    const status = field(form.get("status"), 20) as ListingStatus;
    if (LISTING_STATUSES.some((s) => s.id === status)) await saveListing(slug, id, { status });
    return seeOther(withQuery(back, { info: "zapisano" }));
  }

  if (action === "import-linki") {
    const urls = (form.get("links")?.toString() ?? "").match(/https?:\/\/[^\s"'<>]+/g) ?? [];
    if (!urls.length) return seeOther(withQuery(back, { info: "brak-linkow" }));
    const r = await importFromUrls(slug, urls);
    return seeOther(
      withQuery(back, {
        info: "import",
        ok: String(r.ok.length),
        bledy: String(r.failed.length),
        ...(r.failed.length ? { powod: r.failed.slice(0, 3).map((f) => `${f.url.replace(/^https?:\/\//, "").slice(0, 60)}: ${f.why}`).join(" | ") } : {}),
      }),
    );
  }

  if (action === "import-csv") {
    const f = form.get("plik");
    if (!(f instanceof File) || !f.size || f.size > 5_000_000) return seeOther(withQuery(back, { info: "zly-plik" }));
    const inputs = csvToInputs(await f.text());
    if (!inputs.length) return seeOther(withQuery(back, { info: "zly-plik" }));
    const existing = await listListings(slug);
    let n = 0;
    for (const x of inputs) {
      if (existing.length + n >= MAX_LISTINGS) break;
      const prev = x.sourceUrl ? existing.find((l) => l.sourceUrl === x.sourceUrl) : null;
      await saveListing(slug, prev?.id ?? null, x);
      n++;
    }
    return seeOther(withQuery(back, { info: "import", ok: String(n), bledy: "0" }));
  }

  return seeOther(back);
}

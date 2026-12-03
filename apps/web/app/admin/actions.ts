"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin, logout } from "@/lib/admin-auth";
import { usesVerticalCities } from "@/lib/admin-scope";
import { getFirm } from "@/lib/admin-data";
import { verticalIdSql } from "@/lib/vertical-scope";
import { writeAudit } from "@/lib/audit";
import { query, withTransaction } from "@/lib/db";
import { evaluateGate } from "@/lib/gate";
import { REQUEST_STATUSES } from "@/lib/requests";
import { slugify, uniqueSlug } from "@/lib/slug";
import { SITE_DECISIONS, SITE_STAGE_LABELS } from "@/lib/site-review";
import { getTracking, parseTrackingForm } from "@/lib/tracking";
import { BLOG_OVERRIDES_KEY, cleanOverrides } from "@/lib/blog-overrides";
import { API_USAGE_KEY } from "@/lib/api-usage";
import { getLiteScrape, keyStatus, LITESCRAPE_KEY, parseLiteScrapeForm } from "@/lib/litescrape";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function back(path: string, kind: "ok" | "error", message: string): never {
  redirect(`${path}?${kind}=${encodeURIComponent(message)}`);
}

export async function logoutAction() {
  await logout();
  redirect("/admin/login");
}

/** Publikacja, wycofanie i odrzucenie wpisu. Każda zmiana zapisuje wpis audytu w tej samej transakcji. */
export async function listingAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const action = String(formData.get("action") ?? "");
  const force = formData.get("force") === "on";
  if (!UUID_RE.test(id)) back("/admin/firms", "error", "Nieprawidłowy identyfikator wpisu.");
  const detail = await getFirm(id);
  if (!detail) back("/admin/firms", "error", "Nie znaleziono wpisu.");
  const path = `/admin/firms/${id}`;
  const { listing } = detail;

  let finalSlug = listing.slug;
  if (action === "publish") {
    if (["rejected", "removed"].includes(listing.status)) {
      back(path, "error", "Wpis odrzucony lub usunięty nie może zostać opublikowany.");
    }
    const gate = evaluateGate(detail.gate);
    if (!gate.ok && !force) back(path, "error", `Bramka publikacji: ${gate.reasons.join(" ")}`);
    await withTransaction(async (client) => {
      if (!finalSlug) {
        const taken = await client.query<{ slug: string }>(
          `select slug from listings
           where vertical_id = (select vertical_id from listings where id = $1)
             and city_id = (select city_id from listings where id = $1) and slug is not null`,
          [id],
        );
        finalSlug = uniqueSlug(slugify(detail.brandName), taken.rows.map((r) => r.slug));
      }
      await client.query(
        `update listings set status = 'published', slug = $2, noindex = false, published_at = coalesce(published_at, now())
         where id = $1`,
        [id, finalSlug],
      );
      if (detail.description && detail.description.status === "validated") {
        await client.query("update descriptions set status = 'published' where id = $1", [detail.description.id]);
      }
      await writeAudit(client, {
        actor: admin,
        action: "listing.publish",
        entityType: "listing",
        entityId: id,
        before: { status: listing.status, slug: listing.slug },
        after: { status: "published", slug: finalSlug, forced: force && !gate.ok, gate: gate.reasons },
      });
    });
  } else if (action === "unpublish" || action === "reject") {
    const next = action === "unpublish" ? "verified" : "rejected";
    await withTransaction(async (client) => {
      await client.query("update listings set status = $2, noindex = true where id = $1", [id, next]);
      await writeAudit(client, {
        actor: admin,
        action: `listing.${action}`,
        entityType: "listing",
        entityId: id,
        before: { status: listing.status },
        after: { status: next },
      });
    });
  } else {
    back(path, "error", "Nieznana akcja.");
  }

  revalidatePath("/");
  revalidatePath(`/${detail.city.slug}`);
  if (finalSlug) revalidatePath(`/${detail.city.slug}/${finalSlug}`);
  revalidatePath("/sitemap.xml");
  const done = { publish: "Wpis opublikowany.", unpublish: "Wpis wycofany z publikacji.", reject: "Wpis odrzucony." }[action];
  back(path, "ok", done ?? "Zapisano.");
}

/**
 * Przegląd strony firmy (site_reviews): decyzja właściciela, czy proponujemy nową stronę. Zmienia etap (wybrana,
 * oferta wysłana, pominięta, cofnięcie decyzji) i notatkę; wpis audytu w tej samej transakcji. Ocenę zmienia tylko
 * kolejny przegląd robota i Claude Code. Decyzja jest przypięta do przycisku (`siteReviewAction.bind(null, ...)`),
 * bo formularz z kilkoma przyciskami nie przekazuje niezawodnie, który kliknięto.
 */
export async function siteReviewAction(decision: string, formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const domainId = String(formData.get("domain") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 1000) || null;
  if (!UUID_RE.test(id) || !UUID_RE.test(domainId) || !(Object.hasOwn(SITE_DECISIONS, decision) || ["undo", "note"].includes(decision))) {
    back("/admin/firms", "error", "Nieprawidłowe dane formularza.");
  }
  const path = `/admin/firms/${id}`;
  const detail = await getFirm(id);
  if (!detail || !detail.domains.some((d) => d.id === domainId)) back("/admin/firms", "error", "Nie znaleziono firmy.");

  const changed = await withTransaction(async (client) => {
    const current = await client.query<{ stage: string; note: string | null }>(
      "select stage, note from site_reviews where domain_id = $1 for update",
      [domainId],
    );
    const before = current.rows[0];
    if (!before) return null;
    // Cofnięcie: etap wraca do tego, co ustalił robot (nie udało się otworzyć) albo ocena (oceniona / czeka na ocenę).
    const updated = await client.query<{ stage: string }>(
      `update site_reviews set
         stage = case $2::text
                   when 'undo' then case when metrics ? 'error_kind' then 'failed' when rated_at is not null then 'rated' else 'shot' end
                   when 'note' then stage
                   else $2::text end,
         note = $3::text,
         decided_at = case when $2::text = 'note' then decided_at else now() end,
         updated_at = now()
       where domain_id = $1 returning stage`,
      [domainId, decision, note],
    );
    const after = updated.rows[0];
    await writeAudit(client, {
      actor: admin,
      action: `site_review.${decision}`,
      entityType: "domain",
      entityId: domainId,
      before: { stage: before.stage, note: before.note },
      after: { stage: after.stage, note },
    });
    return after.stage;
  });
  if (!changed) back(path, "error", "Ta strona nie ma jeszcze przeglądu.");
  revalidatePath("/admin/firms");
  const done =
    decision === "note" ? "Notatka zapisana." : decision === "undo" ? "Decyzja cofnięta." : `Zapisano: ${SITE_STAGE_LABELS[changed]}.`;
  back(path, "ok", done);
}

/** Ręczna decyzja w kolejce weryfikacji: zatwierdź albo odrzuć domenę (i powiązane wpisy). */
export async function reviewAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!UUID_RE.test(id) || !["approve", "reject"].includes(decision)) {
    back("/admin/review", "error", "Nieprawidłowe dane formularza.");
  }
  const rows = await query<{ verificationStatus: string; brandId: string | null }>(
    `select verification_status as "verificationStatus", brand_id as "brandId" from domains where id = $1`,
    [id],
  );
  const domain = rows[0];
  if (!domain) back("/admin/review", "error", "Nie znaleziono domeny.");

  const approve = decision === "approve";
  await withTransaction(async (client) => {
    await client.query(
      `update domains set verification_status = $2,
         verification_reasons = verification_reasons || to_jsonb($3::text) where id = $1`,
      [id, approve ? "verified" : "rejected", `Decyzja ręczna (${approve ? "zatwierdzenie" : "odrzucenie"}): ${admin}`],
    );
    if (domain.brandId) {
      await client.query(
        `update listings set status = $2 where brand_id = $1 and status in ('needs_review', 'candidate'${approve ? "" : ", 'verified'"})`,
        [domain.brandId, approve ? "verified" : "rejected"],
      );
    }
    await writeAudit(client, {
      actor: admin,
      action: approve ? "domain.approve" : "domain.reject",
      entityType: "domain",
      entityId: id,
      before: { status: domain.verificationStatus },
      after: { status: approve ? "verified" : "rejected" },
    });
  });
  back("/admin/review", "ok", approve ? "Domena zatwierdzona." : "Domena odrzucona.");
}

/** Zmiana statusu zgłoszenia ze strony /dla-firm wraz z notatką. Zapisuje wpis audytu w tej samej transakcji. */
export async function requestAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!UUID_RE.test(id) || !(REQUEST_STATUSES as readonly string[]).includes(status)) {
    back("/admin/requests", "error", "Nieprawidłowe dane formularza.");
  }
  if (note.length > 1000) back("/admin/requests", "error", "Notatka może mieć najwyżej 1000 znaków.");

  const found = await withTransaction(async (client) => {
    const rows = await client.query<{ status: string; adminNote: string | null }>(
      `select status, admin_note as "adminNote" from requests where id = $1 for update`,
      [id],
    );
    const before = rows.rows[0];
    if (!before) return false;
    await client.query(
      `update requests set status = $2, admin_note = $3, handled_by = $4,
              handled_at = case when $2 = 'new' then null else now() end where id = $1`,
      [id, status, note || null, admin],
    );
    await writeAudit(client, {
      actor: admin,
      action: "request.update",
      entityType: "request",
      entityId: id,
      before: { status: before.status },
      after: { status },
    });
    return true;
  });
  if (!found) back("/admin/requests", "error", "Nie znaleziono zgłoszenia.");
  revalidatePath("/admin");
  back("/admin/requests", "ok", "Zgłoszenie zaktualizowane.");
}

/** Miasta: włączenie lub wyłączenie szukania, przesunięcie na początek kolejki, dodanie nowego miasta. */
export async function cityAction(formData: FormData) {
  const admin = await requireAdmin();
  const action = String(formData.get("action") ?? "");
  const id = String(formData.get("id") ?? "");
  const path = "/admin/cities";
  if (action === "add") {
    const name = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ");
    if (name.length < 2 || name.length > 60) back(path, "error", "Podaj nazwę miasta.");
    const slug = slugify(name);
    const inserted = await withTransaction(async (client) => {
      // Miasta są wspólne dla branż; kolejka (włączenie, priorytet) jest per branża: nieruchomości w cities.*, reszta w vertical_cities.
      const own = usesVerticalCities();
      const res = await client.query<{ id: string; inserted: boolean }>(
        own
          ? `insert into cities (name, slug) values ($1, $2) on conflict (slug) do update set name = cities.name returning id, (xmax = 0) as inserted`
          : `insert into cities (name, slug, search_enabled, search_priority)
             values ($1, $2, true, (select coalesce(max(search_priority), 0) + 1 from cities))
             on conflict (slug) do update set search_enabled = true returning id, (xmax = 0) as inserted`,
        [name, slug],
      );
      const row = res.rows[0];
      let added = row.inserted;
      if (own) {
        const vc = await client.query<{ inserted: boolean }>(
          `insert into vertical_cities (vertical_id, city_id, search_enabled, search_priority)
           values (${verticalIdSql()}, $1, true,
                   (select coalesce(max(search_priority), 0) + 1 from vertical_cities where vertical_id = ${verticalIdSql()}))
           on conflict (vertical_id, city_id) do update set search_enabled = true returning (xmax = 0) as inserted`,
          [row.id],
        );
        added = vc.rows[0]?.inserted ?? false;
      }
      await writeAudit(client, { actor: admin, action: "city.add", entityType: "city", entityId: row.id, after: { name } });
      return added;
    });
    revalidatePath(path);
    back(path, "ok", inserted ? `Dodano miasto ${name}.` : `Miasto ${name} już było na liście, szukanie włączone.`);
  }
  if (!UUID_RE.test(id)) back(path, "error", "Nieprawidłowe miasto.");
  if (action === "editorial") {
    const text = String(formData.get("editorial") ?? "").replace(/\r\n/g, "\n").replace(/[\u2013\u2014]/g, "-").trim();
    const editPath = `/admin/cities/${id}`;
    if (text.length > 4000) back(editPath, "error", "Tekst może mieć najwyżej 4000 znaków.");
    await withTransaction(async (client) => {
      await client.query("update cities set editorial = $2 where id = $1", [id, text || null]);
      await writeAudit(client, { actor: admin, action: "city.editorial", entityType: "city", entityId: id, after: { length: text.length } });
    });
    revalidatePath(editPath);
    back(editPath, "ok", text ? "Zapisano treść. Pojawi się na stronie miasta w ciągu kilku minut." : "Usunięto treść redakcyjną.");
  }
  if (!["enable", "disable", "next", "deep"].includes(action)) back(path, "error", "Nieznana akcja.");
  await withTransaction(async (client) => {
    if (usesVerticalCities()) {
      const v = verticalIdSql();
      const base = `insert into vertical_cities (vertical_id, city_id) values (${v}, $1) on conflict (vertical_id, city_id) do update set`;
      if (action === "deep") {
        await client.query(`${base} search_enabled = true, deep_search = true, deep_requested_at = now()`, [id]);
      } else if (action === "next") {
        await client.query(
          `${base} search_enabled = true, search_priority = (select coalesce(min(search_priority), 1) - 1 from vertical_cities where vertical_id = ${v})`,
          [id],
        );
      } else {
        await client.query(`${base} search_enabled = ${action === "enable" ? "true" : "false"}`, [id]);
      }
    } else if (action === "deep") {
      await client.query(
        "update cities set search_enabled = true, deep_search = true, deep_requested_at = now() where id = $1",
        [id],
      );
    } else if (action === "next") {
      await client.query(
        `update cities set search_enabled = true,
           search_priority = (select coalesce(min(search_priority), 1) - 1 from cities) where id = $1`,
        [id],
      );
    } else {
      await client.query("update cities set search_enabled = $2 where id = $1", [id, action === "enable"]);
    }
    await writeAudit(client, { actor: admin, action: `city.${action}`, entityType: "city", entityId: id });
  });
  revalidatePath(path);
  back(
    path,
    "ok",
    action === "deep"
      ? "Miasto zostanie przeszukane dokładnie (po dzielnicach) w najbliższej sesji."
      : action === "next"
        ? "Miasto będzie szukane jako następne."
        : "Zapisano.",
  );
}

/** Zapytanie klienta: oznaczenie jako załatwione albo przywrócenie do nowych. */
export async function leadAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const action = String(formData.get("action") ?? "");
  const path = "/admin/leads";
  if (!UUID_RE.test(id) || !["done", "new"].includes(action)) back(path, "error", "Nieprawidłowe zapytanie.");
  await withTransaction(async (client) => {
    await client.query(
      `update leads set status = $2, handled_by = case when $2 = 'done' then $3 else null end,
         handled_at = case when $2 = 'done' then now() else null end where id = $1`,
      [id, action, admin],
    );
    await writeAudit(client, { actor: admin, action: `lead.${action}`, entityType: "lead", entityId: id });
  });
  revalidatePath(path);
  back(path, "ok", action === "done" ? "Oznaczono jako załatwione." : "Przywrócono do nowych.");
}

/** Zgłoszenie właściciela: załatwione, odrzucone albo z powrotem nowe. */
export async function claimAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const action = String(formData.get("action") ?? "");
  const path = "/admin/claims";
  if (!UUID_RE.test(id) || !["done", "rejected", "new"].includes(action)) back(path, "error", "Nieprawidłowe zgłoszenie.");
  await withTransaction(async (client) => {
    await client.query(
      `update owner_claims set status = $2, handled_by = case when $2 = 'new' then null else $3 end,
         handled_at = case when $2 = 'new' then null else now() end where id = $1`,
      [id, action, admin],
    );
    await writeAudit(client, { actor: admin, action: `claim.${action}`, entityType: "owner_claim", entityId: id });
  });
  revalidatePath(path);
  back(path, "ok", "Zapisano.");
}


/** Zapis prompta opisów (settings.describe_prompt). Automat GitHub przekazuje go sesjom Claude przez gałąź queue-data. */
export async function promptAction(formData: FormData) {
  const admin = await requireAdmin();
  const action = String(formData.get("action") ?? "save");
  const path = "/admin/prompt";
  let text = String(formData.get("text") ?? "").replace(/\r\n/g, "\n");
  if (action === "reset") {
    const rows = await query<{ value: { text?: string } }>("select value from settings where key = 'describe_prompt_default'");
    text = rows[0]?.value?.text ?? "";
    if (!text) back(path, "error", "Brak wersji domyślnej.");
  }
  text = text.replace(/[\u2013\u2014]/g, "-").trim();
  if (text.length < 200) back(path, "error", "Prompt jest za krótki (najmniej 200 znaków).");
  if (text.length > 20000) back(path, "error", "Prompt jest za długi (najwięcej 20000 znaków).");
  await withTransaction(async (client) => {
    await client.query(
      `insert into settings (key, value, updated_at) values ('describe_prompt', $1, now())
       on conflict (key) do update set value = excluded.value, updated_at = now()`,
      [JSON.stringify({ text, updated_by: admin })],
    );
    await writeAudit(client, {
      actor: admin,
      action: action === "reset" ? "prompt.reset" : "prompt.update",
      entityType: "settings",
      entityId: "describe_prompt",
      after: { length: text.length },
    });
  });
  revalidatePath(path);
  back(path, "ok", action === "reset" ? "Przywrócono wersję domyślną." : "Zapisano. Claude użyje nowego prompta od najbliższej sesji po przebiegu automatu.");
}

/** Zapis narzędzi analitycznych i reklamowych (settings.tracking). Wczytują się na stronie dopiero po zgodzie w banerze. */
export async function trackingAction(formData: FormData) {
  const admin = await requireAdmin();
  const path = "/admin/analityka";
  const parsed = parseTrackingForm(formData, await getTracking());
  if (!parsed.ok) back(path, "error", parsed.message);
  const value = parsed.value;
  await withTransaction(async (client) => {
    const before = await client.query<{ value: unknown }>("select value from settings where key = 'tracking'");
    await client.query(
      `insert into settings (key, value, updated_at) values ('tracking', $1, now())
       on conflict (key) do update set value = excluded.value, updated_at = now()`,
      [JSON.stringify({ ...value, updated_by: admin })],
    );
    await writeAudit(client, {
      actor: admin,
      action: "tracking.update",
      entityType: "settings",
      entityId: "tracking",
      before: redactToken(before.rows[0]?.value),
      after: {
        ids: value.ids,
        customStatistics: Boolean(value.customStatistics),
        customMarketing: Boolean(value.customMarketing),
        metaCapi: Boolean(value.metaCapiToken),
        metaTestCode: value.metaTestCode,
      },
    });
  });
  revalidatePath(path);
  revalidatePath("/polityka-prywatnosci");
  back(path, "ok", "Zapisano. Narzędzia wczytają się u osób, które wyrażą zgodę w banerze (baner zapyta wszystkich ponownie, jeśli lista narzędzi się zmieniła).");
}

function redactToken(value: unknown): unknown {
  if (!value || typeof value !== "object") return value ?? null;
  const copy = { ...(value as Record<string, unknown>) };
  if (copy.metaCapiToken) copy.metaCapiToken = "(ukryty)";
  return copy;
}

/** Blog w panelu: data wpisu i ukrycie wpisu (settings.blog_overrides). Treść wpisów jest w kodzie. */
export async function blogAction(formData: FormData) {
  const admin = await requireAdmin();
  const path = "/admin/blog";
  const key = String(formData.get("key") ?? "");
  const action = String(formData.get("action") ?? "");
  if (!/^[a-z0-9-]+$/.test(key)) back(path, "error", "Nieprawidłowy wpis.");
  const published = String(formData.get("published") ?? "").trim();
  if (action === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(published)) back(path, "error", "Podaj datę w formacie RRRR-MM-DD.");
  let message = "Zapisano.";
  await withTransaction(async (client) => {
    const before = await client.query<{ value: unknown }>("select value from settings where key = $1 for update", [BLOG_OVERRIDES_KEY]);
    const overrides = cleanOverrides(before.rows[0]?.value);
    const current = { ...(overrides[key] ?? {}) };
    if (action === "date") {
      current.published = published;
      message = `Ustawiono datę wpisu ${published}.`;
    } else if (action === "date-reset") {
      delete current.published;
      message = "Przywrócono datę z kodu.";
    } else if (action === "hide") {
      current.hidden = true;
      message = "Wpis ukryty: strona zwraca 404 i zniknął z listy, mapy strony i linków.";
    } else if (action === "show") {
      delete current.hidden;
      message = "Wpis znów jest widoczny.";
    } else {
      back(path, "error", "Nieznana akcja.");
    }
    if (current.published || current.hidden) overrides[key] = current;
    else delete overrides[key];
    await client.query(
      `insert into settings (key, value, updated_at) values ($1, $2, now())
       on conflict (key) do update set value = excluded.value, updated_at = now()`,
      [BLOG_OVERRIDES_KEY, JSON.stringify(overrides)],
    );
    await writeAudit(client, {
      actor: admin,
      action: `blog.${action}`,
      entityType: "settings",
      entityId: `${BLOG_OVERRIDES_KEY}:${key}`,
      before: before.rows[0]?.value ?? null,
      after: overrides[key] ?? null,
    });
  });
  const postPath = key.startsWith("porownanie-") ? `/blog/porownanie/${key.slice("porownanie-".length)}` : `/blog/${key}`;
  for (const p of [path, "/blog", postPath, "/", "/sitemap.xml"]) revalidatePath(p);
  revalidatePath("/[city]", "page");
  revalidatePath("/[city]/[firm]", "page");
  back(path, "ok", message);
}

/** Miesięczny limit płatnego API (settings.api_usage.limits), po którym automat przestaje wysyłać zapytania. */
export async function apiLimitAction(formData: FormData) {
  const admin = await requireAdmin();
  const path = "/admin/koszty";
  const service = String(formData.get("service") ?? "");
  if (!["litescrape", "serper", "brave"].includes(service)) back(path, "error", "Nieznana usługa.");
  const clear = formData.get("clear") === "1";
  const raw = String(formData.get("limit") ?? "").trim();
  const limit = Number(raw);
  if (!clear && (raw === "" || !Number.isInteger(limit) || limit < 0 || limit > 1_000_000)) {
    back(path, "error", "Podaj limit jako liczbę całkowitą od 0 do 1 000 000.");
  }
  await withTransaction(async (client) => {
    await client.query(`insert into settings (key, value) values ($1, '{}'::jsonb) on conflict (key) do nothing`, [API_USAGE_KEY]);
    const before = await client.query<{ value: { limits?: Record<string, number> } }>(
      "select value from settings where key = $1 for update",
      [API_USAGE_KEY],
    );
    const value = before.rows[0]?.value ?? {};
    const limits = { ...(value.limits ?? {}) };
    if (clear) delete limits[service];
    else limits[service] = limit;
    await client.query("update settings set value = $2, updated_at = now() where key = $1", [API_USAGE_KEY, JSON.stringify({ ...value, limits })]);
    await writeAudit(client, {
      actor: admin,
      action: "api_limit.update",
      entityType: "settings",
      entityId: `${API_USAGE_KEY}:${service}`,
      before: { limit: value.limits?.[service] ?? null },
      after: { limit: clear ? null : limit },
    });
  });
  revalidatePath(path);
  back(path, "ok", clear ? "Usunięto limit." : `Zapisano limit ${limit} zapytań miesięcznie. Automat użyje go przy najbliższym przebiegu.`);
}

/** Klucz LiteScrape i zakres jego użycia przez automat (settings.litescrape). Klucz nie trafia do dziennika zmian. */
export async function liteScrapeAction(formData: FormData) {
  const admin = await requireAdmin();
  const path = "/admin/koszty";
  const current = await getLiteScrape();
  const parsed = parseLiteScrapeForm(formData, current);
  if (!parsed.ok) back(path, "error", parsed.message);
  const value = (parsed as { ok: true; value: Awaited<ReturnType<typeof getLiteScrape>> }).value;
  const keyChanged = value.apiKey !== current.apiKey;
  // Nowy klucz sprawdzamy od razu (zapytanie o saldo jest bezpłatne), żeby literówka nie zatrzymała automatu.
  const check = keyChanged && value.apiKey ? await keyStatus(value.apiKey) : null;
  if (check && !check.ok) back(path, "error", `Nie zapisano klucza: ${check.message}`);
  await withTransaction(async (client) => {
    await client.query(
      `insert into settings (key, value, updated_at) values ($1, $2, now())
       on conflict (key) do update set value = excluded.value, updated_at = now()`,
      [LITESCRAPE_KEY, JSON.stringify({ ...value, updated_by: admin })],
    );
    const safe = (v: typeof value) => ({ ...v, apiKey: v.apiKey ? `(ukryty, ...${v.apiKey.slice(-4)})` : null });
    await writeAudit(client, {
      actor: admin,
      action: "litescrape.update",
      entityType: "settings",
      entityId: LITESCRAPE_KEY,
      before: safe(current),
      after: safe(value),
    });
  });
  revalidatePath(path);
  const balance = check && check.ok && check.remainingCalls != null ? ` Saldo: ${check.remainingCalls.toLocaleString("pl-PL")} zapytań.` : "";
  back(
    path,
    "ok",
    keyChanged && value.apiKey
      ? `Zapisano i sprawdzono klucz LiteScrape.${balance} Automat użyje go przy najbliższym przebiegu.`
      : keyChanged
        ? "Usunięto klucz LiteScrape. Automat wraca do Serpera i własnego crawlera, oceny z Map Google się zatrzymają."
        : "Zapisano ustawienia LiteScrape.",
  );
}

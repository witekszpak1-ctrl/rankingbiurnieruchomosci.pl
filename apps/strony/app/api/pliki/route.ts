import { safeBack, sameOrigin, seeOther, withQuery } from "@/lib/http";
import { clientIp, hit } from "@/lib/ratelimit";
import { siteAccess } from "@/lib/panel";
import { addFile, listFiles, removeFile } from "@/lib/store";
import { field } from "@/lib/text";

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_FILES = 30;
const TEXT_EXT = new Set(["txt", "md", "csv", "json", "html", "htm"]);

function htmlToText(html: string): string {
  return html
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Pliki do bazy wiedzy: tekstowe czytamy od razu, PDF i DOCX tylko zapisujemy (odczyt w kolejnym etapie). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });

  const slug = field(form.get("slug"), 64);
  const access = await siteAccess(slug);
  if (!access) return new Response("Nie ma takiej strony", { status: 404 });
  if (!access.manage) return new Response("Brak dostępu", { status: 403 });
  const back = safeBack(form.get("back"), `/s/${slug}/panel/wiedza`);
  if (!hit(`pliki:${clientIp(req)}`, 20, 10 * 60_000)) return seeOther(withQuery(back, { plik: "limit" }));

  if (field(form.get("action"), 10) === "usun") {
    await removeFile(slug, field(form.get("id"), 64));
    return seeOther(withQuery(back, { plik: "usuniety" }));
  }

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return seeOther(withQuery(back, { plik: "brak" }));
  if (file.size > MAX_BYTES) return seeOther(withQuery(back, { plik: "rozmiar" }));
  if ((await listFiles(slug)).length >= MAX_FILES) return seeOther(withQuery(back, { plik: "za_duzo" }));

  const name = field(file.name, 120) || "plik";
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  let text: string | null = null;
  if (TEXT_EXT.has(ext)) {
    const raw = (await file.text()).slice(0, 300_000);
    text = ext === "html" || ext === "htm" ? htmlToText(raw) : raw;
  }
  await addFile({ slug, name, size: file.size, type: file.type || ext, text });
  return seeOther(withQuery(back, { plik: "dodany" }));
}

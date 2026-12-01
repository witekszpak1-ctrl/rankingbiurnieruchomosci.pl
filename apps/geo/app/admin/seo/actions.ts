"use server";

import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth";
import { insertPhrase } from "@/lib/ranking-repo";
import { RANKING_PORTALS } from "@/lib/ranking-view";
import { isResearched } from "@/lib/seo-repo";
import { keywordsHref, parseKeywordFilters } from "@/lib/seo-view";

function field(form: FormData, name: string): string {
  const v = form.get(name);
  return typeof v === "string" ? v.slice(0, 200) : "";
}

/** Dodaje frazę z badania do pomiaru AI jako frazę ogólną raz w tygodniu. Nic płatnego nie wysyła od razu. */
export async function measureKeywordAction(form: FormData): Promise<void> {
  await requireAdmin("/admin/seo");
  const f = parseKeywordFilters({ portal: field(form, "portal"), strona_nasza: field(form, "strona_nasza"), szukaj: field(form, "szukaj"), strona: field(form, "strona") });
  const keyword = field(form, "keyword");
  const back = (kind: "ok" | "error", message: string): never => {
    const href = keywordsHref(f);
    redirect(`${href}${href.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(message)}`);
  };
  if (!Object.hasOwn(RANKING_PORTALS, f.portal)) back("error", "Pomiar AI jest tylko dla portali rankingowych.");
  if (!(await isResearched(f.portal, keyword))) back("error", "Nie znam takiej frazy w tym portalu.");
  const added = await insertPhrase({ industry: f.portal, kind: "ogolna", template: keyword, everyDays: 7 });
  back(added ? "ok" : "error", added ? `"${keyword}" dodana do pomiaru AI, co tydzień. Zmienisz to w Widoczności w AI, zakładka Frazy.` : "Ta fraza jest już w pomiarze.");
}

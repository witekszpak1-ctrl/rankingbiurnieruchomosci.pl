import type { FormState } from "@/components/site/LeadForm";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function one(v: string | string[] | undefined): string | null {
  return typeof v === "string" ? v : null;
}

/** Stan formularzy po przekierowaniu: ?ok=<źródło> albo ?blad=<kod>&f=<źródło>. */
export function formState(sp: Record<string, string | string[] | undefined>): FormState {
  return { ok: one(sp.ok), error: one(sp.blad), errorFor: one(sp.f) };
}

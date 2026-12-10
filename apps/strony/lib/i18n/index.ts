import type { Lang } from "../trasy";
import { pl } from "./pl";

/**
 * Słowniki stron sprzedażowych: jeden zestaw plików na język (lib/i18n/<język>/), te same klucze. Polski jest wzorcem.
 * Typ Dict wynika z polskiego słownika, więc brak klucza w angielskim albo niemieckim przerywa budowanie.
 * Nowy język: dodaj lib/i18n/<język>/index.ts, wpisz go niżej i dopisz do READY_LANGS w lib/trasy.ts.
 */
export type Dict = typeof pl;

const DICTS: Partial<Record<Lang, Dict>> = { pl };

export function dict(lang: Lang): Dict {
  return DICTS[lang] ?? pl;
}

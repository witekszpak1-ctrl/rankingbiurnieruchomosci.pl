import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { addCardMentions, COMMON_SEED, extractMentions, fold, lowercaseWords, parseAiMode, parseAiOverview, parseChatgpt, parseGemini, type Citation, type KnownBrand, type Mention } from "@/lib/live/text";

/**
 * Zgodność z robotem: fixtures/live-parity.json to wynik apps/worker/katalog_worker/geo_measure.py dla tych samych
 * danych (skrypt fixtures/live-parity.py). Gdy zmieni się logika robota, trzeba odtworzyć plik
 * i dopasować lib/live/text.ts.
 */
type PyMention = { position: number; name: string; brand_id: string | null; match_method: string | null; recommended: boolean; domain: string | null; snippet: string | null; card_position: number | null };
type Fixture = {
  known: KnownBrand[];
  cases: { input: { text: string; hl: string[]; cit: [string, string, string | null][] }; mentions: PyMention[] }[];
  cards_in: { name: string; domain: string | null; url: string | null }[];
  cards: PyMention[];
  parsers: Record<string, { answer_text: string; citations: [string, string, string | null][]; highlighted: string[]; model: string | null; cost_usd: number | null; task_id: string | null; cards: { name: string; domain: string | null; url: string | null }[] }>;
  lowercase: string[];
  fold: string;
};

const fx = JSON.parse(readFileSync(path.join(__dirname, "fixtures/live-parity.json"), "utf8")) as Fixture;

const toPy = (m: Mention): PyMention => ({ position: m.position, name: m.name, brand_id: m.brandId, match_method: m.matchMethod, recommended: m.recommended, domain: m.domain, snippet: m.snippet, card_position: m.cardPosition });
const cits = (list: [string, string, string | null][]): Citation[] => list.map(([url, domain, title]) => ({ url, domain, title }));

describe("wzmianki jak w robocie", () => {
  fx.cases.forEach((c, i) => {
    it(`przypadek ${i + 1}`, () => {
      const got = extractMentions(c.input.text, c.input.hl, fx.known, cits(c.input.cit), ["Kraków"], new Set(COMMON_SEED));
      expect(got.map(toPy)).toEqual(c.mentions);
    });
  });

  it("wizytówki ChatGPT", () => {
    const base = extractMentions(fx.cases[0].input.text, [], fx.known, [], ["Kraków"], new Set(COMMON_SEED));
    expect(addCardMentions(base, fx.cards_in, fx.known, ["Kraków"], new Set(COMMON_SEED)).map(toPy)).toEqual(fx.cards);
  });
});

describe("parsery jak w robocie", () => {
  const pick = (p: ReturnType<typeof parseAiMode>) => ({
    answer_text: p.answerText,
    citations: p.citations.map((c) => [c.url, c.domain, c.title]),
    highlighted: p.highlighted,
    model: p.model,
    cost_usd: p.costUsd,
    task_id: p.taskId,
    cards: p.cards,
  });
  it("Google AI Mode", () => {
    expect(pick(parseAiMode({ text_blocks: [{ type: "paragraph", snippet: "Najlepsze: [Początek wyróżnienia]Metrohouse[Koniec wyróżnienia] i inne." }, { type: "list", list: [{ snippet: "A", link: "https://a.pl/x" }, "B"] }], references: [{ title: "Źródło", link: "https://www.src.pl/a" }, { link: "https://maps.google.com/x" }] }))).toEqual(fx.parsers.ai_mode);
  });
  it("Google AI Overview", () => {
    expect(pick(parseAiOverview({ ai_overview: { text_blocks: [{ snippet: "Tekst [Początek wyróżnienia]Domy Wawel[Koniec wyróżnienia]" }, { table: [["Firma", "Ocena"], ["X", "5"]] }], references: [{ link: "https://b.pl", source: "B" }] } }))).toEqual(fx.parsers.ai_overview);
  });
  it("Gemini", () => {
    expect(pick(parseGemini({ text: " **A** i B " }))).toEqual(fx.parsers.gemini);
  });
  it("ChatGPT", () => {
    const data = { id: "t1", cost: 0.004, result: [{ markdown: "Odp **X**", model: "gpt-5", sources: [{ url: "https://s.pl/1", title: "S" }], brand_entities: [{ title: "Brand1" }], items: [{ type: "chat_gpt_local_businesses", rank_absolute: 2, items: [{ title: "Firma A", url: "https://www.firma-a.pl/" }] }, { type: "chat_gpt_text", sources: [{ url: "https://s.pl/2" }] }] }] };
    expect(pick(parseChatgpt(data))).toEqual(fx.parsers.chatgpt);
  });
  it("słowa małą literą i składanie znaków", () => {
    expect([...lowercaseWords(["ala ma kota", "Ala ma kota i psa", "kota ma ala", "x kota ala", "ma kota"], 3)].sort()).toEqual(fx.lowercase);
    expect(fold("Żółć Łódź ĘŚ İ ß")).toBe(fx.fold);
  });
});

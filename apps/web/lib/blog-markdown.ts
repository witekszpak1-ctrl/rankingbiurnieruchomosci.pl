/**
 * Czytnik treści wpisów z content/blog (mały podzbiór Markdowna, bez HTML). Bloki:
 *   ## nagłówek, ### podnagłówek, akapit, lista "- " albo "1. ", tabela "| a | b |", cytat "> " (ramka z przykładem),
 *   [[ranking <miasto-slug|polska> <liczba>]]  - żywa tabela z naszego rankingu,
 *   [[wykres Tytuł | jednostka]] ... [[/wykres]] - słupki, wiersze "Etykieta | 12,5".
 *   ![opis](https://adres "podpis") - zdjęcie (tylko wpisy z Content Studio).
 * W tekście: **pogrubienie**, *kursywa*, [tekst](adres).
 * Pierwszy akapit pod pierwszym ## to krótka odpowiedź (ramka), a "## Najczęstsze pytania" z pytaniami ### trafia do FAQPage.
 */
export type Block =
  | { type: "h2" | "h3" | "p" | "quote" | "answer"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "ranking"; place: string; limit: number }
  | { type: "chart"; title: string; unit: string; rows: { label: string; value: number }[] }
  | { type: "image"; url: string; alt: string; caption: string }
  | { type: "faq"; items: { q: string; a: string }[] };

export const FAQ_HEADING = "Najczęstsze pytania";

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||(?<!\\)\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, "|"));

/**
 * `lenient` jest dla wpisów z panelu: pisze je człowiek w edytorze, więc pomyłka we wstawce nie może wywrócić strony (zostaje zwykły tekst).
 * Wpisy z plików czytamy ściśle, błąd zatrzymuje testy i budowanie.
 */
export function parseMarkdown(md: string, { lenient = false }: { lenient?: boolean } = {}): Block[] {
  const lines = md.split("\n");
  const out: Block[] = [];
  let i = 0;
  let answered = false;
  const special = (l: string) => /^(#{2,3} |- |\d+\. |\||> |\[\[)/.test(l);
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }
    const heading = line.match(/^(#{2,3}) (.+)$/);
    if (heading) {
      out.push({ type: heading[1].length === 2 ? "h2" : "h3", text: heading[2].trim() });
      i++;
      continue;
    }
    const ranking = line.match(/^\[\[ranking ([a-z0-9-]+) (\d+)\]\]$/);
    if (ranking) {
      out.push({ type: "ranking", place: ranking[1], limit: Number(ranking[2]) });
      i++;
      continue;
    }
    const chart = line.match(/^\[\[wykres ([^|\]]+)(?:\|([^\]]*))?\]\]$/);
    if (chart && (!lenient || lines.slice(i + 1).find((l) => l.trim().startsWith("[["))?.trim() === "[[/wykres]]")) {
      const rows: { label: string; value: number }[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== "[[/wykres]]") {
        const [label, value] = lines[i].split("|").map((x) => x.trim());
        if (label && value) rows.push({ label, value: Number(value.replace(/\s/g, "").replace(",", ".")) });
        i++;
      }
      i++;
      if (lenient) {
        const good = rows.filter((r) => Number.isFinite(r.value));
        if (good.length) out.push({ type: "chart", title: chart[1].trim(), unit: (chart[2] ?? "").trim(), rows: good });
        continue;
      }
      if (rows.some((r) => !Number.isFinite(r.value))) throw new Error(`Wykres „${chart[1].trim()}”: wartość nie jest liczbą`);
      out.push({ type: "chart", title: chart[1].trim(), unit: (chart[2] ?? "").trim(), rows });
      continue;
    }
    if (line.startsWith("[[") && !lenient) throw new Error(`Nieznana wstawka: ${line}`);
    const image = line.match(/^!\[([^\]]*)\]\((https:\/\/[^\s)"]+)(?: "([^"]*)")?\)$/);
    if (image) {
      out.push({ type: "image", alt: image[1].trim(), url: image[2], caption: (image[3] ?? "").trim() });
      i++;
      continue;
    }
    if (line.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) rows.push(cells(lines[i++]));
      const [head, sep, ...body] = rows;
      if (!sep && lenient) {
        out.push({ type: "p", text: head.join(" | ") });
        continue;
      }
      if (!sep?.every((c) => /^:?-+:?$/.test(c))) throw new Error(`Tabela bez linii pod nagłówkiem: ${head.join(" | ")}`);
      out.push({ type: "table", head, rows: body });
      continue;
    }
    const item = /^(?:- |\d+\. )/;
    if (item.test(line)) {
      let ordered = /^\d/.test(line);
      let items: string[] = [];
      while (i < lines.length && item.test(lines[i].trim())) items.push(lines[i++].trim().replace(item, ""));
      // Edytor panelu ma jeden rodzaj listy: numerowana ma numery wpisane w punktach.
      if (!ordered && items.every((x, n) => x.startsWith(`${n + 1}. `))) {
        ordered = true;
        items = items.map((x) => x.replace(/^\d+\. /, ""));
      }
      out.push({ type: "list", ordered, items });
      continue;
    }
    if (line.startsWith("> ")) {
      const parts: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) parts.push(lines[i++].trim().replace(/^>\s?/, ""));
      out.push({ type: "quote", text: parts.join(" ") });
      continue;
    }
    const parts = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !special(lines[i].trim())) parts.push(lines[i++].trim());
    const first = !answered && out.length === 1 && out[0].type === "h2";
    if (first) answered = true;
    out.push({ type: first ? "answer" : "p", text: parts.join(" ") });
  }
  return groupFaq(out, lenient);
}

/** Pytania ### pod "Najczęstsze pytania" (do następnego ##) jako jeden blok. */
function groupFaq(blocks: Block[], lenient: boolean): Block[] {
  const start = blocks.findIndex((b) => b.type === "h2" && b.text === FAQ_HEADING);
  if (start < 0) return blocks;
  const items: { q: string; a: string }[] = [];
  let i = start + 1;
  for (; i < blocks.length && blocks[i].type !== "h2"; i++) {
    const b = blocks[i];
    if (b.type === "h3") items.push({ q: b.text, a: "" });
    else if (b.type === "p" && items.length) items[items.length - 1].a = `${items[items.length - 1].a} ${b.text}`.trim();
    else if (lenient) return blocks;
    else throw new Error("W pytaniach i odpowiedziach mogą być tylko nagłówki ### i akapity");
  }
  return [...blocks.slice(0, start + 1), { type: "faq", items }, ...blocks.slice(i)];
}

export type Inline = { type: "text"; text: string } | { type: "strong"; text: string } | { type: "em"; text: string } | { type: "link"; text: string; href: string };

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|\[([^\]]+)\]\(((?:https:\/\/|\/)[^)\s]*)\)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ type: "text", text: text.slice(last, m.index) });
    if (m[1]) out.push({ type: "strong", text: m[1] });
    else if (m[2]) out.push({ type: "em", text: m[2] });
    else out.push({ type: "link", text: m[3], href: m[4] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ type: "text", text: text.slice(last) });
  return out;
}

export const plainText = (text: string) => parseInline(text).map((x) => x.text).join("");

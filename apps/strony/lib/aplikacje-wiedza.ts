import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Baza wiedzy dla /aplikacje: problemy firm, rozwiązania, oszczędność czasu i pytania przed zamówieniem.
 * Treść w content/aplikacje-wiedza.md (research z 7.12.2026, każda liczba ze źródłem). Plik czytamy raz na proces.
 * Służy czatowi AI na /aplikacje (APPS_WIEDZA w prompcie, lib/aplikacje-czat.ts) i stronie /aplikacje/problemy.
 */

export type Problem = {
  code: string;
  title: string;
  group: string;
  groupSlug: string;
  fields: { label: string; text: string }[];
};
export type ProblemGroup = { title: string; slug: string; intro: string; items: Problem[] };
export type Question = { code: string; q: string; a: string };
export type Wiedza = { top: string[]; groups: ProblemGroup[]; questions: Question[] };

const FILE = path.join(process.cwd(), "content", "aplikacje-wiedza.md");

const g = globalThis as unknown as { __flyiloWiedza?: Wiedza };

function slug(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

/** Część pliku między nagłówkiem "# Nazwa" a następnym nagłówkiem pierwszego poziomu. */
function part(md: string, name: string): string {
  const re = new RegExp(`^# ${name}\\s*$`, "m");
  const m = re.exec(md);
  if (!m) return "";
  const rest = md.slice(m.index + m[0].length);
  const end = rest.search(/^# /m);
  return end === -1 ? rest : rest.slice(0, end);
}

const clean = (s: string) => s.replace(/\n-{3,}\s*$/g, "").trim();

export function parseWiedza(md: string): Wiedza {
  const topMatch = md.match(/## Najważniejsze liczby[^\n]*\n([\s\S]*?)(?=\n-{3,}|\n# )/);
  const top = (topMatch?.[1] ?? "")
    .split("\n")
    .map((l) => l.replace(/^\d+\.\s*/, "").trim())
    .filter(Boolean);

  const groups: ProblemGroup[] = [];
  for (const sec of part(md, "Problemy").split(/^## /m).slice(1)) {
    const nl = sec.indexOf("\n");
    const title = sec.slice(0, nl).trim();
    const body = sec.slice(nl + 1);
    const [introRaw, ...items] = body.split(/^### /m);
    const group: ProblemGroup = { title, slug: slug(title), intro: clean(introRaw), items: [] };
    for (const it of items) {
      const inl = it.indexOf("\n");
      const head = it.slice(0, inl).trim();
      const hm = head.match(/^([A-Z]\d+)\.\s*(.+)$/);
      if (!hm) continue;
      const fields: { label: string; text: string }[] = [];
      for (const line of it.slice(inl + 1).split("\n")) {
        const fm = line.match(/^- \*\*([^*]+?):\*\*\s*(.*)$/);
        if (fm) fields.push({ label: fm[1].trim(), text: fm[2].trim() });
        else if (fields.length && line.trim() && !/^-{3,}$/.test(line.trim())) fields[fields.length - 1].text += ` ${line.trim()}`;
      }
      group.items.push({ code: hm[1], title: hm[2], group: title, groupSlug: group.slug, fields });
    }
    if (group.items.length) groups.push(group);
  }

  const questions: Question[] = [];
  for (const it of part(md, "Pytania firm").split(/^### /m).slice(1)) {
    const inl = it.indexOf("\n");
    const hm = it.slice(0, inl).trim().match(/^(P\d+)\.\s*(.+)$/);
    if (hm) questions.push({ code: hm[1], q: hm[2], a: clean(it.slice(inl + 1)) });
  }
  return { top, groups, questions };
}

function readMd(): string {
  try {
    return readFileSync(FILE, "utf8");
  } catch {
    console.error("[wiedza] brak pliku content/aplikacje-wiedza.md");
    return "";
  }
}

export function wiedza(): Wiedza {
  g.__flyiloWiedza ??= parseWiedza(readMd());
  return g.__flyiloWiedza;
}

/**
 * Baza wiedzy dla czatu (cała w prompcie systemowym, z cache): zasady czytania, najważniejsze liczby, problemy i pytania firm.
 * Bez pytań do formularza i zbiorczej listy źródeł (linki są przy każdym problemie). Fragmenty dzielą nagłówki "## " i "### ".
 */
export const APPS_WIEDZA = (() => {
  const md = readMd();
  const cut = md.search(/^# Pytania kwalifikacyjne/m);
  return (cut === -1 ? md : md.slice(0, cut)).replace(/\n-{3,}\n/g, "\n").trim();
})();

export function allProblems(): Problem[] {
  return wiedza().groups.flatMap((gr) => gr.items);
}

export function field(p: Problem, label: string): string {
  return p.fields.find((f) => f.label.toLowerCase().startsWith(label.toLowerCase()))?.text ?? "";
}


import { POSTS } from "./branze/nieruchomosci";
import type { FileDoc } from "./store";
import { fold } from "./text";
import type { Block, BlogPost, Site } from "./types";

/**
 * Baza wiedzy strony: fragmenty z bloków strony, artykułów z bloga i wgranych plików tekstowych.
 * Wyszukiwanie jest proste (słowa bez polskich znaków, ucięte do rdzenia, ważone rzadkością), bez osobnej bazy wektorowej:
 * przy kilkudziesięciu fragmentach na stronę to wystarcza, a działa od razu i nic nie kosztuje.
 */

export type Chunk = { id: string; source: "strona" | "blog" | "plik"; title: string; text: string; href?: string };

export function postsFor(site: Site): BlogPost[] {
  return site.industry === "nieruchomosci" ? POSTS : [];
}

/** Zdjęcia biura ze strony (galeria, nagłówek), bez powtórek - do okładek poradnika. */
export function sitePhotos(site: Site): string[] {
  const out: string[] = [];
  for (const b of site.blocks) {
    if (b.type === "galeria") out.push(...b.photos.map((p) => p.src));
    if (b.type === "hero" && b.photo) out.push(b.photo);
  }
  out.push(...(site.extraPhotos ?? []));
  return [...new Set(out.filter(Boolean))];
}

/**
 * Okładka artykułu: każde zdjęcie z innej pozycji puli (kolejność artykułów), zdjęcie z nagłówka na końcu,
 * żeby nie powtarzać tego, co widać na górze strony. Null tylko, gdy biuro nie ma żadnych zdjęć.
 */
export function postPhoto(site: Site, slug: string): string | null {
  const hero = site.blocks.find((b) => b.type === "hero");
  const heroPhoto = hero?.type === "hero" ? hero.photo : undefined;
  // Najpierw ostre zdjęcia wygenerowane do poradnika, potem zdjęcia biura (bywają małe i rozmyte na okładce).
  const pool = site.extraPhotos?.length ? site.extraPhotos : sitePhotos(site).sort((a, b) => Number(a === heroPhoto) - Number(b === heroPhoto));
  if (!pool.length) return null;
  const i = Math.max(0, postsFor(site).findIndex((p) => p.slug === slug));
  return pool[i % pool.length];
}

const plain = (s: string) => s.replaceAll("*", "");

function blockChunks(b: Block, i: number, base: string): Chunk[] {
  const id = `b${i}`;
  const home = `${base}/`;
  switch (b.type) {
    case "hero":
      return [{ id, source: "strona", title: "Strona główna", text: [b.eyebrow, b.title, b.lead, ...b.bullets].join(". "), href: home }];
    case "uslugi":
      return [
        { id, source: "strona", title: b.title, text: [b.lead, ...b.items.map((s) => `${s.title}: ${s.text}`)].join(" "), href: home },
        ...b.items.map((s, j) => ({ id: `${id}-${j}`, source: "strona" as const, title: `Usługa: ${s.title}`, text: s.text, href: home })),
      ];
    case "oferty":
      return [
        {
          id,
          source: "strona",
          title: b.title,
          text: [b.sample ? "Oferty na stronie są przykładowe." : "", b.lead, ...b.items.map((o) => [o.title, o.place, o.area, o.rooms ? `${o.rooms} pok.` : "", `cena ${o.price}`, o.tag].filter(Boolean).join(", "))].join(" "),
          href: home,
        },
      ];
    case "galeria":
      return [];
    case "formularz":
      return [{ id, source: "strona", title: b.title, text: [b.lead, `Pola formularza: ${b.fields.map((f) => f.label).join(", ")}.`].join(" "), href: home }];
    case "proces":
      return [{ id, source: "strona", title: b.title, text: b.steps.map((s, j) => `${j + 1}. ${s.title}: ${s.text}`).join(" "), href: home }];
    case "onas":
      return [{ id, source: "strona", title: b.title, text: [...b.paragraphs, ...b.points].join(" "), href: home }];
    case "faq":
      return b.items.map((q, j) => ({ id: `${id}-${j}`, source: "strona" as const, title: `Pytanie: ${q.q}`, text: `${q.q} ${q.a}`, href: home }));
    case "cta":
      return [{ id, source: "strona", title: b.title, text: `${b.title} ${b.text}`, href: home }];
    case "kontakt":
    case "blog":
      return [];
  }
}

function postChunks(p: BlogPost, base: string): Chunk[] {
  const href = `${base}/blog/${p.slug}`;
  const parts = p.body.split(/\n(?=## )/);
  return parts.map((part, j) => {
    const m = part.match(/^## (.+)\n/);
    const section = m ? m[1] : "Wstęp";
    const text = (m ? part.slice(m[0].length) : part).replace(/^- /gm, "").trim();
    return { id: `p-${p.slug}-${j}`, source: "blog" as const, title: `${p.title}: ${section}`, text: j === 0 ? `${p.lead} ${text}` : text, href };
  });
}

function fileChunks(f: FileDoc): Chunk[] {
  if (!f.text) return [];
  const paras = f.text.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
  const out: Chunk[] = [];
  let buf = "";
  for (const p of paras) {
    if (buf && buf.length + p.length > 900) {
      out.push({ id: `f-${f.id}-${out.length}`, source: "plik", title: `Plik: ${f.name}`, text: buf });
      buf = "";
    }
    buf = buf ? `${buf}\n${p}` : p.slice(0, 1800);
  }
  if (buf) out.push({ id: `f-${f.id}-${out.length}`, source: "plik", title: `Plik: ${f.name}`, text: buf });
  return out.slice(0, 60);
}

export function companyChunk(site: Site, base: string): Chunk {
  const c = site.company;
  return {
    id: "kontakt",
    source: "strona",
    title: "Kontakt",
    text: `${c.name}, ${c.city}. Telefon: ${c.phone}. E-mail: ${c.email}. Adres: ${c.address}. Godziny pracy: ${c.hours}.${c.whatsapp ? " Można też napisać na WhatsAppie." : ""}`,
    href: `${base}/#kontakt`,
  };
}

export function buildKnowledge(site: Site, base: string, files: FileDoc[]): Chunk[] {
  return [
    companyChunk(site, base),
    // Gwiazdki w tytułach to tylko wyróżnienie na stronie, w bazie wiedzy zostaje sam tekst.
    ...site.blocks.flatMap((b, i) => blockChunks(b, i, base)).map((c) => ({ ...c, title: plain(c.title), text: plain(c.text) })),
    ...postsFor(site).flatMap((p) => postChunks(p, base)),
    ...files.flatMap(fileChunks),
  ];
}

const STOP = new Set(
  "jak jaki jaka jakie jest czy ile sie nie dla przy oraz ten tej tym tego to co ktory ktora ktore mozna moge mam sa byc przez prosze dzien dobry witam chce chcialbym chcialabym potrzebuje moj moja moje wasz wasza wasze wam was nas nam tak bardzo takze tez juz jeszcze gdzie kiedy albo lub ale aby zeby oraz pan pani panstwo moze mozecie macie".split(
    " ",
  ),
);

/** Rdzenie o tym samym znaczeniu dla klienta (pytanie "ile kosztuje" ma trafić w "bezpłatna" i "cena"). */
const SYNONYMS: Record<string, string> = {
  koszt: "cena", cena: "cena", ceny: "cena", cenni: "cena", platn: "cena", bezpl: "cena", darmo: "cena", oplat: "cena", wynag: "cena", prowi: "cena",
  adres: "gdzie", lokal: "gdzie", dojaz: "gdzie", mapa: "gdzie",
  telef: "kontakt", numer: "kontakt", zadzw: "kontakt", konta: "kontakt", email: "kontakt", mail: "kontakt",
  godzi: "godziny", otwar: "godziny", czynn: "godziny",
};

function stems(s: string): string[] {
  return fold(s)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3 && !STOP.has(t))
    .map((t) => (t.length > 5 ? t.slice(0, 5) : t))
    .map((t) => SYNONYMS[t] ?? t);
}

export function search(chunks: Chunk[], query: string, k = 5): { chunk: Chunk; score: number }[] {
  const q = [...new Set(stems(query))];
  if (!q.length || !chunks.length) return [];
  const sets = chunks.map((c) => ({ c, title: new Set(stems(c.title)), body: new Set(stems(c.text)) }));
  const n = sets.length;
  const df = new Map<string, number>();
  for (const t of q) df.set(t, sets.filter((s) => s.title.has(t) || s.body.has(t)).length);
  return sets
    .map(({ c, title, body }) => {
      let score = 0;
      for (const t of q) {
        const d = df.get(t) ?? 0;
        if (!d) continue;
        const idf = Math.log(1 + n / d);
        if (body.has(t)) score += idf;
        if (title.has(t)) score += idf * 0.6;
      }
      return { chunk: c, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

import { describe, expect, it } from "vitest";

import { FLYILO_BRANCHES, flyiloQuestions, flyiloTopics } from "../lib/flyilo-pytania";
import { isBlogPath } from "../lib/own-sites";

describe("pytania na bloga flyilo", () => {
  const topics = flyiloTopics();

  it("ma tematy z frazami i zarysem, bez powtórzeń i długich myślników", () => {
    expect(topics.length).toBeGreaterThan(100);
    expect(new Set(topics.map((t) => t.title)).size).toBe(topics.length);
    const phrases = topics.flatMap((t) => t.phrases.map((p) => p.keyword));
    expect(new Set(phrases).size).toBe(phrases.length);
    for (const t of topics) {
      expect(t.phrases.length).toBeGreaterThan(0);
      expect(t.outline.length).toBeGreaterThan(2);
      expect([t.title, ...t.outline, ...t.phrases.map((p) => p.keyword)].join(" ")).not.toMatch(/[—–]|dashboard/i);
      if (t.existingPath) expect(t.existingPath).toMatch(/^\/pl\//);
    }
  });

  it("dzieli na branże i stronicuje pytania", () => {
    expect(new Set(FLYILO_BRANCHES.map((b) => b.slug)).size).toBe(FLYILO_BRANCHES.length);
    expect(FLYILO_BRANCHES.reduce((s, b) => s + flyiloTopics(b.slug).length, 0)).toBe(topics.length);
    const all = flyiloQuestions("", 1, 100);
    expect(all.rows).toHaveLength(100);
    expect(flyiloQuestions("", 2, 100).rows[0]).not.toEqual(all.rows[0]);
    expect(all.rows[0].volume).not.toBeNull();
    expect(flyiloQuestions(FLYILO_BRANCHES[0].slug, 1, 10).rows.every((r) => r.branch === FLYILO_BRANCHES[0].name)).toBe(true);
  });

  it("sumuje wyszukiwania tematu bez liczenia odmian podwójnie", () => {
    for (const t of topics) {
      const known = t.phrases.map((p) => p.volume ?? 0);
      expect(t.volume).toBeLessThanOrEqual(known.reduce((a, b) => a + b, 0));
      expect(t.volume).toBeGreaterThanOrEqual(Math.max(...known));
    }
    expect(topics.filter((t) => t.volume > 0).length).toBeGreaterThan(100);
  });

  it("rozpoznaje wpisy i raporty flyilo", () => {
    expect(isBlogPath("/pl/blog/crm-dla-dewelopera")).toBe(true);
    expect(isBlogPath("/pl/raporty/crm-open-source-porownanie")).toBe(true);
    expect(isBlogPath("/pl/crm-dla-stomatologii")).toBe(false);
    expect(isBlogPath("/blog/x")).toBe(true);
  });
});

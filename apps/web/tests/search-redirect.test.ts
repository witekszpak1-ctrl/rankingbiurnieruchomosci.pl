import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const query = vi.fn();
vi.mock("@/lib/db", () => ({ query: (...args: unknown[]) => query(...args) }));

import { GET } from "@/app/szukaj/route";

// Adres, jaki aplikacja widzi na własnym serwerze za proxy (nie domena portalu).
const INTERNAL = "https://localhost:3000";

/** redirect() z Next rzuca wyjątek z polem digest: NEXT_REDIRECT;typ;adres;status; */
async function target(search: string): Promise<string> {
  try {
    await GET(new NextRequest(`${INTERNAL}/szukaj${search}`));
  } catch (e) {
    const digest = String((e as { digest?: string }).digest);
    if (!digest.startsWith("NEXT_REDIRECT")) throw e;
    return digest.split(";").slice(2, -2).join(";");
  }
  throw new Error("brak przekierowania");
}

describe("wyszukiwarka miast: przekierowanie zostaje na domenie portalu", () => {
  beforeEach(() => {
    query.mockReset();
    query.mockImplementation(async (_sql: string, [slug]: string[]) => (slug === "wroclaw" ? [{ slug }] : []));
  });

  it("znane miasto prowadzi na stronę miasta, bez domeny w adresie", async () => {
    expect(await target("?miasto=Wroc%C5%82aw")).toBe("/wroclaw");
  });

  it("wybrany cel przechodzi do strony miasta jako filtr, obcy cel jest pomijany", async () => {
    expect(await target("?miasto=Wroc%C5%82aw&cel=sprzedaz")).toBe("/wroclaw?cel=sprzedaz#lista");
    expect(await target("?miasto=Wroc%C5%82aw&cel=cos")).toBe("/wroclaw");
  });

  it("nieznane miasto wraca na stronę główną z nazwą miasta", async () => {
    expect(await target("?miasto=Nowe%20Miasto%20%26%20Co")).toBe("/?brak=Nowe%20Miasto%20%26%20Co#miasta");
  });

  it("wpisany adres innej strony nie wyprowadza poza portal", async () => {
    expect(await target("?miasto=//zla-strona.pl")).toBe("/?brak=%2F%2Fzla-strona.pl#miasta");
  });

  it("puste pole wraca do listy miast", async () => {
    expect(await target("?miasto=")).toBe("/#miasta");
    expect(await target("")).toBe("/#miasta");
  });
});

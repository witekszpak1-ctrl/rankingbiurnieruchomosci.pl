import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("ocena wyglądu", () => {
  it("czyta oceny i zrzuty z katalogu danych, odrzuca złe wpisy i niebezpieczne nazwy", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "wyglad-"));
    process.env.STRONY_DATA_DIR = dir;
    writeFileSync(path.join(dir, "wyglad.json"), JSON.stringify({ "Firma.pl": { score: 2, note: "stary układ", ratedAt: 1 }, "zla.pl": { score: 9 } }));
    mkdirSync(path.join(dir, "wyglad"));
    writeFileSync(path.join(dir, "wyglad", "firma.pl.jpg"), "x");
    const { loadRatings, readShot, toRedo } = await import("../lib/wyglad");
    const r = await loadRatings();
    expect(Object.keys(r)).toEqual(["firma.pl"]);
    expect(toRedo(r["firma.pl"])).toBe(true);
    expect(await readShot("firma.pl.jpg")).not.toBeNull();
    expect(await readShot("../strony.json")).toBeNull();
  });
});

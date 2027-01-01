import { describe, expect, it } from "vitest";

import { isValidNip, MESSAGE_MAX, profilePath, validateRequestInput, withProfile } from "../lib/requests";

const valid = {
  kind: "correction",
  nip: "123-456-32-18",
  email: " Jan.Kowalski@Przyklad.PL ",
  message: "Proszę o poprawę adresu siedziby firmy.",
};

describe("isValidNip", () => {
  it("akceptuje NIP z poprawną sumą kontrolną", () => {
    expect(isValidNip("1234563218")).toBe(true);
    expect(isValidNip("7740001454")).toBe(true);
  });
  it("odrzuca złą sumę, długość i znaki", () => {
    expect(isValidNip("1234563219")).toBe(false);
    expect(isValidNip("123456321")).toBe(false);
    expect(isValidNip("12345632180")).toBe(false);
    expect(isValidNip("12345abc18")).toBe(false);
    expect(isValidNip("")).toBe(false);
  });
});

describe("validateRequestInput", () => {
  it("normalizuje poprawne dane (NIP bez myślników, e-mail małymi literami)", () => {
    const result = validateRequestInput(valid);
    expect(result).toEqual({
      ok: true,
      value: {
        kind: "correction",
        nip: "1234563218",
        email: "jan.kowalski@przyklad.pl",
        message: "Proszę o poprawę adresu siedziby firmy.",
      },
    });
  });

  it("NIP jest nieobowiązkowy", () => {
    const result = validateRequestInput({ ...valid, nip: "" });
    expect(result.ok && result.value.nip).toBe(null);
  });

  it.each([
    [{ kind: "inne" }, "kind"],
    [{ kind: undefined }, "kind"],
    [{ nip: "1234563219" }, "nip"],
    [{ email: "bez-malpy.pl" }, "email"],
    [{ email: "a@b" }, "email"],
    [{ email: `${"x".repeat(250)}@b.pl` }, "email"],
    [{ message: "krótko" }, "message"],
    [{ message: "x".repeat(MESSAGE_MAX + 1) }, "message"],
    [{ message: "   \n  " }, "message"],
  ])("odrzuca %j z kodem %s", (override, code) => {
    const result = validateRequestInput({ ...valid, ...override });
    expect(result).toEqual({ ok: false, code });
  });

  it("liczy treść po obcięciu spacji i ujednoliceniu końców linii", () => {
    const result = validateRequestInput({ ...valid, message: `  Pierwsza linia\r\nDruga linia  ` });
    expect(result.ok && result.value.message).toBe("Pierwsza linia\nDruga linia");
  });

  it("dopisuje adres profilu i mieści się w limicie bazy (2000 znaków)", () => {
    expect(withProfile("Treść", "https://portal.pl/krakow/alfa")).toBe("Dotyczy profilu: https://portal.pl/krakow/alfa\n\nTreść");
    expect(withProfile("Treść", null)).toBe("Treść");
    expect(withProfile("y".repeat(MESSAGE_MAX), `https://rankingwarsztatowsamochodowych.pl/${"a".repeat(90)}/${"b".repeat(90)}`).length).toBeLessThanOrEqual(2000);
  });

  it("rozpoznaje profil z linku albo ze strony, z której ktoś przyszedł", () => {
    const site = "https://portal.pl/";
    expect(profilePath("/krakow/alfa", null, site)).toBe("/krakow/alfa");
    expect(profilePath(undefined, "https://portal.pl/krakow/alfa?x=1", site)).toBe("/krakow/alfa");
    for (const ref of ["https://zly.pl/krakow/alfa", "https://portal.pl/krakow", "https://portal.pl/", "smieci", null]) expect(profilePath("//zly.pl/x", ref, site)).toBeNull();
  });
});

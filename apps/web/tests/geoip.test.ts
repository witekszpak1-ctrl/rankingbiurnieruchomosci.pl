import { describe, expect, it, vi } from "vitest";

import { placeForHit } from "@/lib/analytics";
import { cleanIp, lookupPlace, placeFrom } from "@/lib/geoip";

describe("cleanIp", () => {
  it("skraca IPv4 zapisane jako IPv6 i przepuszcza zwykłe adresy", () => {
    expect(cleanIp("::ffff:8.8.8.8")).toBe("8.8.8.8");
    expect(cleanIp(" 2001:db8::1 ")).toBe("2001:db8::1");
  });

  it("odrzuca to, co nie jest adresem", () => {
    expect(cleanIp(null)).toBeNull();
    expect(cleanIp("")).toBeNull();
    expect(cleanIp("nieznany")).toBeNull();
  });
});

describe("placeFrom", () => {
  const record = (code: string, city?: string) =>
    ({ country: { iso_code: code }, ...(city ? { city: { names: { en: city } } } : {}) }) as never;

  it("bierze kod kraju i miasto bez dzielnicy w nawiasie", () => {
    expect(placeFrom(record("PL", "Warsaw (Śródmieście)"))).toEqual({ country: "PL", city: "Warsaw" });
    expect(placeFrom(record("TH", "Bangkok"))).toEqual({ country: "TH", city: "Bangkok" });
  });

  it("przy samym kraju zostawia miasto puste", () => {
    expect(placeFrom(record("DE"))).toEqual({ country: "DE", city: null });
  });

  it("adresy bez kraju nie dają ani kraju, ani miasta", () => {
    expect(placeFrom(record("ZZ", "Gdzieś"))).toEqual({ country: null, city: null });
    expect(placeFrom(null)).toEqual({ country: null, city: null });
  });
});

describe("lookupPlace", () => {
  it("bez pliku bazy nie rzuca błędu, tylko zwraca puste pola", async () => {
    vi.stubEnv("GEOIP_DB", "/nie/ma/takiego/pliku.mmdb");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await expect(lookupPlace("8.8.8.8")).resolves.toEqual({ country: null, city: null });
    warn.mockRestore();
    vi.unstubAllEnvs();
  });
});

describe("placeForHit", () => {
  it("gdy hosting podał kraj, nie zagląda do bazy", async () => {
    const lookup = vi.fn();
    await expect(placeForHit({ country: "GB", city: "London", ip: "8.8.8.8" }, lookup)).resolves.toEqual({ country: "GB", city: "London" });
    expect(lookup).not.toHaveBeenCalled();
  });

  it("bez nagłówków hostingu ustala kraj i miasto po adresie", async () => {
    const lookup = vi.fn(async () => ({ country: "PL", city: "Wrocław" }));
    await expect(placeForHit({ country: null, city: null, ip: "203.0.113.7" }, lookup)).resolves.toEqual({ country: "PL", city: "Wrocław" });
    expect(lookup).toHaveBeenCalledWith("203.0.113.7");
  });
});

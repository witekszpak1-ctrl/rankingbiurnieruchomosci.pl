import { describe, expect, it, vi } from "vitest";

const repo = vi.hoisted(() => ({ claimUnmailed: vi.fn(), releaseUnmailed: vi.fn() }));
vi.mock("../lib/zgloszenia-repo", () => repo);

import { inboxHref, mailContent, newCountText, nipCheck, parseFilter } from "../lib/zgloszenia";
import { crmStatsConfig } from "../lib/crm-traffic";
import { sendNewZgloszenia } from "../lib/zgloszenia-mail";

const item = { source: "claims" as const, id: "1", kind: "claim", portalName: "rankingrachunkowych.pl", firmName: "Biuro Alfa", cityName: "Kraków" };
const config = { base: "https://crm.example.com", token: "t" };

describe("skrzynka zgłoszeń", () => {
  it("czyta filtry z adresu i odrzuca śmieci", () => {
    expect(parseFilter({ typ: "wlasciciele", stan: "zalatwione", portal: "oze" })).toEqual({ tab: "wlasciciele", source: "claims", open: false, portal: "oze" });
    expect(parseFilter({ typ: "x", portal: "a'; drop" })).toEqual({ tab: "", source: null, open: true, portal: "" });
  });
  it("składa adres z filtrami", () => {
    const f = { tab: "firmy", open: true, portal: "oze" };
    expect(inboxHref(f)).toBe("/admin/zgloszenia?typ=firmy&portal=oze");
    expect(inboxHref(f, { tab: "", portal: "" })).toBe("/admin/zgloszenia");
  });
  it("porównuje NIP z rejestrem", () => {
    expect(nipCheck("1", "1")?.tone).toBe("good");
    expect(nipCheck("1", "2")?.tone).toBe("bad");
    expect(nipCheck(null, "2")).toBeNull();
  });
  it("odmienia liczbę zgłoszeń", () => {
    expect([1, 3, 5, 12, 22].map(newCountText)).toEqual(["1 nowe zgłoszenie", "3 nowe zgłoszenia", "5 nowych zgłoszeń", "12 nowych zgłoszeń", "22 nowe zgłoszenia"]);
  });
});

describe("e-mail o zgłoszeniach", () => {
  it("mówi, z jakiego portalu i której firmy", () => {
    const m = mailContent([item]);
    expect(m.subject).toBe("1 nowe zgłoszenie: rankingrachunkowych.pl");
    expect(m.lines).toEqual(["rankingrachunkowych.pl: zgłoszenie właściciela, przejęcie profilu, Biuro Alfa (Kraków)"]);
  });
  it("bez tokenu CRM nic nie rezerwuje", async () => {
    expect(crmStatsConfig({})).toBeNull();
    expect(await sendNewZgloszenia(null)).toBe(0);
    expect(repo.claimUnmailed).not.toHaveBeenCalled();
  });
  it("po nieudanej wysyłce zwalnia zgłoszenia do następnej próby", async () => {
    repo.claimUnmailed.mockResolvedValue([item]);
    const send = vi.fn().mockRejectedValueOnce(new Error("crm")).mockResolvedValue(undefined);
    await expect(sendNewZgloszenia(config, send)).rejects.toThrow("crm");
    expect(repo.releaseUnmailed).toHaveBeenCalledWith([item]);
    expect(await sendNewZgloszenia(config, send)).toBe(1);
    expect(repo.releaseUnmailed).toHaveBeenCalledTimes(1);
  });
});

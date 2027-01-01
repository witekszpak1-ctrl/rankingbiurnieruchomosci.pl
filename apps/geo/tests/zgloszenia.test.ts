import { describe, expect, it, vi } from "vitest";

const repo = vi.hoisted(() => ({ claimUnmailed: vi.fn(), releaseUnmailed: vi.fn() }));
vi.mock("../lib/zgloszenia-repo", () => repo);

import { inboxHref, mailContent, newCountText, nipCheck, parseFilter, splitMessage } from "../lib/zgloszenia";
import { crmStatsConfig } from "../lib/crm-traffic";
import { sendNewZgloszenia } from "../lib/zgloszenia-mail";

const item = { source: "claims" as const, id: "1", kind: "claim", portalName: "rankingrachunkowych.pl", firmName: "Biuro Alfa", cityName: "Kraków", portalUrl: "https://rankingrachunkowych.pl/", firmPath: "/krakow/biuro-alfa", message: null };
const config = { base: "https://crm.example.com", token: "t" };

describe("skrzynka zgłoszeń", () => {
  it("czyta filtry z adresu i odrzuca śmieci", () => {
    expect(parseFilter({ typ: "wlasciciele", stan: "zalatwione", portal: "oze" })).toEqual({ tab: "wlasciciele", source: "claims", open: false, portal: "oze", q: "" });
    expect(parseFilter({ typ: "x", portal: "a'; drop" })).toEqual({ tab: "", source: null, open: true, portal: "", q: "" });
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
    expect(m.lines).toEqual(["rankingrachunkowych.pl: przejęcie profilu. Profil: Biuro Alfa (Kraków), https://rankingrachunkowych.pl/krakow/biuro-alfa. Skąd: formularz właściciela na profilu firmy."]);
  });
  it("wiadomość ze strony „Dla firm” mówi, którego profilu dotyczy, i nie wynosi kontaktów ani treści", () => {
    const line = (message: string) => mailContent([{ ...item, source: "requests", kind: "removal", firmName: null, cityName: null, firmPath: null, message }]).lines[0];
    const url = "https://rankingrachunkowych.pl/krakow/biuro-alfa";
    expect(line(`Dotyczy profilu: ${url}\n\nTajna treść`)).toContain(`Profil: ${url}. Skąd: formularz na stronie „Dla firm”.`);
    expect(line("Dotyczy profilu: Biuro Beta, Gdynia\n\nTajna treść")).toContain("Profil: Biuro Beta, Gdynia.");
    expect(line("Dotyczy profilu: jan@firma.pl\n\nx")).toContain("podany w treści zgłoszenia");
    expect(line("Proszę usunąć wpis")).toContain("nie podano, którego dotyczy");
    expect(line("Dotyczy profilu: Biuro Beta\n\nTajna treść")).not.toContain("Tajna");
    expect(splitMessage("requests", "Dotyczy profilu: Beta\n\nA\nB")).toEqual({ about: "Beta", text: "A\nB" });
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

import { beforeEach, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ claim: vi.fn(), mark: vi.fn(async () => {}), smtp: vi.fn() }));
vi.mock("../lib/db", () => ({ query: vi.fn(async () => []) }));
vi.mock("../lib/secrets-repo", () => ({ getSecret: async () => "a@b.pl:x" }));
vi.mock("../lib/smtp", () => ({ smtpSend: h.smtp, SmtpError: class extends Error {} }));
vi.mock("../lib/poczta-repo", () => ({ claimApproved: h.claim, markSent: h.mark, listMailPortals: async () => [{ slug: "oze", name: "OZE", domain: "rankingfirmoze.pl" }] }));

import { sendApproved } from "../lib/poczta-serwer";

const mail = (id: string, portal = "oze") => ({ id, portal, to: "x@y.pl", subject: "S", body: "Treść", inReplyTo: null });
beforeEach(() => { h.claim.mockReset(); h.mark.mockClear(); h.smtp.mockReset(); });

it("wysyła zatwierdzone po kolei z adresu portalu i zapisuje numer maila", async () => {
  h.claim.mockResolvedValueOnce(mail("1")).mockResolvedValueOnce(mail("2")).mockResolvedValue(null);
  h.smtp.mockResolvedValue("Message-ID: <m>\r\n");
  expect(await sendApproved(0)).toBe(2);
  expect(h.smtp.mock.calls[0][1]).toMatchObject({ from: "rankingfirmoze.pl <kontakt@rankingfirmoze.pl>", to: "x@y.pl", text: "Treść" });
  expect(h.mark).toHaveBeenCalledWith("1", "<m>", null);
});

it("błąd i nieznany portal wstrzymują resztę", async () => {
  h.claim.mockResolvedValue(mail("1"));
  h.smtp.mockRejectedValue(new Error("x"));
  expect(await sendApproved(0)).toBe(0);
  expect(h.claim).toHaveBeenCalledTimes(1);
  h.claim.mockResolvedValue(mail("2", "brak"));
  expect(await sendApproved(0)).toBe(0);
  expect(h.smtp).toHaveBeenCalledTimes(1);
});

import { afterEach, beforeEach, expect, it, vi } from "vitest";

const sent = vi.fn(async (..._a: unknown[]) => "Message-ID: <1@x>\r\n");
const state = { lastOk: new Date() as Date | null, error: null as string | null };
vi.mock("../lib/smtp", () => ({ smtpSend: (...a: unknown[]) => sent(...a), SmtpError: class extends Error {} }));
vi.mock("../lib/secrets-repo", () => ({ getSecret: async () => "info@rankingbiurnieruchomosci.pl:x" }));
vi.mock("../lib/poczta-repo", () => ({
  listMailPortals: async () => [{ slug: "nieruchomosci", name: "Ranking", domain: "rankingbiurnieruchomosci.pl" }],
  insertMail: async () => "1", markSent: async () => {}, mailState: async () => state,
}));
import { GET, POST } from "../app/api/poczta/odznaka/route";

const mail = { to: "biuro@a.pl", subject: "A: 2. miejsce", text: "t", html: "<p>t</p>", unsubscribe: "https://flyilo.com/api/wypisz?x", fromName: "Ranking Biur Nieruchomości" };
const id = "a".repeat(48);
const post = (numer: unknown) => POST(new Request("https://aistats.pl/api/poczta/odznaka", { method: "POST", body: JSON.stringify({ numer }) }));
const fetched = vi.fn(async (_url: string) => Response.json(mail));
beforeEach(() => { sent.mockClear(); fetched.mockClear(); vi.stubGlobal("fetch", fetched); });
afterEach(() => vi.unstubAllGlobals());

it("wysyła z adresu rankingu treść pobraną z flyilo.com", async () => {
  expect(await (await post(id)).json()).toEqual({ blad: null });
  expect(fetched.mock.calls[0][0]).toBe(`https://flyilo.com/api/odznaka-mail/${id}`);
  expect(sent.mock.calls[0][1]).toMatchObject({ from: "Ranking Biur Nieruchomości <info@rankingbiurnieruchomosci.pl>", to: "biuro@a.pl", html: "<p>t</p>", unsubscribe: mail.unsubscribe });
});

it("zły albo zużyty numer nic nie wysyła", async () => {
  expect((await post("../x")).status).toBe(400);
  expect(fetched).not.toHaveBeenCalled();
  fetched.mockResolvedValueOnce(new Response(null, { status: 404 }));
  expect((await post(id)).status).toBe(404);
  fetched.mockResolvedValueOnce(Response.json({ ...mail, to: "a@b.pl, c@d.pl" }));
  expect((await post(id)).status).toBe(404);
  expect(sent).not.toHaveBeenCalled();
});

it("gotowe dopiero, gdy odbiór poczty działa z tym hasłem", async () => {
  const ready = async () => ((await (await GET()).json()) as { gotowe: boolean }).gotowe;
  expect(await ready()).toBe(true);
  state.error = "Serwer poczty odrzucił login albo hasło.";
  expect(await ready()).toBe(false);
  Object.assign(state, { error: null, lastOk: null });
  expect(await ready()).toBe(false);
});

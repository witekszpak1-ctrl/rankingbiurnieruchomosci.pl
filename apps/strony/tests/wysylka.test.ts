import { describe, expect, it } from "vitest";
import { buildMessage } from "../lib/smtp";
import { mails } from "../lib/mail";
import { decodeEmail } from "../lib/wysylka";

describe("mail do firmy z linkiem", () => {
  it("ma link do strony, panelu i wypisania, bez długich myślników", () => {
    const m = mails.siteForFirm("biuro@x.pl", "Biuro X", "Gdańsk", "https://flyilo.com/s/x", 14, "https://flyilo.com/wypisz?e=a&t=b");
    expect(m.text).toContain("https://flyilo.com/s/x\n");
    expect(m.text).toContain("https://flyilo.com/s/x/panel");
    expect(m.text).toContain("Wypisz się: https://flyilo.com/wypisz?e=a&t=b");
    expect(m.unsubscribe).toBe("https://flyilo.com/api/wypisz?e=a&t=b");
    expect(m.text + m.subject).not.toMatch(/[—–]/);
  });

  it("dodaje nagłówki List-Unsubscribe", () => {
    const raw = buildMessage({ from: "a@b.pl", to: "c@d.pl", subject: "s", text: "t", unsubscribe: "https://flyilo.com/api/wypisz?e=a&t=b" });
    expect(raw).toContain("List-Unsubscribe: <https://flyilo.com/api/wypisz?e=a&t=b>");
    expect(raw).toContain("List-Unsubscribe-Post: List-Unsubscribe=One-Click");
  });

  it("odczytuje adres z linku wypisania", () => {
    expect(decodeEmail(Buffer.from("Biuro@X.pl").toString("base64url"))).toBe("biuro@x.pl");
    expect(decodeEmail("zle")).toBeNull();
  });
});

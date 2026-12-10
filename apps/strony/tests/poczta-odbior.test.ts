import { describe, expect, it } from "vitest";
import { simpleParser } from "mailparser";
import { matchFirm } from "../lib/poczta-odbior";
import type { Analysis } from "../lib/store";

const a = (id: string, domain: string, email = "", to = "") =>
  ({ id, domain, contact: { name: `Firma ${id}`, email, wishes: "", confirmedAt: null }, outreach: to ? { sentAt: 1, to, by: "operator", error: null } : undefined }) as unknown as Analysis;

describe("poczta przychodząca: łączenie z firmą", () => {
  const list = [a("1", "alfa-nieruchomosci.pl", "", "biuro@alfa-nieruchomosci.pl"), a("2", "www.tekton.pl"), a("3", "helik.com.pl", "jan.helik@gmail.com")];
  it("dokładny adres z maila do firmy", () => expect(matchFirm("Biuro@Alfa-Nieruchomosci.pl", list)).toEqual({ analysisId: "1", name: "Firma 1", by: "email" }));
  it("domena strony (bez www)", () => expect(matchFirm("anna@tekton.pl", list)?.analysisId).toBe("2"));
  it("adres kontaktu na gmailu", () => expect(matchFirm("jan.helik@gmail.com", list)?.analysisId).toBe("3"));
  it("obcy gmail nie łączy się po domenie", () => expect(matchFirm("ktos@gmail.com", list)).toBeNull());
  it("nieznana domena", () => expect(matchFirm("x@inna.pl", list)).toBeNull());
});

describe("poczta przychodząca: czytanie maila", () => {
  it("polskie znaki w temacie i treści (quoted-printable)", async () => {
    const raw = [
      "From: =?UTF-8?Q?Pawe=C5=82_Nowak?= <pawel@tekton.pl>",
      "To: info@flyilo.com",
      "Subject: =?UTF-8?Q?Re:_Wasza_nowa_strona_jest_gotowa_=C5=BC?=",
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: quoted-printable",
      "",
      "Dzi=C4=99kuj=C4=99, prosz=C4=99 o kontakt.",
      "",
    ].join("\r\n");
    const p = await simpleParser(raw);
    expect(p.subject).toBe("Re: Wasza nowa strona jest gotowa ż");
    expect(p.text?.trim()).toBe("Dziękuję, proszę o kontakt.");
  });
});

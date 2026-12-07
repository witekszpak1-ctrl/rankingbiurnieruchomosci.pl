import { notFound } from "next/navigation";
import { CITIES } from "@/lib/branze/nieruchomosci";
import { panelCtx } from "@/lib/panel";
import type { Block } from "@/lib/types";

/** Zakładki, które w demo pokazują, co dostanie klient po zakupie. Bez wymyślonych liczb: tam, gdzie nie ma danych, piszemy to wprost. */

const BLOCK_LABEL: Record<Block["type"], string> = {
  hero: "Nagłówek z formularzem",
  uslugi: "Usługi",
  oferty: "Oferty",
  galeria: "Galeria zdjęć",
  formularz: "Formularz",
  proces: "Jak działamy",
  onas: "O nas",
  faq: "Pytania i odpowiedzi",
  blog: "Poradnik",
  cta: "Pasek z telefonem",
  kontakt: "Kontakt",
};

function blockTitle(b: Block): string {
  return b.title.replaceAll("*", "");
}

export default async function Zakladka({ params }: { params: Promise<{ slug: string; zakladka: string }> }) {
  const { zakladka } = await params;
  const { site } = await panelCtx(params);
  const city = CITIES.find((c) => c.name === site.company.city) ?? CITIES[0];

  switch (zakladka) {
    case "statystyki":
      return (
        <>
          <h1>Statystyki</h1>
          <p className="desc">Odwiedziny, źródła ruchu, kliknięcia w telefon i WhatsApp oraz wysłane formularze. Liczymy bez plików cookie, więc nie potrzeba banera zgody.</p>
          <div className="tiles">
            {["Odwiedziny", "Kliknięcia w telefon", "Kliknięcia w WhatsApp", "Wysłane formularze"].map((l) => (
              <div className="tile" key={l}>
                <div className="v">-</div>
                <div className="l">{l}</div>
              </div>
            ))}
          </div>
          <div className="box">
            <div className="empty">Brak danych: strona jest w podglądzie i nie jest jeszcze opublikowana. Statystyki zaczną się liczyć po podłączeniu domeny.</div>
          </div>
        </>
      );
    case "widocznosc-ai":
      return (
        <>
          <h1>Widoczność w AI</h1>
          <p className="desc">
            Sprawdzamy, czy ChatGPT, Gemini, Perplexity i Claude polecają Twoją firmę, gdy klient pyta o biuro nieruchomości {city.loc}. Pytania zadajemy regularnie i pokazujemy,
            co się zmienia.
          </p>
          <div className="box">
            <h2>Pytania do sprawdzenia</h2>
            <table className="tbl">
              <tbody>
                {[
                  `Jakie biuro nieruchomości ${city.loc} polecasz?`,
                  `Kto pomoże mi sprzedać mieszkanie ${city.loc}?`,
                  `Gdzie zrobić wycenę mieszkania ${city.loc}?`,
                  `Najlepsze agencje nieruchomości ${city.loc}`,
                ].map((q) => (
                  <tr key={q}>
                    <td>{q}</td>
                    <td style={{ textAlign: "right" }}>
                      <span className="chip">nie sprawdzono</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p style={{ margin: "14px 0 0" }}>
              <button className="btn-p" type="button" disabled>
                Sprawdź teraz
              </button>
            </p>
          </div>
        </>
      );
    case "tresc":
      return (
        <>
          <h1>Treść strony</h1>
          <p className="desc">
            Strona składa się z bloków. Po zakupie zmienisz je, pisząc do czatu, np. „zmień telefon w kontakcie” albo „dodaj usługę: zarządzanie najmem”. Edycja przez czat
            działa na Twoim kluczu OpenAI, który wkleisz w Integracjach.
          </p>
          <div className="box">
            <h2>Bloki strony</h2>
            <table className="tbl">
              <tbody>
                {site.blocks.map((b, i) => (
                  <tr key={i}>
                    <td className="muted" style={{ width: 40 }}>
                      {i + 1}
                    </td>
                    <td>
                      <b>{BLOCK_LABEL[b.type]}</b>
                      <div className="muted">{blockTitle(b)}</div>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button className="btn-o" type="button" disabled>
                        Edytuj
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="box">
            <h2>Zmień przez czat</h2>
            <div className="inline-form">
              <input disabled placeholder="Np. zmień godziny otwarcia na 9-17" style={{ flex: 1, minWidth: 200 }} />
              <button className="btn-p" type="button" disabled>
                Wyślij
              </button>
            </div>
          </div>
        </>
      );
    case "uzytkownicy":
      return (
        <>
          <h1>Użytkownicy</h1>
          <p className="desc">Ty jesteś administratorem. Dodasz pracowników, którzy zobaczą leady i wiadomości, ale nie zmienią ustawień ani płatności.</p>
          <div className="box">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Osoba</th>
                  <th>Rola</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <b>Właściciel</b>
                    <div className="muted">{site.company.email}</div>
                  </td>
                  <td>
                    <span className="chip chip-green">Administrator</span>
                  </td>
                </tr>
              </tbody>
            </table>
            <p style={{ margin: "14px 0 0" }}>
              <button className="btn-p" type="button" disabled>
                Dodaj pracownika
              </button>
            </p>
          </div>
        </>
      );
    default:
      notFound();
  }
}

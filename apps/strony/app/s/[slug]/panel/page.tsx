import Link from "next/link";
import { aiEnabled, CHAT_MODEL } from "@/lib/chat";
import { buildKnowledge } from "@/lib/knowledge";
import { one, type SearchParams } from "@/lib/page";
import { panelCtx } from "@/lib/panel";
import { LEAD_STATUSES, listChats, listFiles, listLeads, listOrders } from "@/lib/store";
import { formatDate, plural } from "@/lib/text";

const PAY_MSG: Record<string, { ok: boolean; text: string }> = {
  ok: { ok: true, text: "Płatność przyjęta. Dziękujemy! Strona jest Twoja, odezwiemy się w sprawie domeny." },
  czeka: { ok: true, text: "Płatność jest w drodze. Gdy bank ją potwierdzi, dostaniesz e-mail." },
  anulowana: { ok: false, text: "Płatność została przerwana. Możesz spróbować ponownie w panelu \"Zamów tę stronę\"." },
  blad: { ok: false, text: "Nie udało się rozpocząć płatności. Spróbuj za chwilę albo napisz do nas." },
  wylaczone: { ok: false, text: "Płatności online są chwilowo wyłączone. Napisz do nas w panelu \"Zamów tę stronę\"." },
  limit: { ok: false, text: "Za dużo prób w krótkim czasie. Spróbuj za kilkanaście minut." },
  brak_dostepu: { ok: false, text: "Płatność jest dostępna tylko dla właściciela strony." },
  pakiet: { ok: false, text: "Wybierz pakiet i sposób płatności w panelu \"Zamów tę stronę\"." },
  regulamin: { ok: false, text: "Żeby przejść do płatności, zaakceptuj regulamin w panelu \"Zamów tę stronę\"." },
};

export default async function Pulpit({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SearchParams }) {
  const { site, base, panel, entry, guest } = await panelCtx(params);
  const pay = PAY_MSG[one((await searchParams).platnosc) ?? ""];
  const [leads, files, chats, orderList] = guest
    ? [[], [], [], []]
    : await Promise.all([listLeads(site.slug), listFiles(site.slug), listChats(site.slug, "public"), listOrders(site.slug)]);
  const kb = buildKnowledge(site, base, files);
  const fresh = leads.filter((l) => l.status === "nowy").length;
  const orders = orderList.length;
  const status = (id: string) => LEAD_STATUSES.find((s) => s.id === id)?.label ?? id;

  return (
    <>
      {pay && (
        <p className={`pn-alert ${pay.ok ? "pn-alert-ok" : "pn-alert-err"}`} role="status">
          {pay.text}
        </p>
      )}
      <h1>Dzień dobry!</h1>
      <p className="desc">
        {entry.demo
          ? "To demo panelu Twojej nowej strony. Wszystko działa na prawdziwych danych z tej strony: wyślij formularz albo zapytaj czat na stronie, a zgłoszenie od razu pojawi się tutaj."
          : "To panel Twojej nowej strony. Zgłoszenia z formularzy i pytania do czatu AI pojawiają się tutaj od razu. Poprawki i pytania do nas wysyłasz w panelu \"Zamów tę stronę\" po prawej."}
      </p>

      <div className="tiles">
        <div className="tile">
          <div className="v">{leads.length}</div>
          <div className="l">Leady z formularzy</div>
        </div>
        <div className="tile">
          <div className="v">{fresh}</div>
          <div className="l">Nowe, bez kontaktu</div>
        </div>
        <div className="tile">
          <div className="v">{chats.length}</div>
          <div className="l">Pytania do czatu AI na stronie</div>
        </div>
        <div className="tile">
          <div className="v">{kb.length}</div>
          <div className="l">Fragmentów w bazie wiedzy</div>
        </div>
      </div>

      <div className="grid2">
        <div className="box">
          <h2>Ostatnie leady</h2>
          {leads.length === 0 ? (
            <div className="empty">
              Jeszcze nic. Wypełnij formularz na <a href={`${base}/#f-hero`}>stronie</a>, żeby zobaczyć, jak lead trafia do panelu.
            </div>
          ) : (
            <table className="tbl">
              <tbody>
                {leads.slice(0, 5).map((l) => (
                  <tr key={l.id}>
                    <td>
                      <b>{l.name || "Bez imienia"}</b>
                      <div className="muted">{l.phone || l.email}</div>
                    </td>
                    <td>
                      <span className="chip chip-blue">{status(l.status)}</span>
                    </td>
                    <td className="muted">{formatDate(new Date(l.createdAt))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p style={{ margin: "12px 0 0" }}>
            <Link className="btn-o" href={`${panel}/leady`}>
              Wszystkie leady
            </Link>
          </p>
        </div>

        <div className="box">
          <h2>Asystent AI</h2>
          <div className="status-line">
            <span className={`status-dot${aiEnabled() ? " on" : ""}`} />
            {aiEnabled() ? `Podłączony (${CHAT_MODEL})` : "Tryb bez AI: brak klucza API na serwerze, czat odpowiada fragmentami strony"}
          </div>
          <p className="hint">Czat na stronie i asystent w panelu odpowiadają na podstawie treści strony, artykułów i plików z bazy wiedzy.</p>
          <p style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: 0 }}>
            <Link className="btn-p" href={`${panel}/asystent`}>
              Zapytaj asystenta
            </Link>
            <Link className="btn-o" href={`${panel}/wiedza`}>
              Dodaj pliki do bazy wiedzy
            </Link>
          </p>
        </div>
      </div>

      <div className="box">
        <h2>Pierwsze kroki po zakupie</h2>
        <ul className="checklist">
          <li>
            <span className="box-ic" />
            Podłącz własną domenę (zostawiamy obecny adres, przenosimy tylko stronę)
          </li>
          <li>
            <span className="box-ic" />
            Dodaj pracowników w zakładce Użytkownicy, Ty zostajesz administratorem
          </li>
          <li>
            <span className="box-ic" />
            Wklej piksel Meta i Google w zakładce Integracje i piksele
          </li>
          <li>
            <span className="box-ic" />
            Zamień przykładowe artykuły na własne albo poproś asystenta o szkic
          </li>
          <li>
            <span className="box-ic" />
            Podłącz skrzynkę e-mail, żeby odpowiadać klientom z panelu
          </li>
        </ul>
        {orders > 0 && (
          <p className="hint" style={{ margin: "14px 0 0" }}>
            Masz {orders} {plural(orders, "wiadomość", "wiadomości", "wiadomości")} w rozmowie z nami, zobacz panel „Zamów tę stronę” z prawej strony.
          </p>
        )}
      </div>
    </>
  );
}

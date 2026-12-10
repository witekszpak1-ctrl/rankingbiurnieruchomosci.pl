import { OpHead } from "@/components/admin/parts";
import { mailReady } from "@/lib/config";
import { one, type SearchParams } from "@/lib/page";
import { requireOperator } from "@/lib/panel";
import { getMail, listMails } from "@/lib/store";
import { countUnread, fetchInbox, getInMail, inboxState, listInMails, markInMail } from "@/lib/poczta-odbior";
import { imapConfig } from "@/lib/config";
import { formatDate } from "@/lib/text";

/**
 * Poczta: "Odebrane" (maile przychodzące do skrzynki, np. odpowiedzi firm, lib/poczta-odbior.ts) i "Wysłane"
 * (każdy mail serwisu, wysłany przez SMTP albo testowy, gdy poczta nie jest podłączona).
 */
export default async function AdminPoczta({ searchParams }: { searchParams: SearchParams }) {
  await requireOperator();
  const sp = await searchParams;
  const tab = one(sp.widok) === "wyslane" ? "wyslane" : "odebrane";
  const unread = await countUnread().catch(() => 0);
  const tabs = (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
      <a className={tab === "odebrane" ? "ui-btn" : "ui-btn-o"} href="/admin/poczta">
        Odebrane{unread ? ` (${unread} nowe)` : ""}
      </a>
      <a className={tab === "wyslane" ? "ui-btn" : "ui-btn-o"} href="/admin/poczta?widok=wyslane">
        Wysłane
      </a>
    </div>
  );
  if (tab === "odebrane") return <Odebrane sp={sp} tabs={tabs} />;
  return <Wyslane sp={sp} tabs={tabs} />;
}

async function Wyslane({ sp, tabs }: { sp: Awaited<SearchParams>; tabs: React.ReactNode }) {
  const [list, open] = await Promise.all([listMails(200), getMail(one(sp.id) ?? "")]);
  const pill = (s: string) => <span className={`ui-pill ${s === "wyslany" ? "ui-pill-ok" : s === "blad" ? "ui-pill-bad" : ""}`}>{s === "wyslany" ? "wysłany" : s === "blad" ? "błąd" : "testowy"}</span>;
  return (
    <>
      <OpHead title={`Poczta wysłana (${list.length})`} desc="Każdy mail wysłany przez serwis: kody logowania, strona gotowa, maile do firm, płatności i powiadomienia dla nas." />
      {tabs}
      {!mailReady() && (
        <p className="op-msg op-msg-info">
          Poczta działa w trybie testowym: maile zapisujemy tutaj, ale nic nie wychodzi. Wpisz dane serwera SMTP i nadawcę w <a href="/admin/ustawienia#k-SMTP_HOST">Ustawieniach</a>, a maile zaczną wychodzić.
        </p>
      )}
      {open && (
        <div className="op-card" style={{ marginBottom: 16 }}>
          <p className="ui-small">
            {formatDate(new Date(open.createdAt))} · do {open.to} · {pill(open.status)}
          </p>
          <h2 className="ui-h2" style={{ fontSize: 20, margin: "8px 0 12px" }}>
            {open.subject}
          </h2>
          <pre className="ui-pre">{open.text}</pre>
          {open.error && <p className="ui-msg ui-msg-err" style={{ marginTop: 12 }}>{open.error}</p>}
        </div>
      )}
      <div className="op-card op-flush">
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Kiedy</th>
                <th>Do</th>
                <th>Temat</th>
                <th>Stan</th>
              </tr>
            </thead>
            <tbody>
              {list.map((m) => (
                <tr key={m.id}>
                  <td className="ui-small">{formatDate(new Date(m.createdAt))}</td>
                  <td className="ui-small">{m.to}</td>
                  <td>
                    <a href={`/admin/poczta?widok=wyslane&id=${m.id}`}>{m.subject}</a>
                  </td>
                  <td>{pill(m.status)}</td>
                </tr>
              ))}
              {!list.length && (
                <tr>
                  <td colSpan={4} className="ui-muted">
                    Brak maili.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** Odebrane: maile ze skrzynki (IMAP). Otwarcie zakładki dociąga nowe, gdy ostatnie pobranie było ponad 2 minuty temu. */
async function Odebrane({ sp, tabs }: { sp: Awaited<SearchParams>; tabs: React.ReactNode }) {
  const ready = Boolean(imapConfig());
  let state = await inboxState();
  if (ready && (!state.lastRun || Date.now() - state.lastRun > 2 * 60_000)) {
    // Najwyżej 15 s czekania; dłuższe pobieranie skończy się w tle i maile pojawią się po odświeżeniu.
    state = await Promise.race([fetchInbox(), new Promise<typeof state>((r) => setTimeout(() => r(state), 15_000))]).catch(() => state);
  }
  const id = one(sp.id) ?? "";
  let open = await getInMail(id);
  if (open && !open.readAt) {
    await markInMail(open.id, true);
    open = { ...open, readAt: Date.now() };
  }
  const list = await listInMails(300);
  const info = one(sp.info);
  const n = Number(one(sp.n) ?? 0);
  return (
    <>
      <OpHead title={`Poczta odebrana (${list.length})`} desc="Maile przychodzące do skrzynki serwisu, np. odpowiedzi firm na maile z linkiem do ich nowej strony. Pobieramy je co 5 minut, skrzynka u dostawcy zostaje bez zmian.">
        <form action="/api/admin/poczta" method="post">
          <input type="hidden" name="action" value="odbierz" />
          <button className="ui-btn" type="submit" disabled={!ready}>
            Pobierz pocztę
          </button>
        </form>
      </OpHead>
      {tabs}
      {!ready && (
        <p className="op-msg op-msg-info">
          Odbiór poczty używa tej samej skrzynki co wysyłka. Wpisz serwer, login i hasło skrzynki w <a href="/admin/ustawienia#k-SMTP_HOST">Ustawieniach</a>.
        </p>
      )}
      {info === "pobrano" && <p className="op-msg op-msg-ok">{n ? `Pobrano nowe maile: ${n}.` : "Brak nowych maili."}</p>}
      {state.error && (
        <p className="op-msg op-msg-err">
          Nie udało się pobrać poczty: {state.error} Login i hasło są te same co przy wysyłce, serwer odbioru i port można zmienić w <a href="/admin/ustawienia#k-IMAP_HOST">Ustawieniach</a>.
        </p>
      )}
      {ready && (
        <p className="ui-small ui-muted" style={{ margin: "0 0 12px" }}>
          Ostatnie pobranie: {state.lastOk ? formatDate(new Date(state.lastOk)) : "jeszcze nie było"}
        </p>
      )}
      {open && (
        <div className="op-card" style={{ marginBottom: 16 }}>
          <p className="ui-small">
            {formatDate(new Date(open.date))} · od <b>{open.fromName ? `${open.fromName} <${open.from}>` : open.from}</b> · do {open.to}
          </p>
          {open.firm && (
            <p className="ui-small" style={{ marginTop: 6 }}>
              Firma: <a href={`/admin/klienci/${open.firm.analysisId}`}>{open.firm.name}</a> {open.firm.by === "domena" ? "(po domenie)" : ""}
            </p>
          )}
          <h2 className="ui-h2" style={{ fontSize: 20, margin: "8px 0 12px" }}>
            {open.subject}
          </h2>
          <pre className="ui-pre" style={{ whiteSpace: "pre-wrap" }}>{open.text || "(mail bez treści tekstowej)"}</pre>
          {open.attachments.length > 0 && (
            <p className="ui-small" style={{ marginTop: 12 }}>
              Załączniki (otwórz w poczcie): {open.attachments.map((a) => `${a.name} (${kb(a.size)})`).join(", ")}
            </p>
          )}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
            <a className="ui-btn" href={`mailto:${open.from}?subject=${encodeURIComponent(open.subject.startsWith("Re:") ? open.subject : `Re: ${open.subject}`)}`}>
              Odpowiedz
            </a>
            <form action="/api/admin/poczta" method="post">
              <input type="hidden" name="action" value="nieprzeczytane" />
              <input type="hidden" name="id" value={open.id} />
              <button className="ui-btn-o" type="submit">
                Oznacz jako nieprzeczytany
              </button>
            </form>
          </div>
        </div>
      )}
      <div className="op-card op-flush">
        <div className="ui-table-wrap">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Kiedy</th>
                <th>Od</th>
                <th>Temat</th>
                <th>Firma</th>
              </tr>
            </thead>
            <tbody>
              {list.map((m) => (
                <tr key={m.id} style={m.readAt ? undefined : { fontWeight: 700 }}>
                  <td className="ui-small">{formatDate(new Date(m.date))}</td>
                  <td className="ui-small" title={m.from}>
                    {m.fromName || m.from}
                  </td>
                  <td>
                    <a href={`/admin/poczta?id=${encodeURIComponent(m.id)}`}>{m.subject}</a>
                    {!m.readAt && <span className="ui-pill ui-pill-info" style={{ marginLeft: 8 }}>nowy</span>}
                  </td>
                  <td className="ui-small">{m.firm ? <a href={`/admin/klienci/${m.firm.analysisId}`}>{m.firm.name}</a> : "-"}</td>
                </tr>
              ))}
              {!list.length && (
                <tr>
                  <td colSpan={4} className="ui-muted">
                    {ready ? "Brak maili w skrzynce z ostatnich 60 dni." : "Poczta nie jest ustawiona."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

import { one, type SearchParams } from "@/lib/page";
import { panelCtx } from "@/lib/panel";
import { LEAD_STATUSES, listLeads } from "@/lib/store";
import { formatDate } from "@/lib/text";

const SOURCE: Record<string, string> = { hero: "Formularz w nagłówku", cta: "Pasek z telefonem", kontakt: "Formularz kontaktowy", artykul: "Artykuł na blogu" };

export default async function Leady({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SearchParams }) {
  const { site, base, panel, guest } = await panelCtx(params);
  const sp = await searchParams;
  const leads = guest ? [] : await listLeads(site.slug);
  return (
    <>
      <h1>Leady i CRM</h1>
      <p className="desc">Każde zgłoszenie z formularzy na stronie trafia tutaj. Ustaw etap rozmowy i dopisz notatkę, żeby cały zespół wiedział, co się dzieje z klientem.</p>

      <div className="pipeline">
        {LEAD_STATUSES.map((s) => (
          <div className={`stage stage-${s.id}`} key={s.id}>
            <div className="v">{leads.filter((l) => l.status === s.id).length}</div>
            <div className="l">{s.label}</div>
          </div>
        ))}
      </div>

      {one(sp.zapisano) && (
        <div className="ok" role="status" style={{ marginBottom: 14 }}>
          Zapisano zmiany.
        </div>
      )}

      <div className="box">
        <h2>Zgłoszenia</h2>
        {leads.length === 0 ? (
          <div className="empty">
            Brak leadów. Wyślij formularz na <a href={`${base}/#f-hero`}>stronie</a>, a pojawi się tutaj od razu.
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Klient</th>
                <th>Wiadomość</th>
                <th>Źródło</th>
                <th>Etap i notatka</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id}>
                  <td>
                    <b>{l.name || "Bez imienia"}</b>
                    {l.phone && (
                      <div>
                        <a href={`tel:${l.phone.replace(/[^\d+]/g, "")}`}>{l.phone}</a>
                      </div>
                    )}
                    {l.email && <div className="muted">{l.email}</div>}
                    <div className="muted">{formatDate(new Date(l.createdAt))}</div>
                  </td>
                  <td style={{ maxWidth: 280 }}>{l.message || <span className="muted">bez wiadomości</span>}</td>
                  <td className="muted">{SOURCE[l.source] ?? l.source}</td>
                  <td>
                    <form className="inline-form" action="/api/leady" method="post">
                      <input type="hidden" name="slug" value={site.slug} />
                      <input type="hidden" name="id" value={l.id} />
                      <input type="hidden" name="back" value={`${panel}/leady`} />
                      <label className="sr-only" htmlFor={`st-${l.id}`}>
                        Etap
                      </label>
                      <select id={`st-${l.id}`} name="status" defaultValue={l.status}>
                        {LEAD_STATUSES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                      <label className="sr-only" htmlFor={`nt-${l.id}`}>
                        Notatka
                      </label>
                      <input id={`nt-${l.id}`} name="note" defaultValue={l.note} placeholder="Notatka" maxLength={500} style={{ width: 170 }} />
                      <button className="btn-p" type="submit">
                        Zapisz
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="box">
        <h2>Co dojdzie po zakupie</h2>
        <ul className="checklist">
          <li>
            <span className="box-ic" />
            Powiadomienie e-mail i SMS o każdym nowym leadzie
          </li>
          <li>
            <span className="box-ic" />
            Przypisanie leada do pracownika i przypomnienia o kontakcie
          </li>
          <li>
            <span className="box-ic" />
            Eksport do CSV i połączenie z Twoim obecnym CRM
          </li>
        </ul>
      </div>
    </>
  );
}

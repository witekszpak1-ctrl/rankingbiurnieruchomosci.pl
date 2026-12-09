import { panelCtx } from "@/lib/panel";
import { listChats, listLeads } from "@/lib/store";
import { formatDate } from "@/lib/text";

type Item = { id: string; at: number; kind: string; who: string; text: string };

export default async function Wiadomosci({ params }: { params: Promise<{ slug: string }> }) {
  const { site, guest } = await panelCtx(params);
  const leads = guest ? [] : await listLeads(site.slug);
  const chats = guest ? [] : await listChats(site.slug, "public");
  const items: Item[] = [
    ...leads.map((l) => ({ id: l.id, at: l.createdAt, kind: "Formularz", who: l.name || l.phone || l.email || "Bez imienia", text: l.message || "Prośba o kontakt" })),
    ...chats.map((c) => ({ id: c.id, at: c.createdAt, kind: "Czat AI", who: "Odwiedzający stronę", text: `Pytanie: ${c.question}\nOdpowiedź: ${c.answer}` })),
  ].sort((a, b) => b.at - a.at);

  const channels = [
    { name: "Formularze na stronie", on: true, info: `${leads.length} w skrzynce` },
    { name: "Czat AI na stronie", on: true, info: `${chats.length} rozmów` },
    { name: "Poczta e-mail", on: false, info: "do podłączenia" },
    { name: "WhatsApp", on: false, info: "wkrótce" },
    { name: "SMS", on: false, info: "wkrótce" },
    { name: "Messenger", on: false, info: "wkrótce" },
    { name: "Instagram", on: false, info: "wkrótce" },
  ];

  return (
    <>
      <h1>Wiadomości i poczta</h1>
      <p className="desc">Jedna skrzynka na wszystkie kanały: formularze, czat na stronie, a po podłączeniu także e-mail, WhatsApp, SMS i wiadomości z Facebooka i Instagrama.</p>

      <div className="channels">
        {channels.map((c) => (
          <div className={`channel${c.on ? "" : " channel-off"}`} key={c.name}>
            <b>{c.name}</b>
            <span className={`chip${c.on ? " chip-green" : ""}`}>{c.on ? "aktywny" : c.info}</span>
            {c.on && <span className="muted" style={{ fontSize: 13, color: "#6b7280" }}>{c.info}</span>}
          </div>
        ))}
      </div>

      <div className="box">
        <h2>Skrzynka</h2>
        {items.length === 0 ? (
          <div className="empty">Skrzynka jest pusta. Wyślij formularz albo zadaj pytanie czatowi na stronie.</div>
        ) : (
          <ul className="inbox">
            {items.map((it) => (
              <li key={it.id}>
                <span className={`chip ${it.kind === "Formularz" ? "chip-blue" : "chip-amber"}`}>{it.kind}</span>
                <div>
                  <span className="who">{it.who}</span>
                  <p>{it.text}</p>
                </div>
                <span className="muted" style={{ fontSize: 13, color: "#6b7280" }}>
                  {formatDate(new Date(it.at))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="box">
        <h2>Podłącz pocztę</h2>
        <p className="hint">Po zakupie podłączysz firmową skrzynkę. Maile od klientów pojawią się w tej samej skrzynce co leady i odpowiesz na nie z panelu.</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
          <button className="btn-o" type="button" disabled>
            Połącz z Gmail
          </button>
          <button className="btn-o" type="button" disabled>
            Połącz z Outlook
          </button>
          <button className="btn-o" type="button" disabled>
            Inna poczta (IMAP)
          </button>
        </div>
        <div className="fields" style={{ maxWidth: 420 }}>
          <label>
            Adres skrzynki
            <input disabled placeholder={site.company.email} />
          </label>
        </div>
      </div>
    </>
  );
}

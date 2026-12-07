import { Board, type BoardCard } from "@/components/admin/Board";
import { IcBoard, IcList, IcMail, IcPhone, IcWa } from "@/components/admin/icons";
import { ago, Avatar, OpHead, Tag } from "@/components/admin/parts";
import { siteUrl } from "@/lib/config";
import { isStage, listProspects, STAGES, waNumber, type Prospect } from "@/lib/crm";
import { one, type SearchParams } from "@/lib/page";
import { requireOperator } from "@/lib/panel";
import { planLabel } from "@/lib/stripe";
import { clip, formatDate } from "@/lib/text";

const stageOf = (id: string) => STAGES.find((s) => s.id === id) ?? STAGES[0];

function Contact({ p }: { p: Prospect }) {
  const wa = p.phone && p.consents?.whatsapp ? waNumber(p.phone) : "";
  return (
    <>
      {p.email && (
        <a className="kc-ic" href={`mailto:${p.email}`} title={`E-mail: ${p.email}`} aria-label={`Napisz do ${p.email}`}>
          <IcMail />
        </a>
      )}
      {p.phone && p.consents?.phone && (
        <a className="kc-ic" href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} title={`Telefon: ${p.phone}`} aria-label={`Zadzwoń: ${p.phone}`}>
          <IcPhone />
        </a>
      )}
      {wa && (
        <a className="kc-ic wa" href={`https://wa.me/${wa}`} target="_blank" rel="noopener" title="WhatsApp" aria-label="WhatsApp">
          <IcWa />
        </a>
      )}
    </>
  );
}

/** Karta klienta na tablicy: domena, kto, życzenia, znaczniki i szybki kontakt. Kliknięcie otwiera kartę klienta. */
function ProspectCard({ p }: { p: Prospect }) {
  return (
    <div>
      <div className="kc-top">
        <Avatar seed={p.domain} text={p.domain} />
        <div>
          <a className="kc-main" href={`/admin/klienci/${p.id}`}>
            {p.domain}
          </a>
          <span className="kc-sub">{p.name ? `${p.name}${p.phone ? `, ${p.phone}` : ""}` : p.email || "Nie zostawił kontaktu"}</span>
        </div>
      </div>
      {p.wishes && <p className="kc-text">„{clip(p.wishes, 140)}”</p>}
      {p.note && <p className="kc-memo">{clip(p.note, 120)}</p>}
      {(p.manual || p.site?.plan || p.openOrders > 0 || p.consents?.portfolio) && (
        <div className="kc-tags">
          {p.openOrders > 0 && <Tag color="234 88 12">{p.openOrders === 1 ? "1 pytanie" : `${p.openOrders} pytania`}</Tag>}
          {p.site?.plan && <Tag color="5 150 105">{planLabel(p.site.plan)}</Tag>}
          {p.consents?.portfolio && <Tag color="37 99 235">zgoda na realizacje</Tag>}
          {p.manual && (
            <span className="op-chip" title={`Z danych wychodzi: ${stageOf(p.auto).label}`}>
              ustawione ręcznie
            </span>
          )}
        </div>
      )}
      <div className="kc-foot">
        <span title={formatDate(new Date(p.lastAt))}>{ago(p.lastAt)}</span>
        <Contact p={p} />
      </div>
    </div>
  );
}

/** CRM operatora: wszyscy, którzy sprawdzili stronę, na tablicy etapów od analizy do zakupu (albo jako lista). */
export default async function AdminKlienci({ searchParams }: { searchParams: SearchParams }) {
  await requireOperator();
  const sp = await searchParams;
  const view = one(sp.widok) === "lista" ? "lista" : "tablica";
  const filter = one(sp.etap) ?? "";
  const q = (one(sp.q) ?? "").trim().toLowerCase();
  const all = await listProspects();
  const list = all.filter(
    (p) => (!isStage(filter) || p.stage === filter) && (!q || [p.domain, p.email, p.name, p.phone, p.slug ?? ""].some((v) => v.toLowerCase().includes(q))),
  );
  const withContact = list.filter((p) => p.email).length;
  const bought = list.filter((p) => p.stage === "kupil").length;
  const qs = (extra: Record<string, string>) => {
    const u = new URLSearchParams({ ...(q ? { q } : {}), ...(isStage(filter) ? { etap: filter } : {}), ...extra });
    const s = u.toString();
    return `/admin/klienci${s ? `?${s}` : ""}`;
  };

  const cards: BoardCard[] = list.map((p) => ({ id: p.id, col: p.stage, node: <ProspectCard p={p} /> }));

  return (
    <>
      <OpHead
        title="Klienci"
        desc="Każdy, kto sprawdził stronę. Etap liczy się sam z tego, co klient zrobił. Przeciągnij kartę, żeby zmienić etap ręcznie, kliknij, żeby otworzyć kartę klienta."
      >
        <nav className="op-seg" aria-label="Widok">
          <a href={qs({})} aria-current={view === "tablica" ? "page" : undefined}>
            <IcBoard /> Tablica
          </a>
          <a href={qs({ widok: "lista" })} aria-current={view === "lista" ? "page" : undefined}>
            <IcList /> Lista
          </a>
        </nav>
      </OpHead>

      {one(sp.zapisano) && (
        <p className="op-msg op-msg-ok" role="status">
          Zapisano.
        </p>
      )}

      <div className="op-sum">
        <span>
          Klientów: <b>{list.length}</b>
        </span>
        <span>
          Z kontaktem: <b>{withContact}</b>
        </span>
        <span>
          Kupiło: <b>{bought}</b>
        </span>
        {q && (
          <span>
            Szukasz: <b>{q}</b> <a href="/admin/klienci">wyczyść</a>
          </span>
        )}
        {isStage(filter) && (
          <span>
            Etap: <b>{stageOf(filter).label}</b> <a href={q ? `/admin/klienci?q=${encodeURIComponent(q)}` : "/admin/klienci"}>wszystkie</a>
          </span>
        )}
      </div>

      {view === "tablica" ? (
        <Board cols={STAGES.map((s) => ({ id: s.id, label: s.label, hint: s.hint, color: s.color }))} cards={cards} endpoint="/api/admin/klient" field="etap" empty="Brak klientów" />
      ) : (
        <div className="op-card op-flush">
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Firma</th>
                  <th>Kontakt</th>
                  <th>Etap</th>
                  <th>Strona</th>
                  <th>Ostatnio</th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => {
                  const st = stageOf(p.stage);
                  return (
                    <tr key={p.id} id={`k-${p.id}`}>
                      <td>
                        <div className="kc-top">
                          <Avatar seed={p.domain} text={p.domain} />
                          <div>
                            <a href={`/admin/klienci/${p.id}`}>
                              <b>{p.domain}</b>
                            </a>
                            {p.wishes && <span className="kc-sub">„{clip(p.wishes, 80)}”</span>}
                          </div>
                        </div>
                      </td>
                      <td>
                        {p.email ? (
                          <>
                            <b>{p.name || "-"}</b>
                            <div className="ui-small">{p.email}</div>
                            {p.phone && <div className="ui-small">{p.phone}</div>}
                          </>
                        ) : (
                          <span className="ui-muted">nie zostawił</span>
                        )}
                      </td>
                      <td>
                        <Tag color={st.color} title={st.hint}>
                          {st.label}
                        </Tag>
                        {p.manual && <div className="ui-small">ręcznie</div>}
                      </td>
                      <td className="ui-small">
                        {p.slug ? (
                          <>
                            <a href={siteUrl("", p.slug)}>Strona</a> · <a href={`${siteUrl("", p.slug)}/panel`}>Panel</a>
                            {p.site?.plan && <div>{planLabel(p.site.plan)}</div>}
                          </>
                        ) : (
                          <span className="ui-muted">brak</span>
                        )}
                      </td>
                      <td className="ui-small" title={formatDate(new Date(p.lastAt))}>
                        {ago(p.lastAt)}
                      </td>
                    </tr>
                  );
                })}
                {!list.length && (
                  <tr>
                    <td colSpan={5} className="ui-muted">
                      {all.length ? "Nikogo nie znaleziono." : "Jeszcze nikt nie sprawdzał strony."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {view === "tablica" && !all.length && <p className="op-empty">Jeszcze nikt nie sprawdzał strony. Karty pojawią się tutaj po pierwszej analizie.</p>}
    </>
  );
}

import { notFound } from "next/navigation";
import { IcBolt, IcCard, IcChat, IcCheck, IcExt, IcGlobe, IcMail, IcPhone, IcScan, IcWa } from "@/components/admin/icons";
import { ago, Avatar, OpHead, Tag } from "@/components/admin/parts";
import { siteUrl } from "@/lib/config";
import { getProspect, STAGES, waNumber } from "@/lib/crm";
import { one, type SearchParams } from "@/lib/page";
import { requireOperator } from "@/lib/panel";
import { planLabel } from "@/lib/stripe";
import { getAnalysis, listPayments, ORDER_KINDS, ORDER_STATUSES } from "@/lib/store";
import { formatDate } from "@/lib/text";

type Ev = { at: number; color: string; icon: React.ReactNode; title: React.ReactNode; text?: string };

const stageOf = (id: string) => STAGES.find((s) => s.id === id) ?? STAGES[0];
const zl = (grosze: number) => `${(grosze / 100).toLocaleString("pl-PL")} zł`;

/** Karta klienta: kontakt i zgody, etap i notatka, historia (analiza, strona, wiadomości, płatności). */
export default async function KlientKarta({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  await requireOperator();
  const { id } = await params;
  const sp = await searchParams;
  const [p, a] = await Promise.all([getProspect(id), getAnalysis(id)]);
  if (!p || !a) notFound();
  const payments = p.slug ? await listPayments(p.slug) : [];
  const st = stageOf(p.stage);
  const wa = p.phone && p.consents?.whatsapp ? waNumber(p.phone) : "";
  const site = p.slug ? siteUrl("", p.slug) : null;
  const shots = a.contact?.shots ?? [];
  const kind = (k: string) => ORDER_KINDS.find((x) => x.id === k)?.label ?? k;
  const status = (s?: string) => ORDER_STATUSES.find((x) => x.id === (s ?? "nowe"))?.label ?? "Nowe";

  const ev: Ev[] = [{ at: a.createdAt, color: "100 116 139", icon: <IcScan />, title: <>Sprawdził stronę {a.domain}</>, text: a.branza ? `Branża: ${a.branza}` : undefined }];
  if (a.contact) {
    ev.push({
      at: a.contact.consents?.at ?? a.createdAt,
      color: "245 158 11",
      icon: <IcMail />,
      title: <>Zostawił kontakt: {a.contact.name || a.contact.email}</>,
      text: a.contact.wishes || undefined,
    });
    if (a.contact.confirmedAt) ev.push({ at: a.contact.confirmedAt, color: "16 185 129", icon: <IcCheck />, title: "Potwierdził e-mail kodem" });
  }
  if (a.gen.startedAt) ev.push({ at: a.gen.startedAt, color: "6 182 212", icon: <IcBolt />, title: "Zaczęliśmy robić stronę" });
  if (a.gen.finishedAt && a.gen.status === "gotowa")
    ev.push({ at: a.gen.finishedAt, color: "37 99 235", icon: <IcGlobe />, title: <>Strona gotowa {a.gen.ai ? "(treść od AI)" : "(z szablonu)"}</> });
  if (a.gen.finishedAt && a.gen.status === "blad")
    ev.push({ at: a.gen.finishedAt, color: "239 68 68", icon: <IcBolt />, title: "Błąd przy robieniu strony", text: a.gen.error ?? undefined });
  for (const o of p.orders) {
    ev.push({
      at: o.createdAt,
      color: o.kind === "kupuje" ? "16 185 129" : o.kind === "rezygnacja" ? "148 163 184" : "234 88 12",
      icon: <IcChat />,
      title: (
        <>
          {kind(o.kind)} <span className="op-chip">{status(o.status)}</span>
        </>
      ),
      text: o.message || undefined,
    });
  }
  for (const pay of payments) {
    ev.push({
      at: pay.paidAt ?? pay.createdAt,
      color: pay.status === "oplacona" ? "5 150 105" : "245 158 11",
      icon: <IcCard />,
      title: (
        <>
          Płatność {zl(pay.amount)}: {pay.status === "oplacona" ? "opłacona" : pay.status === "oczekuje" ? "czeka" : "anulowana"}
          {pay.simulated ? " (testowa)" : ""}
        </>
      ),
    });
  }
  ev.sort((x, y) => y.at - x.at);

  const mob = a.report?.speed.mobile;
  const bad = a.report?.findings.filter((f) => f.level === "zle").length ?? 0;

  return (
    <>
      <OpHead
        back={{ href: "/admin/klienci", label: "Klienci" }}
        title={
          <>
            <Avatar seed={p.domain} text={p.domain} size="lg" />
            {p.domain}
            <Tag color={st.color} title={st.hint}>
              {st.label}
            </Tag>
          </>
        }
        desc={`${p.name || "Bez imienia"}${p.email ? ` · ${p.email}` : ""}${p.phone ? ` · ${p.phone}` : ""} · ostatnia aktywność ${ago(p.lastAt)}`}
      >
        <div className="op-acts">
          {p.phone && p.consents?.phone && (
            <a className="op-btn-o" href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}>
              <IcPhone /> Zadzwoń
            </a>
          )}
          {wa && (
            <a className="op-btn-o" href={`https://wa.me/${wa}`} target="_blank" rel="noopener">
              <IcWa /> WhatsApp
            </a>
          )}
          {p.email && (
            <a className="op-btn-o" href={`mailto:${p.email}?subject=${encodeURIComponent(`Twoja nowa strona ${p.domain}`)}`}>
              <IcMail /> E-mail
            </a>
          )}
          {site && (
            <a className="op-btn" href={`${site}/panel`}>
              <IcExt /> Panel klienta
            </a>
          )}
        </div>
      </OpHead>

      {one(sp.zapisano) && (
        <p className="op-msg op-msg-ok" role="status">
          Zapisano etap i notatkę.
        </p>
      )}

      <div className="op-g-main">
        <div>
          <section className="op-card">
            <div className="op-card-h">
              <h2>Etap i notatka</h2>
              <span className="ui-small">{p.manual ? `Ustawione ręcznie. Z danych wychodzi: ${stageOf(p.auto).label}.` : "Etap liczony z tego, co klient zrobił."}</span>
            </div>
            <form action="/api/admin/klient" method="post">
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="back" value={`/admin/klienci/${p.id}`} />
              <label className="op-field">
                <span>Etap</span>
                <select name="etap" defaultValue={p.manual ? p.stage : ""}>
                  <option value="">Automatycznie (z danych): {stageOf(p.auto).label}</option>
                  {STAGES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="op-field">
                <span>Notatka</span>
                <textarea name="note" defaultValue={p.note} maxLength={2000} placeholder="Np. dzwonić po 16, chce zobaczyć cennik abonamentu" />
              </label>
              <button className="op-btn" type="submit">
                Zapisz
              </button>
            </form>
          </section>

          <section className="op-card">
            <div className="op-card-h">
              <h2>Historia</h2>
              {p.orders.length > 0 && p.slug && <a href={`/admin/pytania?strona=${p.slug}`}>Wiadomości ({p.orders.length})</a>}
            </div>
            <ol className="op-tl">
              {ev.map((e, i) => (
                <li key={i}>
                  <span className="op-tl-dot" style={{ "--tc": e.color } as React.CSSProperties}>
                    {e.icon}
                  </span>
                  <div className="op-tl-t">
                    <b>{e.title}</b>
                    <small>{formatDate(new Date(e.at))}</small>
                    {e.text && <p>{e.text}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div>
          <section className="op-card">
            <div className="op-card-h">
              <h2>Kontakt i zgody</h2>
            </div>
            {p.email ? (
              <dl className="op-dl">
                <dt>Imię</dt>
                <dd>{p.name || "-"}</dd>
                <dt>E-mail</dt>
                <dd>
                  <a href={`mailto:${p.email}`}>{p.email}</a>
                </dd>
                <dt>Telefon</dt>
                <dd>{p.phone || "-"}</dd>
                <dt>Zgody</dt>
                <dd style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                  <span className="op-chip on">E-mail</span>
                  <span className={`op-chip ${p.consents?.phone ? "on" : "off"}`}>Telefon</span>
                  <span className={`op-chip ${p.consents?.whatsapp ? "on" : "off"}`}>WhatsApp</span>
                  <span className={`op-chip ${p.consents?.portfolio ? "on" : "off"}`}>Realizacje</span>
                </dd>
                {p.consents && (
                  <>
                    <dt>Zgody z dnia</dt>
                    <dd>{formatDate(new Date(p.consents.at))}</dd>
                  </>
                )}
              </dl>
            ) : (
              <p className="ui-muted">Sprawdził stronę, ale nie zostawił kontaktu.</p>
            )}
          </section>

          {shots.length > 0 && (
            <section className="op-card">
              <div className="op-card-h">
                <h2>Strony, które mu się podobają</h2>
                <span className="ui-small">{shots.length} z formularza</span>
              </div>
              <ul className="op-shots">
                {shots.map((id, i) => (
                  <li key={id}>
                    <a href={`/api/wzory/${id}`} target="_blank" rel="noopener" title="Otwórz w pełnym rozmiarze">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/api/wzory/${id}`} alt={`Zrzut ${i + 1}`} loading="lazy" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="op-card">
            <div className="op-card-h">
              <h2>Nowa strona</h2>
              {site && (
                <a href={site} target="_blank" rel="noopener">
                  Otwórz
                </a>
              )}
            </div>
            {p.slug ? (
              <dl className="op-dl">
                <dt>Adres</dt>
                <dd>
                  <a href={site!}>{p.slug}</a>
                </dd>
                <dt>Treść</dt>
                <dd>{a.gen.ai ? "napisana przez AI" : "z szablonu"}</dd>
                <dt>Pakiet</dt>
                <dd>{p.site?.plan ? planLabel(p.site.plan) : "jeszcze nie kupił"}</dd>
                {p.site?.paidAt && (
                  <>
                    <dt>Opłacona</dt>
                    <dd>{formatDate(new Date(p.site.paidAt))}</dd>
                  </>
                )}
                {p.site?.notes && (
                  <>
                    <dt>Uwagi generatora</dt>
                    <dd className="ui-small">{p.site.notes}</dd>
                  </>
                )}
              </dl>
            ) : null}
            {p.slug && p.site?.completeness && (
              <div style={{ marginTop: 14 }}>
                <h3 className="ui-small" style={{ margin: "0 0 6px", fontWeight: 700 }}>
                  Kompletność względem starej strony: {p.site.completeness.ok ? "wszystko przeniesione" : "są braki, sprawdź"}
                </h3>
                <table className="ui-table ui-small">
                  <thead>
                    <tr>
                      <th>Co</th>
                      <th>Stara strona</th>
                      <th>Nowa strona</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {p.site.completeness.items.map((i) => (
                      <tr key={i.label}>
                        <td>
                          {i.label}
                          {i.missing.length > 0 && (
                            <details>
                              <summary>Brakuje ({i.missing.length})</summary>
                              <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
                                {i.missing.map((m) => (
                                  <li key={m}>{m}</li>
                                ))}
                              </ul>
                            </details>
                          )}
                        </td>
                        <td>{i.before}</td>
                        <td>{i.after}</td>
                        <td style={{ color: i.ok ? "#067647" : "#b42318" }}>{i.ok ? "ok" : "brak"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {p.slug ? null : (
              <p className="ui-muted">
                {a.gen.status === "blad" ? `Nie udało się: ${a.gen.error ?? "błąd"}` : a.gen.status === "brak" ? "Strona jeszcze nie powstała." : "Strona w trakcie."}
              </p>
            )}
          </section>

          <section className="op-card">
            <div className="op-card-h">
              <h2>Analiza obecnej strony</h2>
              <a href={`/analiza/${a.id}`}>Raport</a>
            </div>
            {a.report ? (
              <>
                <div className="op-scores">
                  <div>
                    <b>{mob?.performance ?? "-"}</b>
                    <span>szybkość</span>
                  </div>
                  <div>
                    <b>{mob?.seo ?? "-"}</b>
                    <span>SEO</span>
                  </div>
                  <div>
                    <b>{mob?.accessibility ?? "-"}</b>
                    <span>dostępność</span>
                  </div>
                  <div>
                    <b>{bad}</b>
                    <span>problemy</span>
                  </div>
                </div>
                <p className="ui-small" style={{ marginTop: 10 }}>
                  Pomiar na telefonie, {formatDate(new Date(a.report.checkedAt))}. <a href={a.url}>{a.url}</a>
                </p>
              </>
            ) : (
              <p className="ui-muted">{a.status === "blad" ? `Analiza nie wyszła: ${a.error ?? "błąd"}` : "Analiza w toku."}</p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

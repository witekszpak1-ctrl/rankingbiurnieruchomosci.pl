import { areaText, DEALS, KINDS, LISTING_STATUSES, listingPath, listListings, MAX_PHOTOS, priceText, kindLabel, dealLabel } from "@/lib/oferty";
import { one, type SearchParams } from "@/lib/page";
import { panelCtx } from "@/lib/panel";

export const dynamic = "force-dynamic";

const INFO: Record<string, (sp: Record<string, string | null>) => { ok: boolean; text: string }> = {
  dodano: () => ({ ok: true, text: "Oferta dodana i widoczna na stronie." }),
  zapisano: () => ({ ok: true, text: "Zapisano." }),
  usunieto: () => ({ ok: true, text: "Oferta usunięta." }),
  import: (sp) => ({
    ok: sp.bledy === "0",
    text: `Zaimportowano ofert: ${sp.ok ?? 0}.${sp.bledy && sp.bledy !== "0" ? ` Nie udało się: ${sp.bledy}${sp.powod ? ` (${sp.powod})` : ""}.` : ""}`,
  }),
  "brak-linkow": () => ({ ok: false, text: "Wklej przynajmniej jeden link do ogłoszenia." }),
  "zly-plik": () => ({ ok: false, text: "Nie udało się odczytać pliku. Potrzebny plik CSV z nagłówkami w pierwszym wierszu (np. tytuł; cena; metraż; miejscowość; opis; zdjęcia)." }),
  limit: () => ({ ok: false, text: "Osiągnięto limit ofert na stronie." }),
  demo: () => ({ ok: false, text: "To wersja demo, tu oferty się nie zapisują. Na Twojej stronie wszystko działa." }),
};

/** Oferty biura: lista, dodawanie i edycja ze zdjęciami, import z portali i z pliku. */
export default async function PanelOferty({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SearchParams }) {
  const { site, base, panel, entry } = await panelCtx(params);
  const sp = await searchParams;
  const items = await listListings(site.slug);
  const editId = one(sp.edytuj);
  const nowa = one(sp.nowa) === "1";
  const edit = editId ? items.find((l) => l.id === editId) ?? null : null;
  const info = one(sp.info);
  const msg = info && INFO[info] ? INFO[info](Object.fromEntries(["ok", "bledy", "powod"].map((k) => [k, one(sp[k])]))) : null;
  const back = `${panel}/oferty${edit ? `?edytuj=${edit.id}` : ""}`;
  const showForm = Boolean(edit) || nowa;

  return (
    <>
      <h1>Oferty</h1>
      <p className="desc">
        Oferty pokazują się na stronie w zakładce Oferty, każda z własną podstroną ze zdjęciami i formularzem kontaktu. Najnowsze trafiają też na stronę główną. Możesz je dodać ręcznie
        albo zaimportować z portali i z pliku.
      </p>
      {msg && (
        <div className={msg.ok ? "ok" : "err"} role="status" style={{ marginBottom: 14 }}>
          {msg.text}
        </div>
      )}

      <div className="tiles" style={{ marginBottom: 18 }}>
        <div className="tile">
          <div className="v">{items.filter((l) => l.status === "aktywna").length}</div>
          <div className="l">na stronie</div>
        </div>
        <div className="tile">
          <div className="v">{items.filter((l) => l.status === "sprzedana").length}</div>
          <div className="l">sprzedane / wynajęte</div>
        </div>
        <div className="tile">
          <div className="v">{items.filter((l) => l.status === "ukryta").length}</div>
          <div className="l">ukryte</div>
        </div>
      </div>

      {showForm ? (
        <form className="box" action="/api/oferty" method="post" encType="multipart/form-data" id="formularz">
          <input type="hidden" name="slug" value={site.slug} />
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="action" value="zapisz" />
          {edit && <input type="hidden" name="id" value={edit.id} />}
          <h2>{edit ? "Edycja oferty" : "Nowa oferta"}</h2>
          <div className="of-grid">
            <label className="of-wide">
              <span>Tytuł</span>
              <input name="title" required maxLength={140} defaultValue={edit?.title} placeholder="np. 3 pokoje z balkonem, Śródmieście" />
            </label>
            <label>
              <span>Rodzaj</span>
              <select name="kind" defaultValue={edit?.kind ?? "mieszkanie"}>
                {KINDS.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Transakcja</span>
              <select name="deal" defaultValue={edit?.deal ?? "sprzedaz"}>
                {DEALS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Cena (zł)</span>
              <input name="price" inputMode="numeric" defaultValue={edit?.price ?? ""} placeholder="np. 650000" />
            </label>
            <label>
              <span>Metraż (m²)</span>
              <input name="area" inputMode="decimal" defaultValue={edit?.area ?? ""} placeholder="np. 54,5" />
            </label>
            <label>
              <span>Pokoje</span>
              <input name="rooms" inputMode="numeric" defaultValue={edit?.rooms ?? ""} />
            </label>
            <label>
              <span>Status</span>
              <select name="status" defaultValue={edit?.status ?? "aktywna"}>
                {LISTING_STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="of-wide">
              <span>Lokalizacja</span>
              <input name="place" maxLength={160} defaultValue={edit?.place} placeholder="Miasto, dzielnica, ulica" />
            </label>
            <label className="of-wide">
              <span>Opis</span>
              <textarea name="description" rows={8} maxLength={8000} defaultValue={edit?.description} />
            </label>
          </div>
          {edit && edit.photos.length > 0 && (
            <>
              <p className="hint" style={{ marginTop: 14 }}>
                Zdjęcia (odznacz, żeby usunąć):
              </p>
              <div className="of-photos">
                {edit.photos.map((p) => (
                  <label key={p} className="of-photo">
                    <input type="checkbox" name="photo" value={p} defaultChecked />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p} alt="" loading="lazy" />
                  </label>
                ))}
              </div>
            </>
          )}
          <div className="of-grid" style={{ marginTop: 12 }}>
            <label>
              <span>Dodaj zdjęcia z komputera lub telefonu (JPG, PNG, WEBP, do {MAX_PHOTOS})</span>
              <input type="file" name="files" accept="image/jpeg,image/png,image/webp" multiple />
            </label>
            <label>
              <span>albo wklej adresy zdjęć (każdy w nowej linii)</span>
              <textarea name="photoUrls" rows={2} placeholder="https://..." />
            </label>
          </div>
          <p style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
            <button className="btn-p" type="submit" disabled={entry.demo}>
              {edit ? "Zapisz zmiany" : "Dodaj ofertę"}
            </button>
            <a className="btn-o" href={`${panel}/oferty`}>
              Zamknij
            </a>
            {edit && (
              <a className="btn-o" href={`${base}/oferty/${listingPath(edit)}`} target="_blank" rel="noopener">
                Zobacz na stronie
              </a>
            )}
          </p>
        </form>
      ) : (
        <p style={{ margin: "0 0 18px" }}>
          <a className="btn-p" href={`${panel}/oferty?nowa=1#formularz`}>
            Dodaj ofertę
          </a>
        </p>
      )}

      <div className="box">
        <h2>Twoje oferty ({items.length})</h2>
        {items.length ? (
          <table className="tbl">
            <thead>
              <tr>
                <th />
                <th>Oferta</th>
                <th>Cena</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((l) => (
                <tr key={l.id}>
                  <td style={{ width: 72 }}>
                    {l.photos[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={l.photos[0]} alt="" loading="lazy" style={{ width: 64, height: 48, objectFit: "cover", borderRadius: 6 }} />
                    ) : (
                      <span className="muted">brak zdjęcia</span>
                    )}
                  </td>
                  <td>
                    <b>{l.title}</b>
                    <div className="muted">
                      {[kindLabel(l.kind), dealLabel(l.deal), areaText(l), l.rooms ? `${l.rooms} pok.` : "", l.place].filter(Boolean).join(" · ")}
                      {l.source !== "panel" && " · z importu"}
                    </div>
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>{priceText(l)}</td>
                  <td>
                    <form action="/api/oferty" method="post" style={{ display: "flex", gap: 6 }}>
                      <input type="hidden" name="slug" value={site.slug} />
                      <input type="hidden" name="back" value={`${panel}/oferty`} />
                      <input type="hidden" name="action" value="status" />
                      <input type="hidden" name="id" value={l.id} />
                      <select name="status" defaultValue={l.status} aria-label="Status oferty">
                        {LISTING_STATUSES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                      <button className="btn-o" type="submit" disabled={entry.demo}>
                        Zmień
                      </button>
                    </form>
                  </td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    <a className="btn-o" href={`${panel}/oferty?edytuj=${l.id}#formularz`}>
                      Edytuj
                    </a>{" "}
                    <a className="btn-o" href={`${base}/oferty/${listingPath(l)}`} target="_blank" rel="noopener">
                      Podgląd
                    </a>{" "}
                    <form action="/api/oferty" method="post" style={{ display: "inline" }}>
                      <input type="hidden" name="slug" value={site.slug} />
                      <input type="hidden" name="back" value={`${panel}/oferty`} />
                      <input type="hidden" name="id" value={l.id} />
                      <button className="btn-o" type="submit" name="action" value="usun" disabled={entry.demo}>
                        Usuń
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="muted">Nie masz jeszcze ofert. Na stronie widać przykładowe, dopóki nie dodasz własnych.</p>
        )}
      </div>

      <div className="box">
        <h2>Import z portali</h2>
        <p className="hint">
          Wklej linki do swoich ogłoszeń (Otodom, OLX, Morizon, Gratka, Nieruchomości-online albo Twoja stara strona), po jednym w linii, najwyżej 20 naraz. Pobierzemy tytuł, cenę,
          metraż, opis i zdjęcia. Ten sam link drugi raz zaktualizuje ofertę zamiast ją dublować. Jeśli portal zablokuje pobieranie, użyj importu z pliku.
        </p>
        <form action="/api/oferty" method="post">
          <input type="hidden" name="slug" value={site.slug} />
          <input type="hidden" name="back" value={`${panel}/oferty`} />
          <textarea name="links" rows={4} style={{ width: "100%" }} placeholder={"https://www.otodom.pl/pl/oferta/...\nhttps://www.olx.pl/d/oferta/..."} />
          <p style={{ marginTop: 10 }}>
            <button className="btn-p" type="submit" name="action" value="import-linki" disabled={entry.demo}>
              Importuj z linków
            </button>
          </p>
        </form>
      </div>

      <div className="box">
        <h2>Import z pliku</h2>
        <p className="hint">
          Plik CSV z programu do ofert albo z Excela (Zapisz jako CSV). W pierwszym wierszu nazwy kolumn, np.: tytuł; cena; metraż; pokoje; miejscowość; opis; zdjęcia; link. W kolumnie
          zdjęcia adresy https oddzielone spacją.
        </p>
        <form action="/api/oferty" method="post" encType="multipart/form-data" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <input type="hidden" name="slug" value={site.slug} />
          <input type="hidden" name="back" value={`${panel}/oferty`} />
          <input type="file" name="plik" accept=".csv,text/csv,text/plain" required />
          <button className="btn-p" type="submit" name="action" value="import-csv" disabled={entry.demo}>
            Importuj plik
          </button>
        </form>
      </div>
    </>
  );
}

import { buildKnowledge, search, type Chunk } from "@/lib/knowledge";
import { one, type SearchParams } from "@/lib/page";
import { panelCtx } from "@/lib/panel";
import { listFiles } from "@/lib/store";
import { clip, formatDate } from "@/lib/text";

const MSG: Record<string, { ok: boolean; text: string }> = {
  dodany: { ok: true, text: "Plik dodany do bazy wiedzy." },
  usuniety: { ok: true, text: "Plik usunięty." },
  brak: { ok: false, text: "Wybierz plik do wgrania." },
  rozmiar: { ok: false, text: "Plik jest za duży (limit 2 MB)." },
  za_duzo: { ok: false, text: "Osiągnięto limit plików w wersji demo." },
  limit: { ok: false, text: "Za dużo operacji w krótkim czasie. Spróbuj za kilka minut." },
};

const SOURCE_LABEL: Record<Chunk["source"], string> = { strona: "Strona", blog: "Blog", plik: "Pliki" };

function kb(n: number) {
  return n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export default async function Wiedza({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SearchParams }) {
  const { site, base, panel, guest } = await panelCtx(params);
  const sp = await searchParams;
  const files = guest ? [] : await listFiles(site.slug);
  const chunks = buildKnowledge(site, base, files);
  const q = (one(sp.q) ?? "").slice(0, 200);
  const results = q ? search(chunks, q, 6) : [];
  const msg = MSG[one(sp.plik) ?? ""];
  const bySource = (s: Chunk["source"]) => chunks.filter((c) => c.source === s);

  return (
    <>
      <h1>Baza wiedzy i pliki</h1>
      <p className="desc">
        Z tej bazy korzysta czat na stronie i asystent w panelu. Na start zawiera treść strony i artykuły. Dodaj cennik, opis usług, regulamin albo listę często zadawanych pytań,
        a czat zacznie na nie odpowiadać.
      </p>

      <div className="tiles">
        {(["strona", "blog", "plik"] as const).map((s) => (
          <div className="tile" key={s}>
            <div className="v">{bySource(s).length}</div>
            <div className="l">Fragmenty: {SOURCE_LABEL[s].toLowerCase()}</div>
          </div>
        ))}
        <div className="tile">
          <div className="v">{files.length}</div>
          <div className="l">Wgrane pliki</div>
        </div>
      </div>

      {msg && (
        <div className={msg.ok ? "ok" : "err"} role="status" style={{ marginBottom: 14 }}>
          {msg.text}
        </div>
      )}

      <div className="grid2">
        <div className="box">
          <h2>Dodaj plik</h2>
          <p className="hint">Czytamy pliki tekstowe: TXT, MD, CSV, HTML. PDF i DOCX zapiszemy, a odczyt ich treści dojdzie w kolejnym etapie. Limit 2 MB.</p>
          <form className="fields" action="/api/pliki" method="post" encType="multipart/form-data">
            <input type="hidden" name="slug" value={site.slug} />
            <input type="hidden" name="back" value={`${panel}/wiedza`} />
            <input type="hidden" name="action" value="dodaj" />
            <label>
              Plik
              <input type="file" name="file" accept=".txt,.md,.csv,.html,.htm,.json,.pdf,.docx" required />
            </label>
            <div>
              <button className="btn-p" type="submit">
                Wgraj do bazy wiedzy
              </button>
            </div>
          </form>
        </div>

        <div className="box">
          <h2>Sprawdź, co znajdzie czat</h2>
          <p className="hint">Wpisz pytanie klienta, zobaczysz fragmenty, na których oprze się odpowiedź.</p>
          <form className="inline-form" method="get">
            <label className="sr-only" htmlFor="kb-q">
              Pytanie
            </label>
            <input id="kb-q" name="q" defaultValue={q} placeholder="Np. ile kosztuje wycena" style={{ flex: 1, minWidth: 180 }} />
            <button className="btn-p" type="submit">
              Szukaj
            </button>
          </form>
          {q && (
            <div style={{ marginTop: 12 }}>
              {results.length === 0 ? (
                <div className="empty">Nic nie pasuje. Warto dodać plik z tą informacją.</div>
              ) : (
                results.map((r) => (
                  <div className="kb-chunk" key={r.chunk.id}>
                    <b>
                      {r.chunk.title} <span className="chip">{SOURCE_LABEL[r.chunk.source]}</span>
                    </b>
                    <p>{clip(r.chunk.text, 220)}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <div className="box">
        <h2>Wgrane pliki</h2>
        {files.length === 0 ? (
          <div className="empty">Brak plików.</div>
        ) : (
          <table className="tbl">
            <tbody>
              {files.map((f) => (
                <tr key={f.id}>
                  <td>
                    <b>{f.name}</b>
                    <div className="muted">
                      {kb(f.size)} · {formatDate(new Date(f.createdAt))}
                    </div>
                  </td>
                  <td>{f.text ? <span className="chip chip-green">w bazie wiedzy</span> : <span className="chip chip-amber">zapisany, odczyt wkrótce</span>}</td>
                  <td style={{ textAlign: "right" }}>
                    <form action="/api/pliki" method="post">
                      <input type="hidden" name="slug" value={site.slug} />
                      <input type="hidden" name="back" value={`${panel}/wiedza`} />
                      <input type="hidden" name="action" value="usun" />
                      <input type="hidden" name="id" value={f.id} />
                      <button className="btn-o" type="submit">
                        Usuń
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
        <h2>Wszystkie fragmenty ({chunks.length})</h2>
        {(["strona", "blog", "plik"] as const).map((s) =>
          bySource(s).length ? (
            <details key={s} style={{ marginBottom: 10 }}>
              <summary>
                {SOURCE_LABEL[s]} ({bySource(s).length})
              </summary>
              {bySource(s).map((c) => (
                <div className="kb-chunk" key={c.id}>
                  <b>{c.title}</b>
                  <p>{clip(c.text, 260)}</p>
                </div>
              ))}
            </details>
          ) : null,
        )}
      </div>
    </>
  );
}

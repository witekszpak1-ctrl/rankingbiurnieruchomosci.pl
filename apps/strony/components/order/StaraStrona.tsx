import type { OldSite, Ring } from "@/lib/stara-strona";

const KOLOR = { zle: "#dc2626", uwaga: "#d97706", ok: "#16a34a" } as const;

/**
 * Panel "Zamów tę stronę": krótka, wyraźna karta analizy starej strony - duże kółka ocen, werdykt jednym zdaniem,
 * link do pełnego raportu (Witek 9.12.2026: "te kółka takie wyraźne, mniej tekstu, od razu że jest słaba i na dole oferta").
 * To samo w demach: scripts/demo-wspolne/zamow.py.
 */
function Kolka({ rings }: { rings: Ring[] }) {
  return (
    <div className="fso-rings">
      {rings.map((r) => (
        <div className="fso-ring" key={r.label}>
          <i style={{ ["--p" as string]: Math.max(4, Math.min(100, r.p)), ["--c" as string]: KOLOR[r.level] }}>
            <b className={r.text.length > 3 ? "w" : undefined}>{r.text}</b>
          </i>
          <span>{r.label}</span>
        </div>
      ))}
    </div>
  );
}

export function StaraStrona({ old }: { old: OldSite }) {
  return (
    <div className="fso fso2">
      <div className="fso-top">
        {old.shotUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={old.shotUrl} alt={`Zrzut obecnej strony ${old.domain}`} loading="lazy" width={96} height={64} />
        )}
        <span>
          <small>Twoja obecna strona</small>
          <b>{old.domain}</b>
        </span>
        <em>{old.grade}</em>
      </div>
      <Kolka rings={old.rings} />
      <p className="fso-v">{old.verdict}</p>
      {old.neu && (
        <div className="fso-neu">
          <div className="fso-top">
            <span>
              <small>Twoja nowa strona</small>
              <b>Wyniki z tego samego pomiaru Google</b>
            </span>
            <em>gotowa</em>
          </div>
          <Kolka rings={old.neu} />
        </div>
      )}
    </div>
  );
}

/** Link do pełnego raportu na samym dole panelu (Witek 9.12: klient ma najpierw zobaczyć ofertę, nie uciekać z panelu). */
export function RaportLink({ old }: { old: OldSite }) {
  return (
    <a className="fso-rap" href={old.reportUrl} target="_blank" rel="noopener">
      Pełny raport obecnej strony {old.domain} ↗
    </a>
  );
}

/** Belka na komputerze: krótkie podsumowanie starej strony z linkiem do raportu. */
export function StaraStronaBelka({ old }: { old: OldSite }) {
  return (
    <a className="fzb-r" href={old.reportUrl} target="_blank" rel="noopener" title="Raport Twojej obecnej strony">
      {old.shotUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={old.shotUrl} alt="" width={68} height={46} loading="lazy" />
      )}
      <span className="fzb-r-t">
        <small>Twoja obecna strona</small>
        <b>
          {old.domain}: <i>{old.tag}</i>
        </b>
        <span>
          {old.short} · <u>raport ↗</u>
        </span>
      </span>
    </a>
  );
}

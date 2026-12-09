import type { OldSite } from "@/lib/stara-strona";

/** Panel "Zamów tę stronę": zrzut i najważniejsze parametry starej strony firmy z linkiem do raportu (Witek 9.12.2026). */
export function StaraStrona({ old }: { old: OldSite }) {
  return (
    <div className="fso">
      <p className="fso-k">Twoja obecna strona: {old.domain}</p>
      {old.shotUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={old.shotUrl} alt={`Zrzut obecnej strony ${old.domain}`} loading="lazy" width={640} height={400} />
      )}
      <p>{old.headline}</p>
      <ul>
        {old.params.map((p) => (
          <li className={`l-${p.level}`} key={p.label}>
            <span>{p.label}</span>
            <b>{p.value}</b>
          </li>
        ))}
      </ul>
      <a href={old.reportUrl} target="_blank" rel="noopener">
        Zobacz pełny raport obecnej strony ↗
      </a>
    </div>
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

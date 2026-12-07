import { Gauge } from "../Icons";

/** Pasek u góry strony w podglądzie: przełącza między stroną a panelem admina (demo bez logowania, strona klienta z logowaniem). */
export function DemoBar({ base, active, demo = true, paid = false }: { base: string; active: "strona" | "panel"; demo?: boolean; paid?: boolean }) {
  return (
    <div className="demo-bar">
      <div className="in">
        <span className="tag">
          <span className="dot" aria-hidden />
          {demo ? (
            <>
              Podgląd nowej strony<span className="hide-sm">&nbsp;· wersja demo</span>
            </>
          ) : paid ? (
            <>
              Twoja strona jest opłacona<span className="hide-sm">&nbsp;· do publikacji zostało podłączenie domeny</span>
            </>
          ) : (
            <>
              Podgląd Twojej nowej strony<span className="hide-sm">&nbsp;· widzisz go tylko Ty</span>
            </>
          )}
        </span>
        <nav aria-label="Podgląd">
          <a className="lnk" href={`${base}/`} aria-current={active === "strona" ? "page" : undefined}>
            Strona
          </a>
          <a className="btn-admin" href={`${base}/panel`} aria-current={active === "panel" ? "page" : undefined}>
            <Gauge className="ic" />
            Panel admina
          </a>
        </nav>
      </div>
    </div>
  );
}

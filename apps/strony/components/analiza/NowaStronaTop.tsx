import type { SpeedResult } from "@/lib/analiza/types";
import { PLANS, RATY, totalInstallments } from "@/lib/landing";
import type { NewSpeed } from "@/lib/nowa-szybkosc";
import type { OldSite } from "@/lib/stara-strona";

const zl = (n: number) => `${n.toLocaleString("pl-PL")} zł`;
const sec = (ms: number) => `${(ms / 1000).toLocaleString("pl-PL", { maximumFractionDigits: 1 })} s`;
const tone = (v: number | null | undefined) => (v == null ? "" : v >= 90 ? "ok" : v >= 50 ? "uwaga" : "zle");
const toneMs = (ms: number | null | undefined) => (ms == null ? "" : ms <= 2500 ? "ok" : ms <= 4000 ? "uwaga" : "zle");

type Row = { label: string; old: string; oldT: string; neu: string; neuT: string };

/**
 * Góra raportu, gdy nowa strona firmy jest gotowa (Witek 9.12.2026): zamów i cennik od razu na górze
 * oraz porównanie obecnej strony z nową. Liczby nowej strony tylko z prawdziwego pomiaru Google (lib/nowa-szybkosc.ts).
 */
export function NowaStronaTop({ analysisId, url, panel = true, oldM, oldD, old, neu, measuring, isOwner }: { isOwner: boolean; panel?: boolean; analysisId: string; url: string; oldM: SpeedResult | null; oldD: SpeedResult | null; old: OldSite | null; neu: NewSpeed | undefined; measuring: boolean }) {
  const p0 = PLANS[0];
  const nm = neu?.mobile ?? null;
  const nd = neu?.desktop ?? null;
  const nSeo = nm?.seoPub ?? nd?.seoPub ?? null;
  const pend = measuring || (!neu?.checkedAt && !neu?.error) ? "mierzymy..." : "brak pomiaru";
  const n100 = (v: number | null | undefined) => (v != null ? `${v}/100` : pend);
  const o100 = (v: number | null | undefined) => (v != null ? `${v}/100` : "brak pomiaru");
  const rows: Row[] = [
    { label: "Szybkość na telefonie (Google)", old: o100(oldM?.performance), oldT: tone(oldM?.performance), neu: n100(nm?.performance), neuT: tone(nm?.performance) },
    { label: "Szybkość na komputerze (Google)", old: o100(oldD?.performance), oldT: tone(oldD?.performance), neu: n100(nd?.performance), neuT: tone(nd?.performance) },
    { label: "Czas ładowania na telefonie", old: oldM?.lcpMs != null ? sec(oldM.lcpMs) : "brak pomiaru", oldT: toneMs(oldM?.lcpMs), neu: nm?.lcpMs != null ? sec(nm.lcpMs) : pend, neuT: toneMs(nm?.lcpMs) },
    // Podgląd jest celowo ukryty przed Google (noindex), więc Google obniża mu SEO. Prawdziwy wynik dopiero po publikacji.
    // seoPub: ten sam pomiar SEO bez audytu blokady indeksowania (lib/analiza/pagespeed.ts).
    { label: "SEO (Google)", old: o100(oldM?.seo ?? oldD?.seo), oldT: tone(oldM?.seo ?? oldD?.seo), neu: nSeo != null ? `${nSeo}/100*` : "zmierzymy po publikacji*", neuT: tone(nSeo) },
  ];
  const geo = old?.params.find((x) => x.label.startsWith("Widoczność w AI"));
  if (geo) rows.push({ label: "Widoczność w AI (GEO)", old: geo.value, oldT: geo.level, neu: "przygotowana: llms.txt i dane o firmie", neuT: "ok" });
  const look = old?.params.find((x) => x.label === "Wygląd");
  if (look) rows.push({ label: "Wygląd", old: look.value, oldT: look.level, neu: "nowy, w barwach Twojej marki", neuT: "ok" });
  return (
    <section className="nst ui-sec" id="strona">
      <span className="nst-ai">✦ Przyjazna Google i AI</span>
      <h2>Twoja nowa strona jest już gotowa!</h2>
      {old && <p className="nst-lead">{old.headline}</p>}

      <div className="nst-shots">
        <figure>
          <figcaption>Twoja obecna strona{old ? `: ${old.domain}` : ""}</figcaption>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/stara-strona/zrzut?analiza=${analysisId}`} alt="Zrzut obecnej strony" loading="lazy" width={640} height={400} />
        </figure>
        <figure className="is-new">
          <figcaption>Twoja nowa strona</figcaption>
          {nd?.screenshot ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/stara-strona/zrzut?analiza=${analysisId}&nowa=1`} alt="Zrzut nowej strony" loading="lazy" width={640} height={400} />
          ) : (
            <a className="nst-shot-ph" href={url}>
              Zobacz nową stronę ↗
            </a>
          )}
        </figure>
      </div>

      <table className="nst-cmp">
        <thead>
          <tr>
            <th />
            <th>Obecna strona</th>
            <th>Nowa strona</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td className={`t-${r.oldT}`}>{r.old}</td>
              <td className={`t-${r.neuT}`}>{r.neu}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="nst-src">Wyniki z Google PageSpeed Insights, ten sam pomiar dla obu stron. * Podgląd nowej strony jest ukryty przed Google, dopóki go nie zatwierdzisz, dlatego w SEO nie liczymy punktu za tę blokadę.</p>

      <div className="nst-ceny">
        <a href={`${url}#zamow`}>
          <small>Kup jednorazowo</small>
          <b>{zl(p0.price)}</b>
          <span>Bez dodatkowych opłat miesięcznych</span>
        </a>
        <a href={`${url}#zamow`}>
          <small>Kup na raty</small>
          <b>
            {RATY} × {zl(p0.monthly)}
          </b>
          <span>Po {RATY} miesiącach koniec płatności. Razem {zl(totalInstallments(p0))}</span>
        </a>
      </div>
      <p className="nst-wl">W obu wariantach kupujesz stronę na własność. To nie wynajem ani abonament. Ceny brutto.</p>
      <p className="nst-btns">
        <a className="nst-btn" href={`${url}#zamow`}>
          Chcę tę stronę
        </a>
        <a className="nst-btn-o" href={url}>
          Zobacz nową stronę ↗
        </a>
        {panel && (
          <a className="nst-btn-o" href={`${url}/panel`} title={isOwner ? undefined : "Zalogujesz się kodem z maila"}>
            Panel admina
          </a>
        )}
      </p>
    </section>
  );
}

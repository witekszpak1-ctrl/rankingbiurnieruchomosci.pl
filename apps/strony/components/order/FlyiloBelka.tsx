import { PLANS, RATY } from "@/lib/landing";
import { oldSiteFor } from "@/lib/stara-strona";
import { FlyiloBelkaSkrypt } from "./FlyiloBelkaSkrypt";
import { StaraStronaBelka } from "./StaraStrona";

const zl = (n: number) => `${n.toLocaleString("pl-PL")} zł`;

/**
 * Belka flyilo przyklejona do dołu ekranu na stronie przygotowanej dla firmy (Witek 9.12.2026): cienka, z logo,
 * "Twoja nowa strona jest już gotowa!", cenami Kup jednorazowo / Kup na raty (otwierają panel z wybranym wariantem),
 * "Chcę tę stronę" i portfolio. Na telefonie ukryta (zasłaniałaby przyklejone przyciski strony), zostaje zakładka z prawej.
 */
export async function FlyiloBelka({ slug }: { slug: string }) {
  const p0 = PLANS[0];
  const old = await oldSiteFor({ slug });
  return (
    <div className="fzb" id="fzb" role="region" aria-label="Strona przygotowana przez flyilo">
      <div className="fzb-in">
        <div className="fzb-t">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/flyilo-logo-white.svg" alt="flyilo" width={92} height={24} />
          <div className="fzb-h">
            <b>
              Twoja nowa strona jest <span>już gotowa!</span>
            </b>
            <em>
              ✦ Przyjazna Google i AI<span className="fzb-d"> - gotowa, by polecał ją ChatGPT</span>
            </em>
          </div>
        </div>
        {old && <StaraStronaBelka old={old} />}
        <div className="fzb-c">
          <a className="fzb-p" href="#zamow" data-billing="jednorazowo">
            <small>Kup jednorazowo</small>
            <strong>{zl(p0.price)}</strong>
            <span>Bez dodatkowych opłat miesięcznych</span>
          </a>
          <a className="fzb-p" href="#zamow" data-billing="abonament">
            <small>Kup na raty</small>
            <strong>
              {RATY} × {zl(p0.monthly)}
            </strong>
            <span>Po {RATY} miesiącach koniec płatności</span>
          </a>
          <a className="fzb-a" href="#zamow">
            Chcę tę stronę
          </a>
        </div>
        <a className="fzb-pf" href="/#przyklady" target="_blank" rel="noopener">
          <span className="fzb-d">Zobacz portfolio</span>
          <span className="fzb-m">Portfolio</span> ↗
        </a>
      </div>
      <FlyiloBelkaSkrypt />
    </div>
  );
}

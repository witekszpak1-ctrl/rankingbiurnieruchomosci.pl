import { PLANS } from "@/lib/landing";
import { FlyiloBelkaSkrypt } from "./FlyiloBelkaSkrypt";

const zl = (n: number) => `${n.toLocaleString("pl-PL")} zł`;

/**
 * Belka flyilo przyklejona do dołu ekranu na stronie przygotowanej dla firmy (Witek 9.12.2026): cienka, z logo,
 * "Ta strona może być Twoja", cenami (otwierają panel z wybranym wariantem), Napisz do nas i portfolio.
 */
export function FlyiloBelka() {
  const p0 = PLANS[0];
  return (
    <div className="fzb" id="fzb" role="region" aria-label="Strona przygotowana przez flyilo">
      <div className="fzb-in">
        <div className="fzb-t">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/flyilo-logo-white.svg" alt="flyilo" width={92} height={24} />
          <div className="fzb-h">
            <b>
              Ta strona może być <span>Twoja</span>
            </b>
            <em>
              ✦ Przyjazna Google i AI<span className="fzb-d"> - gotowa, by polecał ją ChatGPT</span>
            </em>
          </div>
        </div>
        <div className="fzb-c">
          <a className="fzb-p" href="#zamow" data-billing="jednorazowo">
            <small>Jednorazowo</small>
            <strong>{zl(p0.price)}</strong>
          </a>
          <a className="fzb-p" href="#zamow" data-billing="abonament">
            <small>Abonament</small>
            <strong>
              {zl(p0.monthly)}
              <i>/mies.</i>
            </strong>
          </a>
          <a className="fzb-a" href="#zamow">
            Napisz do nas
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

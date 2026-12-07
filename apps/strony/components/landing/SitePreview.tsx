import { themeVars } from "@/lib/color";
import type { HeroBlock, Site } from "@/lib/types";
import { Emph } from "../site/Emph";

/**
 * Miniatura strony klienta w oknie przeglądarki, rysowana w CSS z kolorów, fontów i stylu tej strony (bez zrzutów ekranu).
 * Rozmiary są w jednostkach szerokości kontenera, więc ta sama miniatura wygląda tak samo na małej karcie i w dużym oknie.
 */
export function SitePreview({ site }: { site: Site }) {
  const hero = site.blocks.find((b): b is HeroBlock => b.type === "hero");
  const centered = hero?.variant === "centered";
  return (
    <div className="sp" aria-hidden="true">
      <div className="sp-win">
        <div className="sp-bar">
          <span className="sp-dots">
            <i />
            <i />
            <i />
          </span>
          <span className="sp-url">{site.slug}.twojadomena.pl</span>
        </div>
        <div className="sp-page" data-look={site.theme.look} style={themeVars(site.theme)}>
          <div className="sp-nav">
            <span className="sp-logo">{site.company.logoText}</span>
            <b>{site.company.name}</b>
            <span className="sp-links">
              <i />
              <i />
              <i />
            </span>
            <span className={site.company.whatsapp ? "sp-wa" : "sp-cta"} />
          </div>
          <div className={`sp-hero${centered ? " sp-centered" : ""}`}>
            <div className="sp-copy">
              <span className="sp-eyebrow">{hero?.eyebrow}</span>
              <span className="sp-title">
                <Emph text={hero?.title ?? site.company.name} />
              </span>
              <span className="sp-pills">
                <i />
                <i />
              </span>
              <span className="sp-actions">
                <i className={site.company.whatsapp ? "sp-b-wa" : "sp-b-main"} />
                <i className="sp-b-ghost" />
              </span>
            </div>
            <div className="sp-form">
              <b>{hero?.formTitle}</b>
              <i />
              <i />
              <span className="sp-btn" />
            </div>
          </div>
          <div className="sp-hl">
            {site.highlights.slice(0, 3).map((h) => (
              <span key={h.label}>
                <small>{h.label}</small>
                <b>{h.value}</b>
              </span>
            ))}
          </div>
          <div className="sp-cards">
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { Children, useState, type ReactNode } from "react";

import { Icon, LogoMark, type IconName } from "@/components/ui/Icon";

export type ProductTab = { key: string; title: string; sub: string; icon: IconName };

/**
 * Karta z zakładkami i oknem przeglądarki (strona główna). Treść zakładek renderuje serwer i przekazuje jako dzieci,
 * tu jest tylko przełączanie. Bez JavaScriptu widać pierwszą zakładkę.
 */
export function ProductTabs({ tabs, children, url = "app.aistats.pl/panel" }: { tabs: ProductTab[]; children: ReactNode; url?: string }) {
  const [active, setActive] = useState(0);
  const panels = Children.toArray(children);
  return (
    <div className="pt">
      <div className="pt-tabs" role="tablist" aria-label="Co pokazuje panel AI Stats">
        {tabs.map((t, i) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            id={`pt-tab-${t.key}`}
            aria-selected={i === active}
            aria-controls={`pt-panel-${t.key}`}
            tabIndex={i === active ? 0 : -1}
            className={`pt-tab${i === active ? " on" : ""}`}
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              e.preventDefault();
              const next = (active + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
              setActive(next);
              document.getElementById(`pt-tab-${tabs[next].key}`)?.focus();
            }}
          >
            <Icon name={t.icon} size={20} strokeWidth={1.6} />
            <b>{t.title}</b>
            <span>{t.sub}</span>
          </button>
        ))}
      </div>
      <div className="pt-stage">
        <div className="bw">
          <div className="bw-top">
            <span className="bw-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="bw-nav" aria-hidden="true">
              <Icon name="chevron" size={16} className="flip" />
              <Icon name="chevron" size={16} />
            </span>
            <span className="bw-url">
              <Icon name="shield" size={13} />
              {url}
            </span>
            <span className="bw-ext" aria-hidden="true">
              <LogoMark size={22} />
            </span>
          </div>
          <div className="bw-body">
            <aside className="bw-side" aria-hidden="true">
              <LogoMark size={26} />
              {tabs.map((t, i) => (
                <span key={t.key} className={`bw-ico${i === active ? " on" : ""}`}>
                  <Icon name={t.icon} size={17} />
                </span>
              ))}
            </aside>
            <div className="bw-main">
              {panels.map((p, i) => (
                <div
                  key={tabs[i]?.key ?? i}
                  id={`pt-panel-${tabs[i]?.key ?? i}`}
                  role="tabpanel"
                  aria-labelledby={`pt-tab-${tabs[i]?.key ?? i}`}
                  hidden={i !== active}
                  className="pv"
                >
                  {p}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

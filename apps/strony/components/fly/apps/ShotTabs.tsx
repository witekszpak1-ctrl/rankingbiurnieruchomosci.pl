"use client";

import { useId, useState } from "react";
import { Check } from "@/components/Icons";

export type ShotTab = { key: string; title: string; note?: string; text?: string; points?: string[]; src: string; alt: string; url: string };

/**
 * Zakładki ze zrzutami systemu (nowa /aplikacje): lista zakładek, opis wybranego widoku i zrzut w ramce przeglądarki.
 * Zrzuty ukrytych zakładek pobierają się dopiero po pierwszym dotknięciu zakładek. Strzałki w lewo i w prawo przełączają.
 */
export function ShotTabs({ tabs, tag, label }: { tabs: ShotTab[]; tag: string; label: string }) {
  const [on, setOn] = useState(0);
  const [warm, setWarm] = useState(false);
  const id = useId();
  const pick = (i: number) => {
    setOn(i);
    setWarm(true);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (on + step + tabs.length) % tabs.length;
    pick(next);
    document.getElementById(`${id}-t${next}`)?.focus();
  };
  const cur = tabs[on];
  const rich = Boolean(cur.text);

  return (
    <div className={`fl-ap-st${rich ? " fl-ap-st--rich" : ""}`}>
      <div className="fl-ap-st-tabs" role="tablist" aria-label={label} onKeyDown={onKey} onPointerEnter={() => setWarm(true)} onFocus={() => setWarm(true)}>
        {tabs.map((t, i) => (
          <button key={t.key} id={`${id}-t${i}`} type="button" role="tab" className="fl-ap-st-tab" aria-selected={i === on} aria-controls={`${id}-p`} tabIndex={i === on ? 0 : -1} onClick={() => pick(i)}>
            <b>{t.title}</b>
            {t.note && <span>{t.note}</span>}
          </button>
        ))}
      </div>
      <div className="fl-ap-st-body" id={`${id}-p`} role="tabpanel" aria-labelledby={`${id}-t${on}`}>
        {rich && (
          <div className="fl-ap-st-copy" key={cur.key}>
            <span className="fl-ap-st-n">
              {String(on + 1).padStart(2, "0")} / {String(tabs.length).padStart(2, "0")}
            </span>
            <h3 className="fl-h3">{cur.title}</h3>
            <p>{cur.text}</p>
            {cur.points && (
              <ul className="fl-checks">
                {cur.points.map((p) => (
                  <li key={p}>
                    <Check />
                    {p}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <div className="fl-ap-win">
          <div className="fl-ap-win-bar">
            <span className="fl-ap-win-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="fl-ap-win-url">{cur.url}</span>
            <span className="fl-tag">{tag}</span>
          </div>
          <div className="fl-ap-win-shots">
            {tabs.map((t, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={t.key}
                className={i === on ? "on" : undefined}
                src={warm || i === 0 ? t.src : undefined}
                srcSet={warm || i === 0 ? `${t.src.replace(".webp", "-1280.webp")} 1280w, ${t.src} 2560w` : undefined}
                sizes="(max-width: 900px) 94vw, 760px"
                alt={t.alt}
                width={2560}
                height={1600}
                loading={i === 0 ? "eager" : "lazy"}
                decoding="async"
                aria-hidden={i !== on}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

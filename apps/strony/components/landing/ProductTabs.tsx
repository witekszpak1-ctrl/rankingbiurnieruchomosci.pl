"use client";

import { useEffect, useId, useState } from "react";

/** Zakładka karty produktu ze zrzutem ekranu (strona albo widok panelu, scripts/zrzuty.mjs). */
export type ProductTab = {
  key: string;
  icon: React.ReactNode;
  title: string;
  text: string;
  chip: string;
  shot: { src: string; alt: string; url: string; width: number; height: number };
};

/**
 * Karta produktu na stronie głównej: zakładki przełączają widok w tej samej karcie (strona albo zrzut panelu),
 * bez przechodzenia do demo, bo panel klient dostaje dopiero razem z gotową stroną.
 * Zrzuty ładują się dopiero po najechaniu na zakładki, więc nie spowalniają wejścia na stronę.
 */
export function ProductTabs({ tabs, floats, autoplay }: { tabs: ProductTab[]; floats?: React.ReactNode; autoplay?: number }) {
  const [on, setOn] = useState(0);
  const [warm, setWarm] = useState(false);
  // Prezentacja: zakładki zmieniają się same co `autoplay` ms, stop po najechaniu i po kliknięciu.
  const [playing, setPlaying] = useState(Boolean(autoplay));
  const [paused, setPaused] = useState(false);
  const id = useId();
  const heat = () => setWarm(true);
  const pick = (i: number) => {
    setOn(i);
    setWarm(true);
    setPlaying(false);
  };

  useEffect(() => {
    if (!autoplay || !playing || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => {
      setWarm(true);
      setOn((x) => (x + 1) % tabs.length);
    }, autoplay);
    return () => clearTimeout(t);
  }, [autoplay, playing, paused, on, tabs.length]);

  function onKey(e: React.KeyboardEvent<HTMLDivElement>) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (on + step + tabs.length) % tabs.length;
    pick(next);
    document.getElementById(`${id}-t${next}`)?.focus();
  }

  return (
    <div
      className={`lp-pt${autoplay && playing ? " lp-pt-play" : ""}${paused ? " lp-pt-paused" : ""}`}
      style={autoplay ? ({ "--pt-dur": `${autoplay}ms` } as React.CSSProperties) : undefined}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
    >
      <div className="lp-pt-tabs" role="tablist" aria-label="Strona i panel" onPointerEnter={heat} onFocus={heat} onKeyDown={onKey}>
        {tabs.map((t, i) => (
          <button
            key={t.key}
            id={`${id}-t${i}`}
            className={`lp-pt-tab${i === on ? " on" : ""}`}
            type="button"
            role="tab"
            aria-selected={i === on}
            aria-controls={`${id}-p${i}`}
            tabIndex={i === on ? 0 : -1}
            onClick={() => pick(i)}
          >
            {t.icon}
            {i === on && autoplay && playing ? <i className="lp-pt-bar" key={`bar-${on}`} aria-hidden="true" /> : null}
            <b>{t.title}</b>
            <span>{t.text}</span>
          </button>
        ))}
      </div>
      <div className="lp-pt-stage">
        <span className="lp-chip lp-chip-demo">{tabs[on]?.chip}</span>
        {tabs.map((t, i) => (
          <div key={t.key} id={`${id}-p${i}`} role="tabpanel" aria-labelledby={`${id}-t${i}`} hidden={i !== on} className="lp-pt-pane">
            <div className="sp">
              <div className="sp-win lp-shot">
                <div className="sp-bar">
                  <span className="sp-dots">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="sp-url">{t.shot.url}</span>
                </div>
                {/* Ukryta zakładka z loading="lazy" nie pobiera obrazu, dopóki ktoś nie najedzie na zakładki. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={t.shot.src}
                  srcSet={`${t.shot.src.replace(".webp", "-1280.webp")} 1280w, ${t.shot.src} 2560w`}
                  sizes="(max-width: 760px) 94vw, 1000px"
                  alt={t.shot.alt}
                  width={t.shot.width}
                  height={t.shot.height}
                  loading={warm || i === on ? "eager" : "lazy"}
                  decoding="async"
                />
              </div>
            </div>
          </div>
        ))}
        {floats}
      </div>
    </div>
  );
}

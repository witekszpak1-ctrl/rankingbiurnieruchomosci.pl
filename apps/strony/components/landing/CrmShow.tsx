"use client";

import { useEffect, useRef, useState } from "react";

export type ShowSlide = { key: string; title: string; text: string; points: string[]; img: string; url: string; alt: string };

const MS = 6500;

/**
 * Ciemna prezentacja CRM na /aplikacje (Witek 7.12.2026): slajdy przewijają się same jak relacje (pasek postępu
 * nad każdym), z opisem z lewej i zrzutem w oknie przeglądarki z prawej. Najechanie myszką wstrzymuje, kliknięcie
 * w pasek albo strzałki przełącza. Zrzuty kolejnych slajdów ładują się dopiero, gdy prezentacja jest na ekranie.
 */
export function CrmShow({ slides, host }: { slides: ShowSlide[]; host: string }) {
  const [on, setOn] = useState(0);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState(false);
  const [tick, setTick] = useState(0); // restart animacji paska przy ręcznej zmianie
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!seen || paused) return;
    const t = setTimeout(() => setOn((i) => (i + 1) % slides.length), MS);
    return () => clearTimeout(t);
  }, [on, paused, seen, slides.length, tick]);

  const go = (i: number) => {
    setOn((i + slides.length) % slides.length);
    setTick((x) => x + 1);
  };
  const s = slides[on];

  return (
    <div
      className="cs"
      ref={ref}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(on + 1);
        if (e.key === "ArrowLeft") go(on - 1);
      }}
      role="region"
      aria-roledescription="prezentacja"
      aria-label="Prezentacja CRM"
    >
      <div className="cs-bars">
        {slides.map((x, i) => (
          <button key={x.key} type="button" className={`cs-bar${i < on ? " done" : ""}${i === on ? " on" : ""}`} onClick={() => go(i)} aria-label={`Slajd ${i + 1}: ${x.title}`} aria-current={i === on}>
            <i key={i === on ? `${tick}-${on}` : undefined} style={i === on ? { animationDuration: `${MS}ms`, animationPlayState: paused || !seen ? "paused" : "running" } : undefined} />
            <span>{x.title}</span>
          </button>
        ))}
      </div>
      <div className="cs-body">
        <div className="cs-copy" aria-live="polite">
          <span className="cs-n">
            {String(on + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
          </span>
          <h3 key={s.key}>{s.title}</h3>
          <p>{s.text}</p>
          <ul>
            {s.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <div className="cs-nav">
            <button type="button" onClick={() => go(on - 1)} aria-label="Poprzedni slajd">
              ←
            </button>
            <button type="button" onClick={() => go(on + 1)} aria-label="Następny slajd">
              →
            </button>
          </div>
        </div>
        <div className="cs-stage">
          <div className="cs-win">
            <div className="cs-winbar">
              <span className="cs-dots">
                <i />
                <i />
                <i />
              </span>
              <span className="cs-url">
                {host}
                {s.url}
              </span>
            </div>
            <div className="cs-shots">
              {slides.map((x, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={x.key}
                  className={i === on ? "on" : ""}
                  src={seen || i === 0 ? `/landing/app-crm-${x.img}-dark.webp` : undefined}
                  srcSet={seen || i === 0 ? `/landing/app-crm-${x.img}-dark-1280.webp 1280w, /landing/app-crm-${x.img}-dark.webp 2560w` : undefined}
                  sizes="(max-width: 960px) 94vw, 760px"
                  alt={x.alt}
                  width={2560}
                  height={1600}
                  loading={i === 0 ? "eager" : "lazy"}
                  aria-hidden={i !== on}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

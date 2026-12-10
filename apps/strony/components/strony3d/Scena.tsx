"use client";

import { useEffect, useRef } from "react";

export type ScenaText = {
  alt: string;
  url: string;
  layers: string[];
  flavors: string[][];
  button: string;
  end: string;
};

const N = 60; // klatek filmu w public/landing/s3d/f/
const src = (i: number) => `/landing/s3d/f/${String(i + 1).padStart(3, "0")}.webp`;
/** Zakresy przewinięcia (0-1), w których film pokazuje dany smak: wtedy widać jego nagłówek. */
const BANDS = [
  [0, 0.17],
  [0.26, 0.42],
  [0.59, 0.75],
  [0.86, 1.01],
];
const ss = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/**
 * Scena pierwszego ekranu: okno przeglądarki z prawdziwą stroną 3D (klatki filmu na płótnie). Przewijanie przesuwa film,
 * a okno obraca się i rozkłada na warstwy. Bez biblioteki: postęp liczony z pozycji sekcji, wygładzany w requestAnimationFrame.
 * Ograniczenie ruchu w systemie = wersja statyczna (sam obraz, bez przyklejenia), patrz strony3d.css.
 */
export function Scena({ t, hint, children }: { t: ScenaText; hint: string; children: React.ReactNode }) {
  const track = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = track.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    el.dataset.live = "1";

    const imgs: (HTMLImageElement | null)[] = Array(N).fill(null);
    let stop = false;
    const load = (i: number) =>
      new Promise<void>((done) => {
        const im = new Image();
        im.decoding = "async";
        im.onload = () => {
          imgs[i] = im;
          dirty = true;
          done();
        };
        im.onerror = () => done();
        im.src = src(i);
      });
    // Najpierw co 6. klatka (film działa od razu), potem reszta, po kilka naraz, żeby nie zatkać łącza.
    const order = [...Array(N).keys()].sort((a, b) => (a % 6 === 0 ? 0 : 1) - (b % 6 === 0 ? 0 : 1) || a - b);
    (async () => {
      for (let i = 0; i < order.length && !stop; i += 4) await Promise.all(order.slice(i, i + 4).map(load));
    })();

    const titles = [...el.querySelectorAll<HTMLElement>("[data-flavor]")];
    let target = 0;
    let p = 0;
    let drawn = -1;
    let dirty = true;
    let raf = 0;

    // Przyklejony nagłówek serwisu zabiera górę ekranu: scena przykleja się pod nim i ma odpowiednio mniejszą wysokość.
    const head = document.querySelector<HTMLElement>(".fl-top");
    let top = 0;
    const measure = () => {
      const t = head && getComputedStyle(head).position === "sticky" ? head.offsetHeight : 0;
      if (t !== top) {
        top = t;
        el.style.setProperty("--top", `${top}px`);
      }
      const r = el.getBoundingClientRect();
      const span = r.height - (window.innerHeight - top);
      target = span > 0 ? Math.min(1, Math.max(0, (top - r.top) / span)) : 0;
    };
    const nearest = (i: number) => {
      for (let d = 0; d < N; d++) {
        if (imgs[i - d]) return i - d;
        if (imgs[i + d]) return i + d;
      }
      return -1;
    };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const next = p + (target - p) * 0.16;
      if (Math.abs(next - p) < 0.0004 && !dirty) return;
      p = Math.abs(target - next) < 0.0004 ? target : next;
      // a: rozłożenie na warstwy (0 płasko, 1 rozłożone), h: znikanie tekstu startowego na telefonie, e: podpis końcowy.
      const a = p < 0.7 ? ss((p - 0.1) / 0.3) : 1 - ss((p - 0.76) / 0.2);
      el.style.setProperty("--a", a.toFixed(4));
      el.style.setProperty("--h", ss(p / 0.12).toFixed(4));
      el.style.setProperty("--e", ss((p - 0.9) / 0.08).toFixed(4));
      titles.forEach((n, k) => {
        const [s, e] = BANDS[k];
        const o = Math.min(ss((p - s + 0.03) / 0.04), 1 - ss((p - e) / 0.04));
        n.style.opacity = o.toFixed(3);
      });
      const f = nearest(Math.round(p * (N - 1)));
      if (f >= 0 && (f !== drawn || dirty)) {
        ctx.drawImage(imgs[f]!, 0, 0, cv.width, cv.height);
        drawn = f;
        cv.dataset.on = "1";
      }
      dirty = false;
    };
    const onScroll = () => measure();
    measure();
    p = target;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    raf = requestAnimationFrame(tick);
    return () => {
      stop = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section className="s3d" ref={track} aria-label={t.alt}>
      <div className="s3d-stage">
        <div className="s3d-grid" aria-hidden="true" />
        <div className="s3d-in">
          <div className="s3d-copy">{children}</div>
          <div className="s3d-box" aria-hidden="true">
            <div className="s3d-dev">
              <div className="s3d-l s3d-l0">
                <div className="s3d-bar">
                  <i />
                  <i />
                  <i />
                  <span>{t.url}</span>
                </div>
              </div>
              <div className="s3d-l s3d-l1">
                {/* Obraz zastępczy widać od razu; płótno przykrywa go, gdy wczyta się pierwsza klatka. */}
                <img src={src(0)} alt="" width={1008} height={576} fetchPriority="high" />
                <canvas ref={canvas} width={1008} height={576} />
                <em className="s3d-n">1</em>
              </div>
              <div className="s3d-l s3d-l2">
                {t.flavors.map((f, i) => (
                  <p key={f[0]} data-flavor style={i ? { opacity: 0 } : undefined}>
                    {f[0]}
                    <br />
                    <span>{f[1]}</span>
                  </p>
                ))}
                <em className="s3d-n">2</em>
              </div>
              <div className="s3d-l s3d-l3">
                <span className="s3d-pill">{t.button}</span>
                <em className="s3d-n">3</em>
              </div>
            </div>
          </div>
          <ol className="s3d-legend" aria-hidden="true">
            {t.layers.map((l, i) => (
              <li key={l}>
                <em className="s3d-n">{i + 1}</em>
                {l}
              </li>
            ))}
          </ol>
          <p className="s3d-end">{t.end}</p>
          <p className="s3d-hint">{hint}</p>
        </div>
      </div>
    </section>
  );
}

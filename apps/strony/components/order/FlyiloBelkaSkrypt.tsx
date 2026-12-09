"use client";

import { useEffect } from "react";

/**
 * Belka flyilo przyklejona do dołu: ustawia odstęp na dole strony, przesuwa w górę inne przyklejone do dołu
 * elementy strony (przyciski kontaktu, czat) i zaznacza wariant ceny w panelu po kliknięciu ceny.
 * Ten sam skrypt co w scripts/demo-wspolne/zamow.py.
 */
export function FlyiloBelkaSkrypt() {
  useEffect(() => {
    const b = document.getElementById("fzb");
    if (!b) return;
    const d = document.documentElement;
    const przesun = (x: number) => {
      document.querySelectorAll<HTMLElement>("body *").forEach((e) => {
        if (b.contains(e) || e.closest("#zamow,.fz,.od")) return;
        const s = getComputedStyle(e);
        if (s.position !== "fixed") return;
        if (e.dataset.fzbB === undefined) {
          const bt = parseFloat(s.bottom);
          const r = e.getBoundingClientRect();
          if (isNaN(bt) || r.height === 0) return;
          e.dataset.fzbB = bt > 160 || r.height > innerHeight * 0.5 ? "x" : String(bt);
        }
        if (e.dataset.fzbB !== "x") e.style.setProperty("bottom", `${parseFloat(e.dataset.fzbB) + x}px`, "important");
      });
    };
    const h = () => {
      const x = b.offsetHeight;
      d.style.setProperty("--fzb-h", `${x}px`);
      document.body.style.paddingBottom = `${x}px`;
      przesun(x);
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.<HTMLElement>("#fzb [data-billing]");
      if (!a) return;
      const r = document.querySelector<HTMLInputElement>(`input[name="billing"][value="${a.dataset.billing}"]`);
      if (r) {
        r.checked = true;
        r.dispatchEvent(new Event("change", { bubbles: true }));
      }
    };
    h();
    const t1 = setTimeout(h, 1500);
    const t2 = setTimeout(h, 4000);
    addEventListener("resize", h);
    document.addEventListener("click", onClick, true);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      removeEventListener("resize", h);
      document.removeEventListener("click", onClick, true);
      document.body.style.paddingBottom = "";
    };
  }, []);
  return null;
}

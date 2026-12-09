"use client";

import { useEffect } from "react";

/** Zachowanie ramki w stylu dem: cień menu po przewinięciu, menu na telefonie, dolny pasek i łagodne pojawianie się boksów. */
export function SzSkrypt() {
  useEffect(() => {
    const nav = document.getElementById("z-nav");
    const dock = document.getElementById("z-dock");
    const menu = document.getElementById("z-menu");
    const burger = document.getElementById("z-burger");
    const close = document.getElementById("z-close");
    // logo, które się nie wczytało -> nazwa firmy tekstem (nigdy ikonka zepsutego obrazka)
    document.querySelectorAll<HTMLImageElement>(".sz img[data-logo-fallback]").forEach((img) => {
      const swap = () => {
        const t = document.createElement("span");
        t.className = "z-logo-t";
        t.textContent = img.dataset.logoFallback ?? "";
        img.replaceWith(t);
      };
      if (img.complete && img.naturalWidth === 0) swap();
      else img.addEventListener("error", swap, { once: true });
    });
    const show = (t: Element) => t.classList.add("z-in");
    const els = Array.from(document.querySelectorAll<HTMLElement>(".sz .z-rv, .sz .z-chip, .sz .z-offer, .sz .z-step, .sz .z-faq details"));
    els.forEach((el, i) => {
      el.classList.add("z-rv");
      el.style.transitionDelay = `${(i % 3) * 90}ms`;
    });
    const io =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            (es) =>
              es.forEach((e) => {
                if (e.isIntersecting) {
                  io?.unobserve(e.target);
                  show(e.target);
                }
              }),
            { rootMargin: "0px 0px -8% 0px" },
          )
        : null;
    els.forEach((el) => (io ? io.observe(el) : show(el)));
    const onScroll = () => {
      nav?.classList.toggle("z-sh", scrollY > 20);
      dock?.classList.toggle("z-on", scrollY > innerHeight * 0.8);
    };
    const setMenu = (o: boolean) => {
      menu?.classList.toggle("z-open", o);
      burger?.setAttribute("aria-expanded", String(o));
      document.body.style.overflow = o ? "hidden" : "";
    };
    const open = () => setMenu(true);
    const shut = () => setMenu(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && shut();
    const onLink = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.("#z-menu nav a, #z-menu .z-bottom a")) shut();
    };
    burger?.addEventListener("click", open);
    close?.addEventListener("click", shut);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("keydown", onKey);
    document.addEventListener("click", onLink);
    onScroll();
    // zapas: gdyby obserwator nie zadziałał, po 2,5 s pokazujemy wszystko
    const t = setTimeout(() => els.forEach((el) => el.getBoundingClientRect().top < innerHeight && show(el)), 2500);
    return () => {
      io?.disconnect();
      clearTimeout(t);
      burger?.removeEventListener("click", open);
      close?.removeEventListener("click", shut);
      removeEventListener("scroll", onScroll);
      removeEventListener("keydown", onKey);
      document.removeEventListener("click", onLink);
    };
  }, []);
  return null;
}

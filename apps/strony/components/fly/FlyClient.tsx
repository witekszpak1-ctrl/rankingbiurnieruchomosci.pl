"use client";

import { useEffect, useState } from "react";
import { LANG_COOKIE, type Lang } from "@/lib/trasy";
import { Arrow } from "../Icons";

/** Przełącznik języka. Wybór zapisuje w ciasteczku, które przechowuje tylko kod języka (rok ważności). */
export function LangLinks({ current, langs, label }: { current: Lang; langs: { lang: Lang; to: string }[]; label: string }) {
  return (
    <div className="fl-langs" role="group" aria-label={label}>
      {langs.map((l) => (
        <a
          key={l.lang}
          href={l.to}
          hrefLang={l.lang}
          lang={l.lang}
          aria-current={l.lang === current ? "true" : undefined}
          onClick={() => {
            document.cookie = `${LANG_COOKIE}=${l.lang}; Path=/; Max-Age=31536000; SameSite=Lax`;
          }}
        >
          {l.lang.toUpperCase()}
        </a>
      ))}
    </div>
  );
}

/**
 * Dolny pasek na telefonie z jednym przyciskiem. Pojawia się po przewinięciu pierwszego ekranu i chowa się,
 * gdy w treści widać ten sam przycisk (data-fl-cta) albo formularz (#zapytaj): przycisk nigdy nie jest na ekranie dwa razy.
 */
export function StickyCta({ to, label }: { to: string; label: string }) {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const targets = [...document.querySelectorAll<HTMLElement>(".fl main [data-fl-cta], .fl header [data-fl-cta], .fl #zapytaj")];
    const visible = new Set<Element>();
    const update = () => setOn(visible.size === 0);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target);
          else visible.delete(e.target);
        }
        update();
      },
      { threshold: 0.01 },
    );
    targets.forEach((el) => io.observe(el));
    update();
    return () => io.disconnect();
  }, []);

  return (
    <div className="fl-sticky" data-on={on ? "1" : "0"} aria-hidden={!on}>
      <a className="fl-btn fl-btn--block" href={to} tabIndex={on ? 0 : -1}>
        {label}
        <Arrow />
      </a>
    </div>
  );
}

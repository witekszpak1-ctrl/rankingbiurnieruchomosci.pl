"use client";

import { useEffect, useRef } from "react";

/**
 * "Zaznacz wszystkie zgody" na górze fieldsetu ze zgodami.
 * Zaznacza albo odznacza wszystkie pola w tym samym fieldsecie i sam pokazuje ich stan
 * (zaznaczony, gdy zaznaczone są wszystkie, częściowy, gdy tylko niektóre).
 * Nie ma atrybutu name, więc nie trafia do formularza: serwer dalej dostaje każdą zgodę osobno.
 */
export default function ConsentAll({ label = "Zaznacz wszystkie zgody" }: { label?: string }) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const me = ref.current;
    const box = me?.closest("fieldset");
    if (!me || !box) return;
    const others = () => Array.from(box.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')).filter((x) => x !== me);
    const sync = () => {
      const list = others();
      const on = list.filter((x) => x.checked).length;
      me.checked = list.length > 0 && on === list.length;
      me.indeterminate = on > 0 && on < list.length;
    };
    const onChange = (e: Event) => {
      if (e.target !== me) return sync();
      for (const x of others()) x.checked = me.checked;
      me.indeterminate = false;
    };
    sync();
    box.addEventListener("change", onChange);
    return () => box.removeEventListener("change", onChange);
  }, []);

  return (
    <label className="ui-consent-all">
      <input ref={ref} type="checkbox" />
      <span>{label}</span>
    </label>
  );
}

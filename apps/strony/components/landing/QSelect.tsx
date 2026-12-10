"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { QualifyQuestion } from "@/lib/aplikacje";

/**
 * Ładna lista rozwijana do pytań kwalifikacyjnych (/aplikacje). Wybór idzie do formularza ukrytymi polami
 * o tej samej nazwie, więc API dostaje to samo co z kafelków. Obsługa: klik, Enter/spacja, strzałki, Esc.
 */
export function QSelect({ q, k = "lp", btn = "lp-btn lp-btn-sm" }: { q: QualifyQuestion; k?: string; btn?: string }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [hi, setHi] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const label = q.label.replace(/\s*\(możesz zaznaczyć kilka\)/, "");

  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.querySelectorAll("li")[hi]?.scrollIntoView({ block: "nearest" });
  }, [open, hi]);

  const choose = (o: string) => {
    if (q.multi) setPicked((p) => (p.includes(o) ? p.filter((x) => x !== o) : [...p, o]));
    else {
      setPicked([o]);
      setOpen(false);
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return setOpen(false);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return setOpen(true);
      const n = q.options.length;
      setHi((h) => (h + (e.key === "ArrowDown" ? 1 : n - 1)) % n);
    }
    if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault();
      choose(q.options[hi]);
    }
  };

  const value = picked[0] ?? null;

  return (
    <div className={`${k}-qs${open ? " is-open" : ""}`} ref={box}>
      <span className={`${k}-qs-label`} id={`${id}-l`}>
        {label}
        {q.multi && <small> (kilka odpowiedzi)</small>}
      </span>
      <button
        type="button"
        className={`${k}-qs-btn${value ? " has" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-l`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onKey}
      >
        <span className={`${k}-qs-val`}>{value ?? "Wybierz"}</span>
        {picked.length > 1 && <span className={`${k}-qs-more`}>+{picked.length - 1}</span>}
        <svg className={`${k}-qs-chev`} viewBox="0 0 20 20" aria-hidden="true">
          <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul className={`${k}-qs-list`} role="listbox" aria-multiselectable={q.multi || undefined} aria-labelledby={`${id}-l`} ref={list}>
          {q.options.map((o, i) => {
            const on = picked.includes(o);
            return (
              <li
                key={o}
                role="option"
                aria-selected={on}
                className={`${on ? "on" : ""}${i === hi ? " hi" : ""}`}
                onMouseEnter={() => setHi(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(o)}
              >
                <span className={`${k}-qs-mark${q.multi ? " sq" : ""}`} aria-hidden="true">
                  {on && (
                    <svg viewBox="0 0 16 16">
                      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                {o}
              </li>
            );
          })}
          {q.multi && (
            <li className={`${k}-qs-done`} role="presentation">
              <button type="button" className={btn} onClick={() => setOpen(false)}>
                Gotowe
              </button>
            </li>
          )}
        </ul>
      )}
      {picked.map((v) => (
        <input type="hidden" name={q.name} value={v} key={v} />
      ))}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

/**
 * Wysuwany panel zamówienia z prawej strony. Treść (formularz i rozmowa) renderuje serwer, tu tylko otwieranie
 * i komunikat po wysłaniu (adres wraca z ?zamowienie=ok#zamow).
 */
export default function OrderDrawer({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("zamowienie");
    if (q || window.location.hash === "#zamow") {
      setOpen(true);
      setStatus(q);
    }
  }, []);

  useEffect(() => {
    const onHash = () => window.location.hash === "#zamow" && setOpen(true);
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href="#zamow"]');
      if (a) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button className="od-tab" type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="zamow">
        <span className="dot" aria-hidden />
        <span className="od-tt">
          {label}
          <small>Przyjazna Google i AI</small>
        </span>
      </button>
      {open && <button className="od-backdrop" type="button" aria-label="Zamknij panel" onClick={() => setOpen(false)} />}
      <aside id="zamow" className={`od${open ? " od-open" : ""}`} aria-label={label}>
        <div className="od-head">
          <b>{label}</b>
          <button className="chat-x" type="button" onClick={() => setOpen(false)} aria-label="Zamknij panel">
            ×
          </button>
        </div>
        <div className="od-body">
          {status === "ok" && (
            <div className="ok" role="status">
              Dziękujemy, wiadomość dotarła. Odpowiemy na podany e-mail.
            </div>
          )}
          {status === "blad" && (
            <div className="err" role="alert">
              Podaj poprawny adres e-mail i napisz kilka słów, czego dotyczy wiadomość.
            </div>
          )}
          {status === "limit" && (
            <div className="err" role="alert">
              Wysłano już kilka wiadomości. Spróbuj za kilka minut.
            </div>
          )}
          {children}
        </div>
      </aside>
    </>
  );
}

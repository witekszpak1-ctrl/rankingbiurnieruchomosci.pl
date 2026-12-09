"use client";

import { useEffect } from "react";

const DONE: Record<string, string> = {
  strona: "Robimy stronę…",
  "analiza-strona": "Analiza, potem strona…",
  analizy: "Analiza ruszyła…",
};

/**
 * Przyciski w wierszach bazy firm ("Zrób stronę", "Analizuj") działają w tle: bez przeładowania strony,
 * więc filtry, przewinięcie i zaznaczenia zostają. Wynik pokazujemy w miejscu przycisku.
 */
export default function BazaWTle({ messages }: { messages: Record<string, string> }) {
  useEffect(() => {
    const onSubmit = async (e: SubmitEvent) => {
      const btn = e.submitter as HTMLButtonElement | null;
      const form = e.target as HTMLFormElement;
      // getAttribute, nie form.action: przyciski w formularzu mają name="action", więc form.action to przycisk, a nie adres.
      const action = form.getAttribute("action") ?? "";
      if (!btn || !/^(strona|analizuj):/.test(btn.value) || !action.endsWith("/api/admin/baza")) return;
      e.preventDefault();
      const data = new FormData(form);
      data.delete("id");
      data.set("action", btn.value);
      data.set("back", location.pathname + location.search);
      btn.disabled = true;
      const label = btn.textContent;
      btn.textContent = "Chwila…";
      try {
        const r = await fetch(action, { method: "POST", body: data, headers: { "x-w-tle": "1" } });
        const j = (await r.json()) as { info?: string; powod?: string };
        const ok = j.info && j.info in DONE;
        const text = ok ? DONE[j.info!] : j.powod || messages[j.info ?? ""] || "Nie udało się.";
        const span = document.createElement("span");
        span.className = ok ? "ui-small" : "ui-small ui-muted";
        span.style.fontWeight = "600";
        span.textContent = text;
        btn.replaceWith(span);
      } catch {
        btn.disabled = false;
        btn.textContent = label;
        alert("Nie udało się połączyć z serwerem. Spróbuj jeszcze raz.");
      }
    };
    document.addEventListener("submit", onSubmit);
    return () => document.removeEventListener("submit", onSubmit);
  }, [messages]);
  return null;
}

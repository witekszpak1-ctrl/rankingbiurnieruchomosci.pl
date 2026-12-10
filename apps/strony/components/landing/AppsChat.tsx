"use client";

import { useEffect, useRef, useState } from "react";

type Turn = { role: "user" | "assistant"; content: string };

const KEY = "flyilo-czat";

/** Rozmowa jako tekst do zapytania (dołącza się do formularza na dole strony). */
function transcript(turns: Turn[]): string {
  return turns.map((t) => `${t.role === "user" ? "Klient" : "Asystent"}: ${t.content}`).join("\n\n").slice(0, 6000);
}

/**
 * Czat "Opisz problem, powiemy jak pomożemy" na /aplikacje. Odpowiada asystent AI z bazy wiedzy (/api/aplikacje/czat).
 * Rozmowa zapisuje się w sessionStorage, a formularz na dole strony dołącza ją do zapytania (ChatCarry).
 */
export function AppsChat({ suggestions, k = "lp", btn = "lp-btn", ask = "#zapytaj" }: { suggestions: string[]; k?: string; btn?: string; ask?: string }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as Turn[];
      if (Array.isArray(saved) && saved.length) setTurns(saved.slice(-12));
    } catch {}
  }, []);

  const scroll = () => requestAnimationFrame(() => logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" }));

  function save(next: Turn[]) {
    setTurns(next);
    try {
      sessionStorage.setItem(KEY, JSON.stringify(next.slice(-12)));
      window.dispatchEvent(new Event("flyilo-czat"));
    } catch {}
  }

  async function send(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    const next: Turn[] = [...turns, { role: "user", content: question }];
    save(next);
    setText("");
    setBusy(true);
    scroll();
    try {
      const res = await fetch("/api/aplikacje/czat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: next }) });
      const data = (await res.json()) as { reply?: string };
      save([...next, { role: "assistant", content: data.reply ?? "Coś poszło nie tak. Spróbuj ponownie." }]);
    } catch {
      save([...next, { role: "assistant", content: "Brak połączenia. Spróbuj ponownie za chwilę." }]);
    } finally {
      setBusy(false);
      scroll();
    }
  }

  return (
    <div className={`${k}-chat`}>
      <div className={`${k}-chat-top`}>
        <span className={`${k}-chat-dot`} aria-hidden="true" />
        <b>Asystent flyilo</b>
        <small>odpowiada od razu</small>
        {turns.length > 0 && (
          <button type="button" className={`${k}-chat-new`} onClick={() => save([])}>
            Nowa rozmowa
          </button>
        )}
      </div>
      <div className={`${k}-chat-log`} ref={logRef} aria-live="polite">
        <div className={`${k}-msg ${k}-msg-a`}>
          Opisz, co w Twojej firmie zabiera najwięcej czasu albo co Cię irytuje. Powiem, jak to rozwiążemy, ile czasu zwykle oszczędza i od czego zacząć.
        </div>
        {turns.map((t, i) => (
          <div key={i} className={`${k}-msg ${k}-msg-${t.role === "user" ? "u" : "a"}`}>
            {t.content}
          </div>
        ))}
        {busy && <div className={`${k}-msg ${k}-msg-a ${k}-msg-typing`}>Piszę odpowiedź…</div>}
      </div>
      {turns.length === 0 && (
        <div className={`${k}-chat-sugg`}>
          {suggestions.map((s) => (
            <button type="button" key={s} onClick={() => send(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      {turns.some((t) => t.role === "assistant") && !busy && (
        <a className={`${k}-chat-cta`} href={ask}>
          Wyślij zapytanie z tą rozmową →
        </a>
      )}
      <form
        className={`${k}-chat-form`}
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <label className="sr-only" htmlFor="lp-chat-in">
          Twoje pytanie
        </label>
        <input id="lp-chat-in" value={text} onChange={(e) => setText(e.target.value)} placeholder="Np. oferty robimy ręcznie w Wordzie i trwa to godzinę..." maxLength={800} autoComplete="off" />
        <button className={btn} type="submit" disabled={busy || !text.trim()}>
          Wyślij
        </button>
      </form>
    </div>
  );
}

/** Ukryte pole formularza zapytania z rozmową z czatu (jeśli była) i krótka informacja dla klienta. */
export function ChatCarry({ className = "lp-ask-full lp-ask-carry" }: { className?: string } = {}) {
  const [value, setValue] = useState("");
  useEffect(() => {
    const read = () => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as Turn[];
        setValue(Array.isArray(saved) && saved.length ? transcript(saved) : "");
      } catch {
        setValue("");
      }
    };
    read();
    window.addEventListener("flyilo-czat", read);
    return () => window.removeEventListener("flyilo-czat", read);
  }, []);
  if (!value) return null;
  return (
    <p className={className}>
      <input type="hidden" name="rozmowa" value={value} />
      Dołączymy Twoją rozmowę z asystentem, żeby nie trzeba było pisać tego samego drugi raz.
    </p>
  );
}

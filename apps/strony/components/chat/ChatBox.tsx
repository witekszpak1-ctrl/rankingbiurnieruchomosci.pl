"use client";

import { useRef, useState } from "react";

type Source = { title: string; href?: string };
type Turn = { role: "user" | "assistant"; content: string; sources?: Source[]; notice?: string };

/** Okno rozmowy z asystentem AI. Ten sam komponent działa na stronie (dla klientów) i w panelu (dla właściciela). */
export default function ChatBox(props: { slug: string; base: string; mode: "public" | "internal"; intro: string; suggestions?: string[]; placeholder: string }) {
  const { slug, base, mode, intro, suggestions, placeholder } = props;
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  const scroll = () => requestAnimationFrame(() => logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" }));

  async function send(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    const next: Turn[] = [...turns, { role: "user", content: question }];
    setTurns(next);
    setText("");
    setBusy(true);
    scroll();
    try {
      const res = await fetch("/api/czat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, base, mode, messages: next.map(({ role, content }) => ({ role, content })) }),
      });
      const data = (await res.json()) as { reply?: string; sources?: Source[]; notice?: string };
      setTurns([...next, { role: "assistant", content: data.reply ?? "Coś poszło nie tak. Spróbuj ponownie.", sources: data.sources, notice: data.notice }]);
    } catch {
      setTurns([...next, { role: "assistant", content: "Brak połączenia. Spróbuj ponownie za chwilę." }]);
    } finally {
      setBusy(false);
      scroll();
    }
  }

  return (
    <div className="cb">
      <div className="cb-log" ref={logRef} aria-live="polite">
        <div className="msg msg-a">{intro}</div>
        {turns.map((t, i) => (
          <div key={i} className={`msg ${t.role === "user" ? "msg-u" : "msg-a"}`}>
            {t.content}
            {t.role === "assistant" && mode === "internal" && t.sources && t.sources.length > 0 && (
              <div className="cb-src">Źródła: {t.sources.map((s) => s.title).join(" · ")}</div>
            )}
            {t.role === "assistant" && mode === "internal" && t.notice && <div className="cb-note">{t.notice}</div>}
          </div>
        ))}
        {busy && <div className="msg msg-a cb-typing">Piszę odpowiedź…</div>}
      </div>
      {turns.length === 0 && suggestions && suggestions.length > 0 && (
        <div className="cb-sugg">
          {suggestions.map((s) => (
            <button type="button" key={s} onClick={() => send(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      <form
        className="cb-form"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <label className="sr-only" htmlFor={`cb-${mode}`}>
          Twoje pytanie
        </label>
        <input id={`cb-${mode}`} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} maxLength={800} autoComplete="off" />
        <button className="cb-send" type="submit" disabled={busy || !text.trim()}>
          Wyślij
        </button>
      </form>
    </div>
  );
}

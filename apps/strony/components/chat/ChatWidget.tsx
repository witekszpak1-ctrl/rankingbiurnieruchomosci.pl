"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { ChatIcon } from "../Icons";

// Okno czatu ładuje się dopiero po kliknięciu, żeby nie spowalniać pierwszego wczytania strony.
const ChatBox = dynamic(() => import("./ChatBox"), { ssr: false, loading: () => <div className="cb-loading">Ładuję czat…</div> });

export default function ChatWidget({ slug, base, company, suggestions }: { slug: string; base: string; company: string; suggestions: string[] }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button className="chat-fab" type="button" onClick={() => setOpen(true)} aria-label="Zapytaj asystenta">
        <ChatIcon />
        <span className="chat-fab-label">Zapytaj asystenta</span>
      </button>
    );
  }
  return (
    <div className="chat-panel" role="dialog" aria-label={`Czat z asystentem ${company}`}>
      <div className="chat-head">
        <div>
          <b>Asystent {company}</b>
          <small>Asystent AI: odpowiada na podstawie informacji ze strony i może się pomylić</small>
        </div>
        <button className="chat-x" type="button" onClick={() => setOpen(false)} aria-label="Zamknij czat">
          ×
        </button>
      </div>
      <ChatBox
        slug={slug}
        base={base}
        mode="public"
        intro={`Dzień dobry! Jestem asystentem AI ${company}. W czym mogę pomóc?`}
        suggestions={suggestions}
        placeholder="Napisz pytanie…"
      />
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";

import { sendPortalMailAction } from "@/app/admin/actions";
import { Icon } from "@/components/ui/Icon";

export type Sender = { slug: string; address: string };

/** Pisanie maila z adresu portalu. Gdy wysyłka się nie uda, treść zostaje w polu. Bez `to` to nowa wiadomość z adresem i tematem. */
export function Composer({ senders, portal, back, to, mail, source, item, next }: {
  senders: Sender[]; portal: string | null; back: string;
  /** Odbiorca odpowiedzi. */ to?: string; mail?: string; source?: string; item?: string;
  /** Adres po „Wyślij i załatwione”; bez niego przycisku nie ma. */ next?: string;
}) {
  const [state, action, busy] = useActionState(sendPortalMailAction, { error: null });
  const [from, setFrom] = useState(portal ?? "");
  const [text, setText] = useState("");
  const [addr, setAddr] = useState("");
  const [subject, setSubject] = useState("");
  const empty = text.trim().length < 2;
  return (
    <form action={action} className="ib-write">
      <input type="hidden" name="back" value={back} />
      {mail ? <input type="hidden" name="mail" value={mail} /> : null}
      {source ? <><input type="hidden" name="source" value={source} /><input type="hidden" name="item" value={item} /></> : null}
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div className="ib-write-top">
        <label>Od
          {/* Wartość idzie osobnym polem, bo React po wysłaniu formularza cofa listę do pierwszej pozycji. */}
          <input type="hidden" name="portal" value={from} />
          <select value={from} onChange={(e) => setFrom(e.target.value)} required>
            <option value="" disabled>Wybierz portal</option>
            {senders.map((s) => <option key={s.slug} value={s.slug}>{s.address}</option>)}
          </select>
        </label>
        {to ? <p>Do <b>{to}</b></p> : <label>Do<input name="to" type="email" maxLength={254} required value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="adres@firma.pl" /></label>}
      </div>
      {to ? null : <label className="ib-subject">Temat<input name="subject" type="text" maxLength={200} required value={subject} onChange={(e) => setSubject(e.target.value)} /></label>}
      <textarea name="text" aria-label={to ? "Treść odpowiedzi" : "Treść wiadomości"} rows={to ? 2 : 10} maxLength={20000} required value={text} onChange={(e) => setText(e.target.value)} placeholder={to ? "Napisz odpowiedź. Podpis portalu dopisze się sam." : "Podpis portalu dopisze się sam."} />
      {state.error ? <p className="error" role="alert">{state.error}</p> : null}
      <div className="ib-write-act">
        <button type="submit" disabled={busy || empty || !from}><Icon name="send" size={16} />{busy ? "Wysyłam..." : "Wyślij"}</button>
        {next ? <button type="submit" name="close" value="1" className="btn ghost" disabled={busy || empty || !from}>Wyślij i oznacz jako załatwione</button> : null}
      </div>
    </form>
  );
}

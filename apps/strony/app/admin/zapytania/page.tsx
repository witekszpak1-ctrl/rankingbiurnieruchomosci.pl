import { Board, type BoardCard } from "@/components/admin/Board";
import { IcMail, IcPhone } from "@/components/admin/icons";
import { ago, Avatar, OpHead } from "@/components/admin/parts";
import { one, type SearchParams } from "@/lib/page";
import { requireOperator } from "@/lib/panel";
import { listInquiries, ORDER_STATUSES, type Inquiry, type OrderStatus } from "@/lib/store";
import { clip, formatDate } from "@/lib/text";

const STATUS_COLOR: Record<OrderStatus, string> = { nowe: "239 68 68", "w-toku": "245 158 11", zalatwione: "16 185 129" };
const STATUS_HINT: Record<OrderStatus, string> = { nowe: "Czeka na kontakt", "w-toku": "Rozmawiamy albo budujemy", zalatwione: "Zamknięte" };

function InquiryCard({ q }: { q: Inquiry }) {
  const who = q.company || q.name;
  const subject = encodeURIComponent("Twoje zapytanie o aplikację");
  return (
    <div>
      <div className="kc-top">
        <Avatar seed={q.email} text={who} />
        <div>
          <span className="kc-main">{who}</span>
          <span className="kc-sub">{q.company ? `${q.name}, ${q.email}` : q.email}</span>
        </div>
      </div>
      <p className="kc-text">{clip(q.message, 320)}</p>
      {q.message.length > 320 && (
        <details className="kc-note">
          <summary>Całe zapytanie</summary>
          <p className="kc-text" style={{ whiteSpace: "pre-wrap" }}>
            {q.message}
          </p>
        </details>
      )}
      {q.note && <p className="kc-memo">{clip(q.note, 140)}</p>}
      <details className="kc-note">
        <summary>{q.note ? "Zmień notatkę" : "Dodaj notatkę"}</summary>
        <form action="/api/admin/zapytanie" method="post">
          <input type="hidden" name="id" value={q.id} />
          <input type="hidden" name="back" value="/admin/zapytania" />
          <input type="hidden" name="status" value={q.status ?? "nowe"} />
          <textarea name="note" defaultValue={q.note ?? ""} maxLength={1000} placeholder="Np. rozmowa w piątek, wycena 20 tys. zł" aria-label="Notatka" />
          <button className="op-btn op-btn-sm" type="submit">
            Zapisz notatkę
          </button>
        </form>
      </details>
      <div className="kc-foot">
        <span title={formatDate(new Date(q.createdAt))}>{ago(q.createdAt)}</span>
        <a className="kc-ic" href={`mailto:${q.email}?subject=${subject}`} title={`Odpisz: ${q.email}`} aria-label={`Odpisz na ${q.email}`}>
          <IcMail />
        </a>
        {q.phone && (
          <a className="kc-ic" href={`tel:${q.phone.replace(/[^\d+]/g, "")}`} title={`Zadzwoń: ${q.phone}`} aria-label={`Zadzwoń: ${q.phone}`}>
            <IcPhone />
          </a>
        )}
      </div>
    </div>
  );
}

/** Zapytania ze strony /aplikacje na tablicy: nowe, w toku, załatwione. */
export default async function AdminZapytania({ searchParams }: { searchParams: SearchParams }) {
  await requireOperator();
  const sp = await searchParams;
  const list = await listInquiries();
  const cards: BoardCard[] = list.map((q) => ({ id: q.id, col: q.status ?? "nowe", node: <InquiryCard q={q} /> }));
  const waiting = list.filter((q) => (q.status ?? "nowe") === "nowe");
  const oldest = waiting.length ? Math.min(...waiting.map((q) => q.createdAt)) : null;

  return (
    <>
      <OpHead
        title="Aplikacje na zamówienie"
        desc={
          <>
            Zapytania z formularza na stronie <a href="/aplikacje">/aplikacje</a>. Przeciągnij kartę do W toku albo Załatwione.
          </>
        }
      />

      {one(sp.zapisano) && (
        <p className="op-msg op-msg-ok" role="status">
          Zapisano.
        </p>
      )}

      <div className="op-sum">
        <span>
          Nowe: <b>{waiting.length}</b>
        </span>
        {oldest && (
          <span>
            Najstarsze czeka: <b>{ago(oldest)}</b>
          </span>
        )}
        <span>
          Razem: <b>{list.length}</b>
        </span>
      </div>

      <Board
        cols={ORDER_STATUSES.map((s) => ({ id: s.id, label: s.label, hint: STATUS_HINT[s.id], color: STATUS_COLOR[s.id] }))}
        cards={cards}
        endpoint="/api/admin/zapytanie"
        field="status"
        empty="Brak zapytań"
        fill
      />
    </>
  );
}

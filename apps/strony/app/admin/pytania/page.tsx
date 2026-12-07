import { Board, type BoardCard } from "@/components/admin/Board";
import { IcMail, IcPhone, IcWa } from "@/components/admin/icons";
import { ago, Avatar, OpHead, Tag } from "@/components/admin/parts";
import { siteUrl } from "@/lib/config";
import { listProspects, waNumber, type Prospect } from "@/lib/crm";
import { one, type SearchParams } from "@/lib/page";
import { requireOperator } from "@/lib/panel";
import { listOrders, ORDER_KINDS, ORDER_STATUSES, type OrderMsg, type OrderStatus } from "@/lib/store";
import { clip, formatDate } from "@/lib/text";

const KIND_COLOR: Record<string, string> = { kupuje: "16 185 129", pytanie: "37 99 235", poprawki: "234 88 12", rezygnacja: "148 163 184" };
const STATUS_COLOR: Record<OrderStatus, string> = { nowe: "239 68 68", "w-toku": "245 158 11", zalatwione: "16 185 129" };
const STATUS_HINT: Record<OrderStatus, string> = { nowe: "Czeka na odpowiedź", "w-toku": "Odpisaliśmy, sprawa trwa", zalatwione: "Zamknięte" };

function QuestionCard({ o, p }: { o: OrderMsg; p?: Prospect }) {
  const kind = ORDER_KINDS.find((x) => x.id === o.kind)?.label ?? o.kind;
  const phone = p?.phone ?? "";
  const wa = phone && p?.consents?.whatsapp ? waNumber(phone) : "";
  const subject = encodeURIComponent(`Twoja strona ${o.slug}`);
  return (
    <div>
      <div className="kc-top">
        <Avatar seed={p?.domain ?? o.slug} text={p?.domain ?? o.slug} />
        <div>
          <a className="kc-main" href={p ? `/admin/klienci/${p.id}` : `${siteUrl("", o.slug)}/panel`}>
            {p?.domain ?? o.slug}
          </a>
          <span className="kc-sub">{o.name || p?.name || o.email}</span>
        </div>
      </div>
      <div className="kc-tags">
        <Tag color={KIND_COLOR[o.kind] ?? "100 116 139"}>{kind}</Tag>
      </div>
      <p className="kc-text">{o.message ? clip(o.message, 220) : <span className="ui-muted">(bez treści)</span>}</p>
      {o.note && <p className="kc-memo">{clip(o.note, 140)}</p>}
      <details className="kc-note">
        <summary>{o.note ? "Zmień notatkę" : "Dodaj notatkę"}</summary>
        <form action="/api/admin/pytanie" method="post">
          <input type="hidden" name="id" value={o.id} />
          <input type="hidden" name="back" value="/admin/pytania" />
          <input type="hidden" name="status" value={o.status ?? "nowe"} />
          <textarea name="note" defaultValue={o.note ?? ""} maxLength={1000} placeholder="Np. odpisałem mailem, czekam na logo" aria-label="Notatka" />
          <button className="op-btn op-btn-sm" type="submit">
            Zapisz notatkę
          </button>
        </form>
      </details>
      <div className="kc-foot">
        <span title={formatDate(new Date(o.createdAt))}>{ago(o.createdAt)}</span>
        <a className="kc-ic" href={`mailto:${o.email}?subject=${subject}`} title={`Odpisz: ${o.email}`} aria-label={`Odpisz na ${o.email}`}>
          <IcMail />
        </a>
        {phone && p?.consents?.phone && (
          <a className="kc-ic" href={`tel:${phone.replace(/[^\d+]/g, "")}`} title={`Zadzwoń: ${phone}`} aria-label={`Zadzwoń: ${phone}`}>
            <IcPhone />
          </a>
        )}
        {wa && (
          <a className="kc-ic wa" href={`https://wa.me/${wa}`} target="_blank" rel="noopener" title="WhatsApp" aria-label="WhatsApp">
            <IcWa />
          </a>
        )}
      </div>
    </div>
  );
}

/** Pytania i prośby klientów z panelu "Zamów tę stronę" na tablicy: nowe, w toku, załatwione. */
export default async function AdminPytania({ searchParams }: { searchParams: SearchParams }) {
  await requireOperator();
  const sp = await searchParams;
  const strona = one(sp.strona) ?? "";
  const [orders, prospects] = await Promise.all([listOrders(), listProspects()]);
  const bySlug = new Map(prospects.filter((p) => p.slug).map((p) => [p.slug!, p]));
  const list = orders.filter((o) => !strona || o.slug === strona);
  const cards: BoardCard[] = list.map((o) => ({ id: o.id, col: o.status ?? "nowe", node: <QuestionCard o={o} p={bySlug.get(o.slug)} /> }));
  const waiting = list.filter((o) => (o.status ?? "nowe") === "nowe");
  const oldest = waiting.length ? Math.min(...waiting.map((o) => o.createdAt)) : null;

  return (
    <>
      <OpHead title="Pytania klientów" desc="Wiadomości z panelu zamówienia: pytania, poprawki, chęć zakupu i rezygnacje. Przeciągnij kartę do W toku albo Załatwione.">
        {strona && (
          <a className="op-btn-o" href="/admin/pytania">
            Pokaż wszystkie strony
          </a>
        )}
      </OpHead>

      {one(sp.zapisano) && (
        <p className="op-msg op-msg-ok" role="status">
          Zapisano.
        </p>
      )}

      <div className="op-sum">
        <span>
          Bez odpowiedzi: <b>{waiting.length}</b>
        </span>
        {oldest && (
          <span>
            Najstarsze czeka: <b>{ago(oldest)}</b>
          </span>
        )}
        <span>
          Razem: <b>{list.length}</b>
        </span>
        {strona && (
          <span>
            Strona: <b>{strona}</b>
          </span>
        )}
      </div>

      <Board
        cols={ORDER_STATUSES.map((s) => ({ id: s.id, label: s.label, hint: STATUS_HINT[s.id], color: STATUS_COLOR[s.id] }))}
        cards={cards}
        endpoint="/api/admin/pytanie"
        field="status"
        empty="Brak wiadomości"
        fill
      />
    </>
  );
}

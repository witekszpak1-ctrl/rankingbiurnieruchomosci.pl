import Link from "next/link";

import { when } from "@/components/admin";
import { AWARD_MAIL_DAILY_LIMIT, AWARD_MAIL_PORTAL, SKIP_LABEL, awardMailContent, unsubscribeUrl, type Recipient, type SkipReason } from "@/lib/award-mail";
import { loadAwardMailData, type AwardMailData } from "@/lib/award-mail-repo";
import { AWARD } from "@/lib/awards";
import { inCity } from "@/lib/cities";
import { SITE_URL, formatDate } from "@/lib/format";
import { operator } from "@/lib/legal";
import { currentPortal } from "@/lib/portal";

export const dynamic = "force-dynamic";
export const metadata = { title: "Maile do laureatów" };

function Row({ r, i }: { r: Recipient & { reason?: SkipReason }; i?: number }) {
  return (
    <tr>
      {i !== undefined ? <td className="num">{i + 1}</td> : null}
      <td>
        <Link href={`/${r.citySlug}/${r.slug}`}>{r.name}</Link>
      </td>
      <td>{r.cityName}</td>
      <td className="num">{r.place}.</td>
      <td>{r.email || <span className="note">brak</span>}</td>
      {r.reason ? <td className="note">{SKIP_LABEL[r.reason]}</td> : null}
    </tr>
  );
}

export default async function AwardMailPage() {
  if (currentPortal().slug !== AWARD_MAIL_PORTAL) {
    return (
      <>
        <h1>Maile do laureatów</h1>
        <p className="note">Na razie tylko w portalu biur nieruchomości (decyzja właściciela z 3.12.2026).</p>
      </>
    );
  }
  let data: AwardMailData;
  try {
    data = await loadAwardMailData();
  } catch (e) {
    return (
      <>
        <h1>Maile do laureatów</h1>
        <div className="alert bad">Nie udało się wczytać danych: {e instanceof Error ? e.message : "błąd bazy"}.</div>
      </>
    );
  }
  const { queue, skipped, sent } = data;
  const next = queue.slice(0, AWARD_MAIL_DAILY_LIMIT);
  const days = Math.ceil(queue.length / AWARD_MAIL_DAILY_LIMIT);
  const secret = process.env.ADMIN_SESSION_SECRET ?? "brak-klucza";
  const op = operator();
  const example = queue[0]
    ? awardMailContent(queue[0], {
        siteUrl: SITE_URL,
        inCity: inCity(queue[0].cityName),
        date: formatDate(new Date()),
        edition: AWARD.edition,
        operatorName: op.name,
        operatorAddress: op.address,
        unsubscribeUrl: unsubscribeUrl(SITE_URL, queue[0].email, secret),
      })
    : null;
  const reasons = new Map<SkipReason, number>();
  for (const s of skipped) reasons.set(s.reason, (reasons.get(s.reason) ?? 0) + 1);

  return (
    <>
      <h1>Maile do laureatów Wyróżnień</h1>
      <div className="alert warn">
        <strong>Maile z odznaką do biur z 1. miejsca wysyła panel flyilo:</strong>{" "}
        <a href="https://flyilo.com/admin/wysylka/laureaci">lista biur i stan wysyłki</a>. Ta strona to starszy podgląd innego maila (pierwsza trójka
        w mieście). Z niej nic nie wychodzi, a jej liczniki nie obejmują maili wysłanych z flyilo.
      </div>
      <p className="note">
        Jeden mail do każdej firmy z pierwszej trójki w mieście (ta sama lista co na stronie <Link href={AWARD.path}>{AWARD.title}</Link>), najwyżej{" "}
        {AWARD_MAIL_DAILY_LIMIT} dziennie, w dni robocze. Treść: miejsce w rankingu, skąd mamy dane i jak poprawić albo usunąć wpis.
        Bez oferty. Kolejność: najpierw 1. miejsca, potem 2. i 3., w każdej grupie od największych miast.
      </p>
      {!data.tablesReady ? (
        <p className="note">Tabel wysyłki jeszcze nie ma (migracja db/migrations/0025_award_mails.sql), więc nie widać historii ani listy wypisanych.</p>
      ) : null}

      <div className="stats">
        <div className="stat">
          <b>{data.laureates}</b>
          <span>firm z pierwszej trójki</span>
        </div>
        <div className="stat">
          <b>{queue.length}</b>
          <span>do wysłania</span>
        </div>
        <div className="stat">
          <b>{skipped.length}</b>
          <span>pominiętych</span>
        </div>
        <div className="stat">
          <b>{days}</b>
          <span>dni wysyłki po {AWARD_MAIL_DAILY_LIMIT}</span>
        </div>
        <div className="stat">
          <b>{sent.length}</b>
          <span>wysłanych (dziś {data.sentToday})</span>
        </div>
      </div>

      {example ? (
        <>
          <h2>Przykładowy mail (pierwszy z kolejki)</h2>
          <div className="tablewrap" style={{ padding: "12px 16px" }}>
            <p style={{ margin: "0 0 4px" }}>
              <span className="note">Do:</span> {queue[0].email}
            </p>
            <p style={{ margin: "0 0 10px" }}>
              <span className="note">Temat:</span> <strong>{example.subject}</strong>
            </p>
            <pre style={{ whiteSpace: "pre-wrap", margin: 0, font: "inherit", lineHeight: 1.5 }}>{example.text}</pre>
          </div>
        </>
      ) : null}

      <h2>Pierwszy dzień wysyłki ({next.length})</h2>
      <div className="tablewrap">
        <table className="tight">
          <thead>
            <tr>
              <th className="num">#</th>
              <th>Firma</th>
              <th>Miasto</th>
              <th className="num">Miejsce</th>
              <th>Adres</th>
            </tr>
          </thead>
          <tbody>
            {next.map((r, i) => (
              <Row key={r.brandId} r={r} i={i} />
            ))}
          </tbody>
        </table>
      </div>

      {queue.length > next.length ? (
        <details style={{ margin: "16px 0" }}>
          <summary>Cała kolejka ({queue.length})</summary>
          <div className="tablewrap">
            <table className="tight">
              <thead>
                <tr>
                  <th className="num">#</th>
                  <th>Firma</th>
                  <th>Miasto</th>
                  <th className="num">Miejsce</th>
                  <th>Adres</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((r, i) => (
                  <Row key={r.brandId} r={r} i={i} />
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ) : null}

      <h2>Pominięte ({skipped.length})</h2>
      <p className="note">{[...reasons.entries()].map(([k, n]) => `${SKIP_LABEL[k]}: ${n}`).join(" · ") || "Nikt nie jest pominięty."}</p>
      {skipped.length ? (
        <details style={{ margin: "8px 0 16px" }}>
          <summary>Pokaż pominięte</summary>
          <div className="tablewrap">
            <table className="tight">
              <thead>
                <tr>
                  <th>Firma</th>
                  <th>Miasto</th>
                  <th className="num">Miejsce</th>
                  <th>Adres</th>
                  <th>Powód</th>
                </tr>
              </thead>
              <tbody>
                {skipped.map((r) => (
                  <Row key={r.brandId} r={{ ...r, email: r.email ?? "" }} />
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ) : null}

      {sent.length ? (
        <>
          <h2>Wysłane ({sent.length})</h2>
          <div className="tablewrap">
            <table className="tight">
              <thead>
                <tr>
                  <th>Kiedy</th>
                  <th>Adres</th>
                  <th>Miasto</th>
                  <th className="num">Miejsce</th>
                  <th>Stan</th>
                </tr>
              </thead>
              <tbody>
                {sent.slice(0, 200).map((s) => (
                  <tr key={s.brandId}>
                    <td>{when(s.sentAt)}</td>
                    <td>{s.email}</td>
                    <td>{s.cityName}</td>
                    <td className="num">{s.place}.</td>
                    <td>{s.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </>
  );
}

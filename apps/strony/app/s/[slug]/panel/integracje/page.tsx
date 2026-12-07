import { domain } from "@/lib/config";
import { one, type SearchParams } from "@/lib/page";
import { panelCtx } from "@/lib/panel";
import { formatDate } from "@/lib/text";
import { GROUP_LABEL, needsConsent, TRACKERS, type TrackerGroup, type TrackerId } from "@/lib/tracking";

const BAD: Record<TrackerId, string> = {
  ga4: "To nie wygląda na identyfikator Google Analytics 4. Zaczyna się od G-, np. G-AB12CD34EF.",
  gtm: "To nie wygląda na identyfikator Google Tag Manager. Zaczyna się od GTM-, np. GTM-AB12CD3.",
  gads: "To nie wygląda na identyfikator Google Ads. Zaczyna się od AW- i ma same cyfry, np. AW-123456789.",
  meta: "To nie wygląda na identyfikator piksela Meta. To sam ciąg cyfr (zwykle 15 albo 16). Możesz też wkleić cały kod piksela.",
  tiktok: "To nie wygląda na identyfikator piksela TikTok. To ok. 20 znaków: wielkie litery i cyfry. Możesz też wkleić cały kod piksela.",
  gsc: 'Nie znaleźliśmy kodu weryfikacji Google. Wklej cały znacznik <meta name="google-site-verification" ...> albo sam kod z content="...".',
  bing: 'Nie znaleźliśmy kodu weryfikacji Bing. Wklej cały znacznik <meta name="msvalidate.01" ...> albo sam kod (32 znaki).',
};

const GROUP_HINT: Record<TrackerGroup, string> = {
  statystyki: "Ładują się dopiero po zgodzie odwiedzającego na statystyki w banerze cookies.",
  reklamy: "Ładują się dopiero po zgodzie na marketing. Po wysłaniu formularza na stronie wysyłamy zdarzenie zgłoszenia (Lead), żeby reklamy uczyły się na prawdziwych klientach.",
  weryfikacja: "Potwierdzenie, że strona jest Twoja. To tylko znacznik w kodzie strony, nie zbiera danych i nie potrzebuje zgody.",
};

/** Kody śledzące strony klienta: Google Analytics, Tag Manager, Google Ads, piksele Meta i TikTok oraz weryfikacja w Google i Bing. */
export default async function Integracje({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SearchParams }) {
  const { entry, site, panel } = await panelCtx(params);
  const sp = await searchParams;
  const tracking = entry.stored?.tracking ?? null;
  const blad = one(sp.blad) ?? "";
  const badFields = blad.split(",").filter((b): b is TrackerId => TRACKERS.some((t) => t.id === b));
  const address = domain() ? `https://${site.slug}.${domain()}` : null;
  const groups = Object.keys(GROUP_LABEL) as TrackerGroup[];
  const active = TRACKERS.filter((t) => tracking?.[t.id]).length;

  return (
    <>
      <h1>Integracje i piksele</h1>
      <p className="desc">
        Wklej identyfikator albo cały kod skopiowany z Google, Meta czy TikToka. Sami wyciągniemy z niego właściwy numer i wstawimy na stronę oficjalny kod, więc nic się nie
        rozjedzie i strona dalej będzie szybka.
      </p>

      {one(sp.zapisano) && !badFields.length && (
        <div className="ok" role="status" style={{ marginBottom: 14 }}>
          Zapisano. Kody działają na stronie od razu{needsConsent(tracking) ? ", a odwiedzający zobaczą baner zgody na pliki cookie" : ""}.
        </div>
      )}
      {blad === "demo" && (
        <div className="err" role="alert" style={{ marginBottom: 14 }}>
          To wersja demo, kodów nie da się tu zapisać. Po zakupie strony wkleisz je w tym samym miejscu.
        </div>
      )}
      {badFields.length > 0 && (
        <div className="err" role="alert" style={{ marginBottom: 14 }}>
          {badFields.map((b) => (
            <div key={b}>{BAD[b]}</div>
          ))}
          <div style={{ marginTop: 6 }}>
            {badFields.length === 1 ? "To pole zostało bez zmian" : "Te pola zostały bez zmian"}, pozostałe kody zapisaliśmy. Popraw i zapisz jeszcze raz.
          </div>
        </div>
      )}

      <div className="tiles" style={{ marginBottom: 18 }}>
        <div className="tile">
          <div className="v">{active}</div>
          <div className="l">aktywnych kodów</div>
        </div>
        <div className="tile">
          <div className="v">{needsConsent(tracking) ? "Tak" : "Nie"}</div>
          <div className="l">baner zgody na cookies</div>
        </div>
        <div className="tile">
          <div className="v" style={{ fontSize: 17, paddingTop: 5 }}>{tracking?.updatedAt ? formatDate(new Date(tracking.updatedAt)) : "-"}</div>
          <div className="l">ostatnia zmiana</div>
        </div>
      </div>

      <form action="/api/integracje" method="post" autoComplete="off">
        <input type="hidden" name="slug" value={site.slug} />
        <input type="hidden" name="back" value={`${panel}/integracje`} />
        {groups.map((g) => (
          <div className="box" key={g}>
            <h2>{GROUP_LABEL[g]}</h2>
            <p className="hint">{GROUP_HINT[g]}</p>
            <div className="fields">
              {TRACKERS.filter((t) => t.group === g).map((t) => {
                const value = tracking?.[t.id] ?? "";
                return (
                  <label key={t.id} id={`t-${t.id}`} className={`trk${badFields.includes(t.id) ? " trk-bad" : ""}`}>
                    <span className="trk-top">
                      {t.label}
                      {value ? <span className="chip chip-green">aktywny</span> : <span className="chip">brak</span>}
                    </span>
                    <input
                      name={t.id}
                      defaultValue={value}
                      placeholder={t.placeholder}
                      spellCheck={false}
                      disabled={entry.demo}
                      aria-invalid={badFields.includes(t.id) || undefined}
                    />
                    <span className="trk-hint">
                      {t.where}.{" "}
                      <a href={t.href} target="_blank" rel="noopener">
                        Otwórz ↗
                      </a>
                    </span>
                  </label>
                );
              })}
            </div>
            {g === "weryfikacja" && (
              <p className="trk-hint" style={{ margin: "12px 0 0" }}>
                W Search Console wybierz typ usługi „Prefiks URL” i wpisz adres {address ? <b>{address}</b> : "strony (dostaniesz go po publikacji)"}. Po zapisaniu kodu tutaj
                kliknij „Zweryfikuj” w Google.
              </p>
            )}
          </div>
        ))}
        <p style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", margin: "0 0 18px" }}>
          <button className="btn-p" type="submit" disabled={entry.demo}>
            Zapisz kody
          </button>
          <span className="trk-hint">Żeby wyłączyć kod, wyczyść pole i zapisz.</span>
        </p>
      </form>

      <div className="box">
        <h2>Jak to działa na stronie</h2>
        <ul className="trk-list">
          <li>Gdy dodasz choć jeden kod statystyk albo reklam, na stronie pojawia się baner zgody na pliki cookie z równie widocznymi przyciskami „Akceptuję wszystkie” i „Tylko niezbędne”.</li>
          <li>Do czasu zgody nic się nie ładuje. Google dostaje sygnał braku zgody (tryb zgody v2), a piksele Meta i TikTok nie startują wcale.</li>
          <li>Odwiedzający może w każdej chwili zmienić decyzję linkiem „Ustawienia cookies” w stopce strony.</li>
          <li>Nasze własne statystyki w panelu działają bez plików cookie, więc nie zależą od tych kodów.</li>
        </ul>
      </div>
    </>
  );
}

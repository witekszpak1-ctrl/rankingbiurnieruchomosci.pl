import { IcKey } from "@/components/admin/icons";
import { OpHead, Tag } from "@/components/admin/parts";
import { dailyGenerationLimit, dailyScraperLimit, domain, isProd, mailReady, operators } from "@/lib/config";
import { storageHealth } from "@/lib/db";
import { one, type SearchParams } from "@/lib/page";
import { requireOperator } from "@/lib/panel";
import { liteScrapeBalance, scraperUsage } from "@/lib/scrapers";
import { KEY_GROUPS, keyStatuses, type KeyStatus } from "@/lib/settings";
import { formatDate } from "@/lib/text";

/** Komunikat po zapisie, usunięciu albo sprawdzeniu klucza (kody z /api/admin/ustawienia, bez treści z zewnętrznych usług). */
function resultText(name: string, wynik: string): { cls: "ok" | "bad" | "info"; text: string } | null {
  const test: Record<string, { cls: "ok" | "bad" | "info"; text: string }> = {
    ok: { cls: "ok", text: "Klucz działa." },
    zly: { cls: "bad", text: "Usługa odrzuciła klucz. Sprawdź, czy skopiowałeś go w całości." },
    dostep:
      name === "PAGESPEED_API_KEY"
        ? { cls: "bad", text: "Klucz istnieje, ale w projekcie Google Cloud nie jest włączone PageSpeed Insights API albo klucz ma ograniczenie do innego API." }
        : { cls: "info", text: "Klucz jest poprawny, ale nie ma uprawnień do tego sprawdzenia. Sprawdź uprawnienia klucza w panelu usługi." },
    limit:
      name === "LITESCRAPE_API_KEY"
        ? { cls: "bad", text: "Klucz jest poprawny, ale w LiteScrape skończyło się saldo albo miesięczny przydział. Doładuj konto w panelu LiteScrape." }
        : { cls: "info", text: "Usługa chwilowo ogranicza liczbę zapytań. Sprawdź za minutę." },
    siec: { cls: "info", text: "Nie udało się połączyć z usługą. Spróbuj jeszcze raz." },
    brak: { cls: "info", text: "Brak klucza do sprawdzenia." },
  };
  if (name.startsWith("SMTP_")) {
    Object.assign(test, {
      ok: { cls: "ok", text: "Połączenie z serwerem poczty działa, logowanie udane." },
      zly: { cls: "bad", text: "Serwer poczty odrzucił login albo hasło." },
      dostep: { cls: "bad", text: "Serwer wymaga hasła aplikacji (np. Gmail z weryfikacją dwuetapową). Utwórz je w ustawieniach konta i wklej zamiast zwykłego hasła." },
      szyfrowanie: { cls: "bad", text: "Nie udało się nawiązać szyfrowanego połączenia. Sprawdź port: 465 (SSL/TLS) albo 587 (STARTTLS)." },
      siec: { cls: "bad", text: "Nie udało się połączyć z serwerem poczty. Sprawdź adres serwera i port." },
      "smtp-brak": { cls: "info", text: "Uzupełnij serwer, login i hasło, wtedy sprawdzimy połączenie." },
    });
  }
  const mail: Record<string, { cls: "ok" | "bad" | "info"; text: string }> = {
    wyslany: { cls: "ok", text: "Wysłaliśmy próbny mail do firm (z dopiskiem [PRÓBA]) na Twój adres. Sprawdź skrzynkę, także folder spam." },
    brak: { cls: "bad", text: "Najpierw wpisz swój adres w polu \u201eTwój e-mail (operator)\u201d niżej i kliknij Zapisz." },
    blad: { cls: "bad", text: "Serwer poczty nie przyjął maila. Szczegóły błędu są w zakładce Poczta." },
    testowy: { cls: "info", text: "Poczta nie jest jeszcze ustawiona, mail został tylko w zakładce Poczta." },
  };
  if (wynik.startsWith("mail-")) return mail[wynik.slice(5)] ?? null;
  if (wynik === "zapisano") return { cls: "ok", text: name.startsWith("SMTP_") || name === "MAIL_FROM" ? "Zapisano." : "Zapisano. Klucz działa od razu, bez restartu serwera." };
  if (wynik === "usunieto") return { cls: "info", text: "Usunięto klucz z panelu. Jeśli jest ustawiony na serwerze, działa ten z serwera." };
  if (wynik.startsWith("zapisano-")) {
    const t = test[wynik.slice(9)];
    return t && { cls: t.cls, text: `Zapisano. ${t.text}` };
  }
  if (wynik.startsWith("test-")) return test[wynik.slice(5)] ?? null;
  const err: Record<string, string> = {
    pusty: "Wklej wartość przed zapisaniem.",
    format: "To nie wygląda na właściwy klucz (zły początek albo format). Sprawdź, czy wkleiłeś właściwą wartość.",
    dlugi: "Wartość jest za długa.",
    sekret: "Serwer nie ma sekretu (STRONY_SESSION_SECRET), więc nie może bezpiecznie zapisać klucza.",
  };
  if (wynik.startsWith("blad-")) return { cls: "bad", text: err[wynik.slice(5)] ?? "Nie udało się zapisać." };
  return null;
}

function KeyRow({ k, result }: { k: KeyStatus; result: ReturnType<typeof resultText> }) {
  const state =
    k.source === "panel" ? (
      <Tag color="16 185 129">ustawiony w panelu</Tag>
    ) : k.source === "serwer" ? (
      <Tag color="37 99 235">ustawiony na serwerze</Tag>
    ) : (
      <Tag color="245 158 11">brak</Tag>
    );
  return (
    <div className="op-key" id={`k-${k.name}`}>
      <div>
        <h3>
          {k.label} {state}
        </h3>
        <p>{k.what}</p>
        <p className="op-key-meta">
          <code>{k.name}</code>
          {k.shown && <> · {k.shown}</>}
          {k.setAt && (
            <>
              {" "}
              · zmieniony {formatDate(new Date(k.setAt))}
              {k.by ? ` przez ${k.by}` : ""}
            </>
          )}
        </p>
        {k.unreadable && <p className="op-key-meta" style={{ color: "#b91c1c" }}>Zapisanego klucza nie da się odczytać (zmienił się sekret serwera). Wpisz go ponownie.</p>}
        {k.how && (
          <a className="op-key-how" href={k.how.href} target="_blank" rel="noopener">
            {k.how.text} ↗
          </a>
        )}
      </div>
      <form action="/api/admin/ustawienia" method="post" autoComplete="off">
        <input type="hidden" name="name" value={k.name} />
        <input
          className="op-input"
          name="value"
          type={k.secret ? "password" : "text"}
          autoComplete={k.secret ? "new-password" : "off"}
          spellCheck={false}
          placeholder={k.source ? (k.secret ? "Wklej nowy, żeby zmienić" : (k.shown ?? k.placeholder)) : k.placeholder}
          aria-label={`${k.label}: nowa wartość`}
        />
        <button className="op-btn" type="submit" name="akcja" value="zapisz">
          Zapisz
        </button>
        {k.testable && k.source && (
          <button className="op-btn-o" type="submit" name="akcja" value="sprawdz" formNoValidate>
            Sprawdź
          </button>
        )}
        {k.inPanel && (
          <button className="op-btn-o op-btn-danger" type="submit" name="akcja" value="usun" formNoValidate>
            Usuń z panelu
          </button>
        )}
        {result && <div className={`op-key-res ${result.cls}`}>{result.text}</div>}
      </form>
    </div>
  );
}

/** Klucze API (wpisywane tutaj) i ustawienia serwera (tylko podgląd, zmienia się je w Coolify). Wartości kluczy nigdy nie są pokazywane. */
export default async function AdminUstawienia({ searchParams }: { searchParams: SearchParams }) {
  const me = await requireOperator();
  const sp = await searchParams;
  const [keys, health, usage] = await Promise.all([keyStatuses(), storageHealth(), scraperUsage().catch(() => null)]);
  const balance = keys.some((k) => k.name === "LITESCRAPE_API_KEY" && k.source) ? await liteScrapeBalance() : null;
  const target = one(sp.k) ?? "";
  const wynik = one(sp.wynik) ?? "";
  const byName = new Map(keys.map((k) => [k.name, k]));
  const server = [
    { name: "STRONY_DATABASE_URL", ok: health.ok && health.name === "postgres", state: health.name === "postgres" ? (health.ok ? "działa" : "błąd") : "plik na dysku", what: "Baza Postgres. Bez niej dane lądują w pliku na dysku serwera." },
    { name: "STRONY_SESSION_SECRET", ok: Boolean(process.env.STRONY_SESSION_SECRET && process.env.STRONY_SESSION_SECRET.length >= 32), state: "", what: "Sekret sesji i szyfrowania kluczy z tej strony (min. 32 znaki)." },
    { name: "STRONY_OPERATORS", ok: operators().length > 0, state: operators().length ? `${operators().length} adres(y)` : "pusta", what: "Adresy e-mail operatorów. Tylko oni widzą ten panel." },
    { name: "STRONY_DOMENA", ok: Boolean(domain()), state: domain() || "brak", what: "Domena serwisu. Strony klientów dostają subdomeny." },
    { name: "STRONY_URL", ok: Boolean(process.env.STRONY_URL), state: process.env.STRONY_URL ? "ustawiony" : "z nagłówków", what: "Pełny adres serwisu do linków w mailach i powrotów ze Stripe." },
    { name: "STRONY_LIMIT_DZIENNY", ok: true, state: String(dailyGenerationLimit()), what: "Ile stron dziennie może zrobić AI (ochrona kredytów API)." },
    { name: "STRONY_LIMIT_SKRAPERY", ok: true, state: String(dailyScraperLimit()), what: "Ile płatnych zapytań do LiteScrape i Serper dziennie (analizę może zamówić każdy z landingu)." },
  ];

  return (
    <>
      <OpHead
        title="Ustawienia i klucze"
        desc="Klucze do usług wpisujesz tutaj: zapisują się zaszyfrowane w bazie i działają od razu. Po zapisaniu nie da się ich podejrzeć, można je tylko zmienić albo usunąć."
      >
        <span className="op-chip">
          <IcKey className="" /> Tryb: {isProd ? "produkcja" : "lokalny"}
        </span>
      </OpHead>

      {!health.ok && <p className="op-msg op-msg-err">{health.error}</p>}

      <div className="op-keys">
        {KEY_GROUPS.map((g) => (
          <section key={g.title} className="op-card op-flush">
            <div className="op-card-h" style={{ paddingBottom: 4 }}>
              <h2>{g.title}</h2>
            </div>
            {g.keys.map((d) => {
              const k = byName.get(d.name)!;
              return <KeyRow key={d.name} k={k} result={target === d.name ? resultText(d.name, wynik) : null} />;
            })}
            {g.keys.some((d) => d.name === "SMTP_PASS") && (
              <form className="op-key-usage" action="/api/admin/ustawienia" method="post">
                <input type="hidden" name="name" value="SMTP_PASS" />
                <span>{mailReady() ? "Poczta ustawiona. Maile wychodzą przez Twój serwer SMTP." : "Bez kompletu ustawień maile zostają w zakładce Poczta i nic nie wychodzi."}</span>
                {mailReady() && (
                  <button className="op-btn-o" type="submit" name="akcja" value="probny">
                    Wyślij próbny mail na {me.includes("@") ? me : operators().join(", ") || "Twój e-mail (operator)"}
                  </button>
                )}
              </form>
            )}
            {g.keys.some((d) => d.name === "LITESCRAPE_API_KEY") && usage && (
              <div className="op-key-usage">
                <span>
                  Dziś: <b>{usage.today}</b> z {usage.limit} zapytań
                </span>
                <span>
                  W tym miesiącu: <b>{usage.month.litescrape}</b> LiteScrape, <b>{usage.month.serper}</b> Serper (ok.{" "}
                  {usage.month.usd.toLocaleString("pl-PL", { style: "currency", currency: "USD", maximumFractionDigits: 2 })})
                </span>
                {balance?.remaining != null && (
                  <span>
                    Saldo LiteScrape: <b>{balance.remaining.toLocaleString("pl-PL")}</b> zapytań
                  </span>
                )}
                {usage.off.map((o) => (
                  <span key={o.provider} style={{ color: "#b91c1c" }}>
                    {o.provider === "litescrape" ? "LiteScrape" : "Serper"} wstrzymany na 15 minut: {o.why}
                  </span>
                ))}
              </div>
            )}
          </section>
        ))}

        <section className="op-card op-flush">
          <div className="op-card-h">
            <h2>Ustawienia serwera</h2>
            <span className="ui-small">Tylko podgląd. Zmienia się je w Coolify, w ustawieniach aplikacji.</span>
          </div>
          <div className="ui-table-wrap" style={{ marginTop: 10 }}>
            <table className="ui-table">
              <tbody>
                {server.map((r) => (
                  <tr key={r.name}>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <code>{r.name}</code>
                    </td>
                    <td>
                      <Tag color={r.ok ? "16 185 129" : "245 158 11"}>{r.state || (r.ok ? "ustawiony" : "brak")}</Tag>
                    </td>
                    <td className="ui-small">{r.what}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}

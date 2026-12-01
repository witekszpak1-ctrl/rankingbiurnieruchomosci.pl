import Link from "next/link";

import { EarningsCalc } from "@/components/site/EarningsCalc";
import { Icon, type IconName } from "@/components/ui/Icon";
import { formatPln } from "@/lib/affiliate";
import { currentTerms } from "@/lib/affiliate-repo";
import { loadPublicPlans } from "@/lib/plans";

export const metadata = { title: "Program partnerski: 20% dożywotnio" };
export const dynamic = "force-dynamic";

const WHO: { icon: IconName; t: string; p: string }[] = [
  { icon: "chart", t: "Agencje marketingowe", p: "Dodaj raport widoczności w AI do oferty dla klientów i zarabiaj co miesiąc na każdym pakiecie." },
  { icon: "globe", t: "Freelancerzy: SEO, strony, reklamy", p: "Twoi klienci pytają o ChatGPT i Gemini. Daj im narzędzie, które pokazuje prawdziwe odpowiedzi." },
  { icon: "users", t: "Doradcy i znajomi przedsiębiorcy", p: "Znasz firmy, które walczą o klientów? Jeden link wystarczy, resztą zajmujemy się my." },
];

export default async function PartnerInfo() {
  const [t, plans] = await Promise.all([currentTerms().catch(() => null), loadPublicPlans()]);
  const pct = t ? t.rateBps / 100 : 20;
  const paid = plans.filter((p) => p.priceGrosze > 0).map((p) => ({ id: p.id, name: p.name, priceGrosze: p.priceGrosze, pricePrefix: p.pricePrefix }));
  const tiles: { icon: IconName; label: string; value: string; note: string }[] = [
    { icon: "wallet", label: "Prowizja", value: `${pct}%`, note: "od każdej płatności netto klienta" },
    { icon: "users", label: "Jak długo", value: "dożywotnio", note: "klient jest przypisany do Ciebie na stałe" },
    ...(t
      ? [
          { icon: "clock" as const, label: "Pamiętamy kliknięcie", value: `${t.cookieDays} dni`, note: "od kliknięcia Twojego linku" },
          { icon: "gift" as const, label: "Wypłata", value: `od ${formatPln(t.minPayoutGrosze)}`, note: "przelewem raz w miesiącu" },
        ]
      : []),
  ];
  const clickWindow = t ? `w ciągu ${t.cookieDays} dni od kliknięcia Twojego linku` : "w okresie, w którym pamiętamy kliknięcie Twojego linku";
  return (
    <main className="pp">
      <section className="pp-hero">
        <div className="lp-hero-bg" aria-hidden="true" />
        <div className="wrap pp-hero-in">
          <div className="pp-copy">
            <Link href="/partner/dolacz" className="lp-announce">
              <span className="lp-new">Partnerzy</span>
              Twój link gotowy w minutę
              <Icon name="arrow" size={16} />
            </Link>
            <h1 className="pp-h1">
              <span className="grad">Polecaj AI Stats,</span>
              <span>zarabiaj {pct}%</span>
              <span>dożywotnio</span>
            </h1>
            <p className="lp-lead">
              Wygeneruj własny link i wyślij go firmom, agencjom albo znajomym przedsiębiorcom. Od każdej płatności poleconego
              klienta dostajesz {pct}% kwoty netto, co miesiąc, tak długo, jak klient płaci.
            </p>
            <div className="pp-cta">
              <Link href="/partner/dolacz" className="btn lg">
                Dołącz do programu <Icon name="arrow" size={18} />
              </Link>
              <a href="#zasady" className="btn lg ghost">
                Zasady programu
              </a>
            </div>
          </div>
          {paid.length ? <EarningsCalc plans={paid} pct={pct} /> : null}
        </div>
      </section>

      <section className="section pp-tiles-sec">
        <div className="wrap">
          <div className={`pp-tiles n${tiles.length}`}>
            {tiles.map((x) => (
              <div key={x.label} className="pp-card pp-tile">
                <span className="pp-tile-ico">
                  <Icon name={x.icon} size={20} />
                </span>
                <span className="pp-tile-l">{x.label}</span>
                <b>{x.value}</b>
                <span className="pp-tile-n">{x.note}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 24 }}>
        <div className="wrap">
          <div className="lp-sec-head">
            <span className="lp-eyebrow">Jak to działa</span>
            <h2>Trzy kroki do pierwszej prowizji</h2>
          </div>
          <div className="lp-steps">
            {[
              { n: "01", tone: "blue", t: "Dołącz i wybierz kod", p: "Zakładasz konto partnera i wybierasz kod do linku, np. aistats.pl/r/jankowalski." },
              { n: "02", tone: "sun", t: "Wyślij link firmom", p: "Klient jest Twój, gdy założy konto z Twojego linku albo wpisze Twój kod przy rejestracji." },
              { n: "03", tone: "lilac", t: "Odbieraj prowizję co miesiąc", p: `${pct}% od każdej płatności netto, przelewem, tak długo, jak klient płaci.` },
            ].map((s) => (
              <div key={s.n} className={`lp-step t-${s.tone}`}>
                <span className="lp-pill">
                  <Icon name="clock" size={14} /> KROK {s.n}
                </span>
                <div>
                  <h3>{s.t}</h3>
                  <p>{s.p}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section pp-who">
        <div className="wrap">
          <div className="lp-sec-head center">
            <span className="lp-eyebrow">Dla kogo</span>
            <h2>Dla każdego, kto zna firmy szukające klientów</h2>
          </div>
          <div className="pp-who-grid">
            {WHO.map((w) => (
              <div key={w.t} className="pp-card pp-who-card">
                <span className="pp-who-ico">
                  <Icon name={w.icon} size={22} />
                </span>
                <h3>{w.t}</h3>
                <p>{w.p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="zasady">
        <div className="wrap">
          <div className="lp-sec-head">
            <span className="lp-eyebrow">Zasady</span>
            <h2>Zasady w skrócie</h2>
            <p>Pełny regulamin programu powstaje przed startem sprzedaży.{t ? ` Poniżej wersja ${t.version}.` : ""}</p>
          </div>
          <div className="pp-rules">
            <div className="pp-card pp-rule yes">
              <h3>
                <span><Icon name="check" size={16} strokeWidth={2.6} /></span> Tak to działa
              </h3>
              <ul>
                <li>Klient jest Twój, jeśli założy konto {clickWindow} albo wpisze Twój kod przy rejestracji. Kod wpisany ręcznie ma pierwszeństwo.</li>
                <li>
                  Prowizja jest do wypłaty po {t ? `${t.holdDays} dniach` : "okresie na zwroty"} od płatności (czas na ewentualny zwrot). Zwrot pieniędzy
                  klientowi zmniejsza prowizję.
                </li>
                <li>Zmiana warunków nie odbiera prowizji od klientów, których już poleciłeś.</li>
              </ul>
            </div>
            <div className="pp-card pp-rule no">
              <h3>
                <span><Icon name="x" size={16} strokeWidth={2.6} /></span> Tego nie wolno
              </h3>
              <ul>
                <li>Spam i wysyłanie e-maili bez zgody odbiorców.</li>
                <li>Fałszywe opinie i obietnice, np. „gwarantujemy 1. miejsce w ChatGPT”.</li>
                <li>Reklamy na naszą nazwę w wyszukiwarkach i podszywanie się pod nas.</li>
                <li>Prowizja od własnego konta i własnej firmy (takiej prowizji nie ma).</li>
              </ul>
              <p>Naruszenie zasad oznacza utratę prowizji.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="lp-partner pp-final">
            <div>
              <span className="lp-eyebrow light">Gotowy?</span>
              <h2>Wygeneruj swój link w minutę</h2>
              <p>Konto partnera jest bezpłatne. Link i panel z kliknięciami, poleconymi kontami i prowizjami dostajesz od razu.</p>
            </div>
            <div className="pp-final-cta">
              <Link href="/partner/dolacz" className="btn lg light">
                Dołącz do programu <Icon name="arrow" size={18} />
              </Link>
              <Link href="/kontakt" className="pp-final-link">
                Masz pytanie? Napisz do nas
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

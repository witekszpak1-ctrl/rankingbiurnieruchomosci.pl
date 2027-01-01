/**
 * Klocki treści stron głównych portali 2-8. Każdy portal ma własny układ (components/portale/<portal>.tsx) i własny
 * arkusz stylów (app/portale/<portal>.css); tu są tylko powtarzalne teksty i formularz, bez wyglądu.
 * Portal biur nieruchomości z tego katalogu nie korzysta (app/page.tsx). Opis: docs/geo/wyglad-portali.md.
 */
import Link from "next/link";

import { FirmImage } from "@/components/FirmImage";
import { Icon, type IconName } from "./Icon";
import type { CityRow, TopListing } from "@/lib/catalog";
import { inCity } from "@/lib/cities";
import { nBiur, nMiast } from "@/lib/plural";
import { capitalize, currentPortal, firmPhrase } from "@/lib/portal";
import type { Ranked } from "@/lib/ranking";
import { unitForms } from "@/lib/unit";

export type TopFirm = Ranked<TopListing>;

export type HomeProps = {
  cities: CityRow[];
  stats: { firms: number; cities: number };
  /** Najwyżej ocenione firmy z całego katalogu (do 6). */
  top: TopFirm[];
  /** Miasto z nieudanego wyszukiwania (?brak=). */
  missing: string | null;
};

const portal = currentPortal();
const u = unitForms(portal);

/** Na stronie głównej największe miasta, pełna lista na /miasta. */
const HOME_CITIES = 30;

export const firmHref = (f: TopFirm) => `/${f.citySlug}/${f.slug}`;
export const rating = (value: number) => value.toFixed(1).replace(".", ",");
export const rankingHeading = `Najwyżej ocenione ${u.pl.nom}`;
export const citiesHeading = `${capitalize(firmPhrase("few"))} w Twojej okolicy`;

/** Nagłówek h1 w dwóch częściach, żeby układ mógł je różnie złożyć: "Ranking warsztatów ..." i "w Polsce 2026". */
export function TitleParts() {
  return (
    <>
      <span className="t1">{`Ranking ${firmPhrase("many")}`}</span>{" "}
      <span className="t2">w Polsce {new Date().getFullYear()}</span>
    </>
  );
}

export function Checks({ className = "ph-checks" }: { className?: string }) {
  return (
    <ul className={className}>
      {["Bezpłatnie", "Bez zobowiązań", "Bez płatnych pozycji"].map((t) => (
        <li key={t}>
          <Icon name="check" />
          {t}
        </li>
      ))}
    </ul>
  );
}

export function SearchForm({ cities, missing }: Pick<HomeProps, "cities" | "missing">) {
  return (
    <div className="ph-search" id="szukaj">
      <form className="ph-form" action="/szukaj" method="get" data-track="Search">
        <label htmlFor="miasto">Miasto</label>
        <input id="miasto" name="miasto" list="lista-miast" placeholder="Wpisz miasto, np. Wrocław" autoComplete="off" required />
        <datalist id="lista-miast">
          {cities.map((c) => (
            <option key={c.slug} value={c.name} />
          ))}
        </datalist>
        <button type="submit">
          <Icon name="search" />
          {`Pokaż ${u.pl.acc}`}
        </button>
      </form>
      {missing && (
        <p className="ph-miss" role="status">
          {`Nie mamy jeszcze ${u.pl.gen} w mieście „${missing}”. Wybierz jedno z miast na tej stronie, katalog stale się powiększa.`}
        </p>
      )}
    </div>
  );
}

export function QuickLinks() {
  return (
    <nav className="ph-quick" aria-label="Na skróty">
      <Link href="/ranking">Ranking ogólnopolski</Link>
      <Link href="/miasta">Wszystkie miasta</Link>
      <Link href="/metodologia">Jak oceniamy</Link>
    </nav>
  );
}

/** Liczby katalogu: firmy, miasta, koszt. */
export function Numbers({ stats }: Pick<HomeProps, "stats">) {
  const cityWord = nMiast(stats.cities).replace(/^[\d\s ]+/, "");
  const unitWord = nBiur(stats.firms).replace(/^[\d\s ]+/, "");
  return (
    <dl className="ph-numbers" aria-label="Katalog w liczbach">
      <div>
        <dd>{stats.firms.toLocaleString("pl-PL")}</dd>
        <dt>{unitWord} w katalogu</dt>
      </div>
      <div>
        <dd>{stats.cities.toLocaleString("pl-PL")}</dd>
        <dt>{cityWord}, a co dzień kolejne</dt>
      </div>
      <div>
        <dd>0 zł</dd>
        <dt>za wyszukiwanie. Płatność nie wpływa na pozycję</dt>
      </div>
    </dl>
  );
}

/** Miasta jako lista odnośników; wygląd (tablice rejestracyjne, próbki farby, indeks) nadaje arkusz portalu. */
export function CityLinks({ cities, limit = HOME_CITIES }: { cities: CityRow[]; limit?: number }) {
  if (cities.length === 0) return <p className="note">Katalog jest w budowie.</p>;
  return (
    <>
      <ul className="city-grid">
        {cities.slice(0, limit).map((c) => (
          <li key={c.slug}>
            <Link href={`/${c.slug}`} title={`${capitalize(firmPhrase("few"))} ${inCity(c.name)}`}>
              <b>{c.name}</b>
              <span>{nBiur(c.listings)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {cities.length > limit && (
        <p className="ph-all">
          <Link href="/miasta">Wszystkie miasta ({cities.length}) według województw</Link>
        </p>
      )}
    </>
  );
}

export function StepsList() {
  return (
    <ol className="ph-steps">
      {portal.texts.homeSteps.map((s, i) => (
        <li key={s.title}>
          <span className="ph-step-n" aria-hidden="true">
            {i + 1}
          </span>
          <div>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function WhyText() {
  return (
    <>
      <h2>Sprawdzamy, zanim pokażemy</h2>
      <p className="ph-lead">
        {portal.texts.homeWhyLead ??
          `Do katalogu trafiają tylko ${u.pl.nom}, których stronę i dane potwierdziliśmy w rejestrach publicznych.`}
      </p>
    </>
  );
}

const WHY: { icon: IconName; title: string; text: string }[] = [
  { icon: "shield", title: "Dane z rejestrów", text: portal.texts.homeWhyRegistry ?? "NIP, nazwa i adres zgodne z KRS lub wykazem VAT." },
  { icon: "scale", title: "Jawna metodologia", text: "Każdy punkt w rankingu ma opisane źródło i wagę." },
  { icon: "ban", title: "Bez płatnych pozycji", text: "Kolejność nie zależy od pieniędzy." },
  { icon: "refresh", title: "Codzienna aktualizacja", text: portal.texts.homeWhyDaily },
];

export function WhyList() {
  return (
    <ul className="ph-why">
      {WHY.map((w) => (
        <li key={w.title}>
          <span className="ph-ico">
            <Icon name={w.icon} />
          </span>
          <div>
            <h3>{w.title}</h3>
            <p>{w.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function FaqList({ open = false }: { open?: boolean }) {
  return (
    <div className="faq">
      {portal.texts.homeFaq.map((f, i) => (
        <details key={f.q} open={open && i === 0 ? true : undefined}>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export function OwnerCta() {
  return (
    <div className="ph-cta">
      <div>
        <h2>{`Prowadzisz ${portal.terms.phrase.accOne}?`}</h2>
        <p>{`Sprawdź swój wpis, popraw dane albo zgłoś ${u.sg.acc}, ${u.by("którego", "której", "którego")} jeszcze nie ma w katalogu.`}</p>
      </div>
      <Link className="btn-green" href="/dla-firm">
        {`Przejdź do strony ${u.forFirmsLc}`}
        <Icon name="arrow" />
      </Link>
    </div>
  );
}

/** Ocena Google jednym zdaniem: "4,7 w Google (120)". */
export function GoogleNote({ f }: { f: TopFirm }) {
  if (!f.googleRating || !f.googleCount) return null;
  return (
    <span className="ph-google">
      <i aria-hidden="true">★</i> {rating(f.googleRating)} <small>({f.googleCount})</small>
    </span>
  );
}

/** Nagłówek sekcji: tytuł po lewej, opis albo odnośnik po prawej. */
export function SectionHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="ph-head">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

export function RankingLinks() {
  return (
    <p className="ph-more">
      <Link href="/ranking">
        Cały ranking <Icon name="arrow" />
      </Link>
      <Link href="/metodologia">Jak liczymy wynik</Link>
    </p>
  );
}

/** Firma jako karta ze zdjęciem z jej strony (gdy go nie ma: logo na jasnym tle). */
export function FirmCard({ f }: { f: TopFirm }) {
  return (
    <Link href={firmHref(f)} className={`fcard${f.coverUrl ? "" : " no-photo"}`}>
      <span className="fcard-img">
        <FirmImage src={f.coverUrl ?? f.logoUrl} kind={f.coverUrl ? "og" : "logo"} name={f.name} size="lg" />
        <span className="fcard-pos">{f.position}. miejsce</span>
        {portal.themeId === "estetyka" && f.coverUrl && f.logoUrl && (
          <span className="fcard-logo">
            <FirmImage src={f.logoUrl} kind="logo" name={f.name} size="sm" />
          </span>
        )}
      </span>
      <span className="fcard-b">
        <b className="fcard-name">{f.name}</b>
        <span className="fcard-meta">
          <span>{f.cityName}</span>
          <GoogleNote f={f} />
        </span>
        <Score value={f.score} />
      </span>
    </Link>
  );
}

/** Firma jako wiersz zestawienia. */
export function FirmRow({ f }: { f: TopFirm }) {
  return (
    <Link href={firmHref(f)} className="frow">
      <span className="frow-pos">{f.position}</span>
      <FirmImage src={f.logoUrl} kind="logo" name={f.name} size="sm" />
      <span className="frow-n">
        <b>{f.name}</b>
        <span>
          {f.cityName} <GoogleNote f={f} />
        </span>
      </span>
      <Score value={f.score} />
    </Link>
  );
}

export function Score({ value }: { value: number }) {
  return (
    <span className="pscore">
      <span className="pscore-track" aria-hidden="true">
        <i style={{ width: `${value}%` }} />
      </span>
      <span className="pscore-n">
        <b>{value}</b>
        <small>/100</small>
      </span>
    </span>
  );
}

/**
 * Klocki treści stron głównych portali 2-8. Każdy portal ma własny układ (components/portale/<portal>.tsx) i własny
 * arkusz stylów (app/portale/<portal>.css); tu są tylko powtarzalne teksty i formularz, bez wyglądu.
 * Portal biur nieruchomości z tego katalogu nie korzysta (app/page.tsx). Opis: docs/geo/wyglad-portali.md.
 */
import Link from "next/link";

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
export const kicker = (firms: number) => `Dane z KRS i wykazu VAT · ${nBiur(firms)} w katalogu`;
export const heroSub = `Wybierz ${portal.terms.phrase.accOne} ${u.checkedAcc} w rejestrach`;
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
      <li>Bezpłatnie</li>
      <li>Bez zobowiązań</li>
      <li>Bez płatnych pozycji</li>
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
        <button type="submit">{`Pokaż ${u.pl.acc}`}</button>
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
        {`Do katalogu trafiają tylko ${u.pl.nom}, których stronę i dane potwierdziliśmy w rejestrach publicznych.`}
      </p>
    </>
  );
}

export function WhyList() {
  return (
    <ul className="ph-why">
      <li>
        <b>Dane z rejestrów</b>
        <span>NIP, nazwa i adres zgodne z KRS lub wykazem VAT.</span>
      </li>
      <li>
        <b>Jawna metodologia</b>
        <span>Każdy punkt w rankingu ma opisane źródło i wagę.</span>
      </li>
      <li>
        <b>Bez płatnych pozycji</b>
        <span>Kolejność nie zależy od pieniędzy.</span>
      </li>
      <li>
        <b>Codzienna aktualizacja</b>
        <span>{portal.texts.homeWhyDaily}</span>
      </li>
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

import { dict } from "@/lib/i18n";
import type { Lang } from "@/lib/trasy";

/** Tekst z jednym fragmentem w *gwiazdkach*: fragment dostaje limonkowe podświetlenie (.fl-mark). */
export function Marked({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*[^*]+\*)/g).map((part, i) =>
        part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
          <span key={i} className="fl-mark">
            {part.slice(1, -1)}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** Nagłówek sekcji: mała etykieta, tytuł (h2, fragment w *gwiazdkach* podświetlony) i opcjonalne zdanie. */
export function SecHead({ eyebrow, title, text, center, id }: { eyebrow?: string; title: string; text?: string; center?: boolean; id?: string }) {
  return (
    <div className={`fl-head-sec${center ? " fl-head-sec--center" : ""}`}>
      {eyebrow && <span className="fl-eyebrow">{eyebrow}</span>}
      <h2 className="fl-h2" id={id}>
        <Marked text={title} />
      </h2>
      {text && <p className="fl-lead">{text}</p>}
    </div>
  );
}

/**
 * Zrzut systemu w czarnej ramce okna przeglądarki (jasne zrzuty stoją na białym tle w czarnej ramce).
 * - src: plik 2560 px; wersja 1280 px ma tę samą nazwę z końcówką -1280 (jak w public/landing),
 * - pay: karta "Do zapłaty dziś: 0 zł" w rogu, tag: etykieta, np. "dane przykładowe".
 */
export function Shot({
  lang,
  src,
  alt,
  host,
  width = 2560,
  height = 1600,
  pay,
  tag,
  priority,
}: {
  lang: Lang;
  src: string;
  alt: string;
  host?: string;
  width?: number;
  height?: number;
  pay?: boolean;
  tag?: string;
  priority?: boolean;
}) {
  const t = dict(lang).common.pay;
  const small = src.replace(/\.webp$/, "-1280.webp");
  return (
    <figure className="fl-shot">
      <div className="fl-shot-frame">
        <div className="fl-shot-bar" aria-hidden="true">
          <i />
          <i />
          <i />
          {host && <span>{host}</span>}
        </div>
        <img
          src={small}
          srcSet={`${small} 1280w, ${src} 2560w`}
          sizes="(min-width: 1020px) 600px, 100vw"
          alt={alt}
          width={width}
          height={height}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          decoding="async"
        />
      </div>
      {tag && <span className="fl-tag">{tag}</span>}
      {pay && (
        <figcaption className="fl-pay">
          <b>{t.amount}</b>
          <span>
            <strong>{t.label}</strong>
            {t.note}
          </span>
        </figcaption>
      )}
    </figure>
  );
}

/** Czarny pasek liczb: trzy fakty dużymi cyframi w limonce. */
export function Stats({ items }: { items: { value: string; label: string }[] }) {
  return (
    <section className="fl-stats fl-gridbg">
      <div className="fl-wrap fl-stats-in">
        {items.map((s) => (
          <div key={s.label}>
            <b>{s.value}</b>
            <span>{s.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Kroki z numerami. */
export function Steps({ items }: { items: { title: string; text: string }[] }) {
  return (
    <ol className="fl-steps">
      {items.map((s) => (
        <li key={s.title}>
          <h3 className="fl-h3">{s.title}</h3>
          <p>{s.text}</p>
        </li>
      ))}
    </ol>
  );
}

/** Pytania i odpowiedzi (akordeon na <details>, działa bez skryptu). */
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="fl-faq">
      {items.map((f) => (
        <details key={f.q}>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}

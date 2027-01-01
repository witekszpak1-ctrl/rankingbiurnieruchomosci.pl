/** Treść wpisu z content/blog jako elementy strony. Zwraca płaską listę, bo układy podstron portali dzielą treść po h2 (SubPage). */
import Link from "next/link";
import type { ReactNode } from "react";

import { BarList } from "@/components/BlogCharts";
import { parseInline, plainText, type Block } from "@/lib/blog-markdown";
import { listAllPublished, listCityListings, type ListingCard } from "@/lib/catalog";
import { currentPortal } from "@/lib/portal";
import { cardRankingInput, CITY_RANKING_MIN, rankListings, type RankingInput } from "@/lib/ranking";

function inline(text: string): ReactNode[] {
  return parseInline(text).map((x, i) => {
    if (x.type === "strong") return <strong key={i}>{x.text}</strong>;
    if (x.type === "em") return <em key={i}>{x.text}</em>;
    if (x.type === "text") return x.text;
    return x.href.startsWith("/") ? (
      <Link key={i} href={x.href}>
        {x.text}
      </Link>
    ) : (
      <a key={i} href={x.href} target="_blank" rel="noopener">
        {x.text}
      </a>
    );
  });
}

const slugify = (text: string) =>
  plainText(text)
    .toLocaleLowerCase("pl")
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);

const isNumber = (text: string) => /^[\d\s,.+%-]+(?:zł|lat|lata|rok|m2|kWh|kWp|kW)?$/.test(text) && /\d/.test(text);

/** Najwyżej ocenione firmy z aktualnego rankingu; bez danych (np. ukryte kliniki, mało firm) tabeli nie ma. */
async function rankingTable(place: string, limit: number, key: number): Promise<ReactNode[]> {
  const country = place === "polska";
  type Row = ListingCard & { cityName?: string };
  const cards: Row[] = await (country ? listAllPublished() : listCityListings(place)).catch(() => []);
  if (cards.length < CITY_RANKING_MIN) return [];
  const rows = rankListings(cards, (l): RankingInput => cardRankingInput(l)).slice(0, limit);
  return [
    <div className="tablewrap" key={key}>
      <table>
        <thead>
          <tr>
            <th className="num">Miejsce</th>
            <th>Firma</th>
            {country && <th>Miasto</th>}
            <th className="num">Wynik</th>
            <th className="num">Ocena w Google</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.listingId}>
              <td className="num">{r.position}</td>
              <td>{r.name}</td>
              {country && <td>{r.cityName}</td>}
              <td className="num">{r.score}/100</td>
              <td className="num">
                {r.googleRating != null && r.googleCount ? `${r.googleRating.toFixed(1).replace(".", ",")} (${r.googleCount.toLocaleString("pl-PL")})` : "-"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>,
    <p className="note" key={`${key}-n`}>
      Tabela bierze dane z aktualnego rankingu portalu {currentPortal().brandName}. W nawiasie liczba opinii w Google.
    </p>,
  ];
}

export async function renderBlocks(blocks: Block[]): Promise<ReactNode[]> {
  const out: ReactNode[] = [];
  const ids = new Set<string>();
  for (const [i, b] of blocks.entries()) {
    switch (b.type) {
      case "h2":
      case "h3": {
        let id = slugify(b.text) || `czesc-${i}`;
        if (ids.has(id)) id = `${id}-${i}`;
        ids.add(id);
        out.push(b.type === "h2" ? <h2 key={i} id={id} className="blog-h2">{inline(b.text)}</h2> : <h3 key={i} id={id}>{inline(b.text)}</h3>);
        break;
      }
      case "answer":
        out.push(
          <div className="answer" key={i}>
            <strong>Krótka odpowiedź</strong>
            <p>{inline(b.text)}</p>
          </div>,
        );
        break;
      case "p":
        out.push(<p key={i}>{inline(b.text)}</p>);
        break;
      case "quote":
        out.push(<div className="example" key={i}><p>{inline(b.text)}</p></div>);
        break;
      case "list": {
        const items = b.items.map((x, n) => <li key={n}>{inline(x)}</li>);
        out.push(b.ordered ? <ol key={i}>{items}</ol> : <ul key={i} className="plain">{items}</ul>);
        break;
      }
      case "table": {
        const num = b.head.map((_, c) => c > 0 && b.rows.every((r) => !r[c] || r[c] === "-" || isNumber(plainText(r[c]))));
        out.push(
          <div className="tablewrap" key={i}>
            <table>
              <thead>
                <tr>{b.head.map((h, c) => <th key={c} className={num[c] ? "num" : undefined}>{inline(h)}</th>)}</tr>
              </thead>
              <tbody>
                {b.rows.map((r, n) => (
                  <tr key={n}>{b.head.map((_, c) => <td key={c} className={num[c] ? "num" : undefined}>{inline(r[c] ?? "")}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        break;
      }
      case "ranking":
        out.push(...(await rankingTable(b.place, b.limit, i)));
        break;
      case "chart":
        out.push(
          <BarList
            key={i}
            title={b.title}
            rows={b.rows}
            format={(v) => `${v.toLocaleString("pl-PL", { maximumFractionDigits: 2 })}${b.unit ? (b.unit === "%" ? "%" : ` ${b.unit}`) : ""}`}
          />,
        );
        break;
      case "image":
        out.push(
          <figure className="blog-figure" key={i}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.url} alt={b.alt} loading="lazy" />
            {b.caption && <figcaption className="note">{b.caption}</figcaption>}
          </figure>,
        );
        break;
      case "faq":
        out.push(
          <div className="faq" key={i}>
            {b.items.map((x) => (
              <details key={x.q}>
                <summary>{plainText(x.q)}</summary>
                <p>{inline(x.a)}</p>
              </details>
            ))}
          </div>,
        );
        break;
    }
  }
  return out;
}

import Link from "next/link";

import { AppShell } from "@/components/shell/AppShell";
import { Card, PageHeader, StatTile } from "@/components/ui/ui";
import { VisibilityTabs } from "@/components/widocznosc/Tabs";
import { Notice, one, type SP } from "@/components/Notice";
import { requireAdmin } from "@/lib/auth";
import { formatInt } from "@/lib/chart";
import { formatUsd } from "@/lib/master";
import { listPhrases, loadCityCounts, type PhraseRow } from "@/lib/ranking-repo";
import { EVERY_DAYS, KINDS, PHRASE_USD, RANKING_PORTALS, everyLabel, monthlyUsd, phraseTargets, type Kind } from "@/lib/ranking-view";

import { addPhraseAction, deletePhraseAction, togglePhraseAction, updatePhraseAction } from "./actions";

export const metadata = { title: "Frazy pomiaru AI" };
export const dynamic = "force-dynamic";

const KIND_HELP: Record<Kind, string> = {
  ogolna: "dokładnie tak, jak napisana",
  wojewodztwo: "{województwo} zamieni się w \"w województwie śląskim\" i tak 16 razy",
  miasto: "{miasto} zamieni się w \"w Katowicach\" dla każdego miasta z firmami",
};

function Fields({ phrase }: { phrase?: PhraseRow }) {
  return (
    <>
      <label>Rodzaj
        <select name="kind" defaultValue={phrase?.kind ?? "ogolna"}>
          {Object.entries(KINDS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select>
      </label>
      <label>Fraza
        <input type="text" name="template" required minLength={3} maxLength={200} defaultValue={phrase?.template} placeholder="np. ranking biur nieruchomości" />
      </label>
      <label>Jak często pytać
        <select name="everyDays" defaultValue={String(phrase?.everyDays ?? 7)}>
          {EVERY_DAYS.map((d) => <option key={d} value={d}>{everyLabel(d)}</option>)}
        </select>
      </label>
    </>
  );
}

export default async function AdminPhrases({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin("/admin/widocznosc/frazy");
  const sp = await searchParams;
  const wanted = one(sp.portal) ?? "";
  const portal = Object.hasOwn(RANKING_PORTALS, wanted) ? wanted : "nieruchomosci";
  const [all, cities] = await Promise.all([listPhrases(""), loadCityCounts()]);
  const mine = all.filter((p) => p.industry === portal);
  const cost = (p: PhraseRow) => (p.active ? monthlyUsd(p.kind, p.everyDays, cities[p.industry] ?? 0) : 0);
  const sum = (list: PhraseRow[]) => list.reduce((s, p) => s + cost(p), 0);

  return (
    <AppShell user={me} current="/admin/widocznosc">
      <PageHeader eyebrow="Widoczność w AI" title="Frazy" sub="O co robot pyta ChatGPT, Claude, Gemini i Google AI. Każdy portal ma swoje frazy." />
      <VisibilityTabs current="/admin/widocznosc/frazy" />
      <Notice ok={one(sp.ok)} error={one(sp.error)} />

      <nav className="ptabs multi" aria-label="Portal">
        {Object.entries(RANKING_PORTALS).map(([slug, name]) => (
          <Link key={slug} href={`/admin/widocznosc/frazy?portal=${slug}`} aria-current={slug === portal ? "page" : undefined}>{name}</Link>
        ))}
      </nav>

      <div className="g3">
        <StatTile icon="wallet" label="Ten portal, miesięcznie" value={formatUsd(sum(mine))} note="szacunek przy włączonych frazach" />
        <StatTile icon="database" tone="accent" label="Wszystkie portale, miesięcznie" value={formatUsd(sum(all))} note="szacunek" />
        <StatTile icon="bolt" label="Jedno pytanie na wszystkich silnikach" value={`${PHRASE_USD.toFixed(3).replace(".", ",")} USD`} note={`miast z firmami w tym portalu: ${formatInt(cities[portal] ?? 0)}`} />
      </div>

      <Card flush className="mt-16" title={`Frazy: ${RANKING_PORTALS[portal]}`}>
        <div className="tw">
          <table>
            <thead><tr><th>Fraza</th><th>Rodzaj</th><th>Jak często</th><th className="num">Pytań naraz</th><th className="num">Koszt / mies.</th><th>Stan</th><th></th></tr></thead>
            <tbody>
              {mine.length ? mine.map((p) => (
                <tr key={p.id}>
                  <td>
                    <b>{p.template}</b>
                    <details>
                      <summary className="small">zmień albo usuń</summary>
                      <form action={updatePhraseAction} className="stack phrase-form mt-16">
                        <input type="hidden" name="industry" value={portal} />
                        <input type="hidden" name="id" value={p.id} />
                        <Fields phrase={p} />
                        <button type="submit" className="btn sm">Zapisz</button>
                      </form>
                      <form action={deletePhraseAction} className="mt-16">
                        <input type="hidden" name="industry" value={portal} />
                        <input type="hidden" name="id" value={p.id} />
                        <button type="submit" className="btn ghost sm">Usuń tę frazę na stałe</button>
                      </form>
                    </details>
                  </td>
                  <td>{KINDS[p.kind]}</td>
                  <td>{everyLabel(p.everyDays)}</td>
                  <td className="num">{formatInt(phraseTargets(p.kind, cities[portal] ?? 0))}</td>
                  <td className="num">{p.active ? formatUsd(cost(p)) : "-"}</td>
                  <td><span className={`pill ${p.active ? "t-good" : "t-neutral"}`}>{p.active ? "włączona" : "wyłączona"}</span></td>
                  <td>
                    <form action={togglePhraseAction} className="inline-form">
                      <input type="hidden" name="industry" value={portal} />
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="active" value={p.active ? "0" : "1"} />
                      <button type="submit" className="btn ghost sm">{p.active ? "Wyłącz" : "Włącz"}</button>
                    </form>
                  </td>
                </tr>
              )) : <tr><td colSpan={7} className="muted">Ten portal nie ma fraz. Dodaj pierwszą poniżej.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mt-16" title="Dodaj frazę" sub={`Portal: ${RANKING_PORTALS[portal]}`}>
        <form action={addPhraseAction} className="stack phrase-form">
          <input type="hidden" name="industry" value={portal} />
          <Fields />
          <button type="submit">Dodaj</button>
        </form>
        <ul className="small muted mt-16">
          {(Object.keys(KINDS) as Kind[]).map((k) => <li key={k}><b>{KINDS[k]}</b>: {KIND_HELP[k]}</li>)}
        </ul>
        <p className="small muted">Zmiany działają od następnego uruchomienia robota, a fraza nie może być pytana częściej, niż rusza robot. Każde pytanie kosztuje, więc częstsze i miejskie frazy podnoszą rachunek.</p>
      </Card>
    </AppShell>
  );
}

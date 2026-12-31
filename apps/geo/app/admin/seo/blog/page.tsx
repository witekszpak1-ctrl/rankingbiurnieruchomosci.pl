import Link from "next/link";

import { AppShell } from "@/components/shell/AppShell";
import { SeoTabs } from "@/components/seo/SeoTabs";
import { SiteNav } from "@/components/seo/SiteNav";
import { Card, DataTable, EmptyState, PageHeader, Pill, Segmented, StatTile } from "@/components/ui/ui";
import type { SP } from "@/components/Notice";
import { requireAdmin } from "@/lib/auth";
import { PORTALS_WITH_BLOG, blogHref, fitLabel, parseBlogFilters, type BlogFilters } from "@/lib/blog-view";
import { formatInt } from "@/lib/chart";
import { FLYILO_BRANCHES, flyiloQuestions, flyiloTopics, type FlyiloQuestion } from "@/lib/flyilo-pytania";
import { listPortals, safely } from "@/lib/master-repo";
import { TOPIC_SITES, isBlogPath } from "@/lib/own-sites";
import { RANKING_PORTALS } from "@/lib/ranking-view";
import { loadBlogTopics, loadQuestions, type BlogTopic, type QuestionRow } from "@/lib/seo-repo";
import { plural } from "@/lib/stages";

export const metadata = { title: "Pytania na bloga" };
export const dynamic = "force-dynamic";

const PER_PAGE = 100;
const num = (n: number | null) => (n === null ? "-" : formatInt(n));

function Topic({ topic, domain, branch }: { topic: BlogTopic; domain: string | null; branch?: string }) {
  const fit = fitLabel(topic.fit);
  return (
    <li className="blog-topic">
      <details>
        <summary>
          <span className="blog-title">{topic.title}</span>
          <span className="blog-meta">
            {branch && topic.volume === 0 ? (
              <><b>{formatInt(topic.phrases.length)}</b> {plural(topic.phrases.length, "fraza", "frazy", "fraz")}</>
            ) : (
              <><b>{formatInt(topic.volume)}</b> wyszukiwań / mies.</>
            )}
            {branch ? <Pill tone="neutral">{branch}</Pill> : null}
            <Pill tone={fit.tone}>{fit.label}</Pill>
            {topic.existingPath ? <Pill tone="brand">{isBlogPath(topic.existingPath) ? "mamy już wpis" : "mamy już stronę"}</Pill> : null}
          </span>
        </summary>
        <div className="blog-body">
          {topic.reason ? <p>{topic.reason}</p> : null}
          {topic.existingPath ? (
            <p className="small">
              {isBlogPath(topic.existingPath) ? "Wpis" : "Strona"}: {domain ? <a href={`https://${domain}${topic.existingPath}`} target="_blank" rel="noreferrer">{domain}{topic.existingPath}</a> : topic.existingPath}
            </p>
          ) : null}
          <div className="two">
            <div>
              <h3 className="sec">Zarys artykułu</h3>
              <ol>{topic.outline.map((h) => <li key={h}>{h}</li>)}</ol>
            </div>
            <div>
              <h3 className="sec">Co wpisują ludzie</h3>
              <DataTable
                columns={[
                  { header: "Fraza", cell: (p: BlogTopic["phrases"][number]) => p.keyword },
                  ...(topic.phrases.some((p) => p.volume !== null) ? [{ header: "Na mies.", num: true, cell: (p: BlogTopic["phrases"][number]) => num(p.volume) }] : []),
                ]}
                rows={topic.phrases}
                rowKey={(p) => p.keyword}
              />
            </div>
          </div>
        </div>
      </details>
    </li>
  );
}

/** flyilo: tematy z pliku, podzielone na branże firm. Google nie podaje liczby wyszukiwań dla rzadkich fraz. */
function FlyiloQuestions({ user, f }: { user: Awaited<ReturnType<typeof requireAdmin>>; f: BlogFilters }) {
  const site = TOPIC_SITES[f.portal];
  const topics = flyiloTopics(f.branch);
  const questions = flyiloQuestions(f.branch, f.page, PER_PAGE);
  const pages = Math.max(1, Math.ceil(questions.total / PER_PAGE));
  const branchName = FLYILO_BRANCHES.find((b) => b.slug === f.branch)?.name ?? "wszystkie branże";
  return (
    <AppShell user={user} current="/admin/seo/blog">
      <PageHeader eyebrow="SEO" title="Pytania na bloga" sub="Co firmy z różnych branż wpisują w Google o CRM, automatyzacji, fakturach i programach. Frazy są z podpowiedzi Google i z sekcji „Ludzie pytają też”, liczby wyszukiwań z DataForSEO, tematy ułożył Claude Code." />
      <SeoTabs current="/admin/seo/blog" />
      <SiteNav current={f.portal} own={TOPIC_SITES} href={(slug) => blogHref(f, { portal: slug, page: 1, branch: "" })} />

      <div className="g3 mt-16">
        <StatTile icon="quote" label="Tematów na artykuły" value={formatInt(topics.length)} note={`bardzo przydatnych: ${formatInt(topics.filter((t) => t.fit >= 4).length)}`} />
        <StatTile icon="search" tone="good" label="Wyszukiwań miesięcznie" value={formatInt(topics.reduce((s, t) => s + t.volume, 0))} note={`fraz: ${formatInt(questions.total)}, w tym pytań: ${formatInt(questions.questions)}`} />
        <StatTile icon="file" tone="accent" label="Tematy z naszym wpisem" value={formatInt(topics.filter((t) => t.existingPath).length)} note="reszta czeka na artykuł" />
      </div>

      <div className="mt-16" />
      <nav className="ptabs multi branches" aria-label="Branża">
        <span className="ptabs-label">Branża</span>
        <Link href={blogHref(f, { branch: "", page: 1 })} scroll={false} aria-current={f.branch ? undefined : "page"}>Wszystkie</Link>
        {FLYILO_BRANCHES.map((b) => (
          <Link key={b.slug} href={blogHref(f, { branch: b.slug, page: 1 })} scroll={false} aria-current={b.slug === f.branch ? "page" : undefined}>{b.name}</Link>
        ))}
      </nav>

      <ViewSwitch f={f} />

      {f.view === "tematy" ? (
        <Card flush className="mt-16" title={`Tematy: ${site.name}, ${branchName}`} sub="Kliknij temat, żeby zobaczyć zarys i frazy. Najbardziej przydatne na górze.">
          <ul className="blog-list">{topics.map((t) => <Topic key={t.id} topic={t} domain={site.domain} branch={t.branch} />)}</ul>
        </Card>
      ) : (
        <Card flush className="mt-16" title={`Pytania: ${site.name}, ${branchName}`} sub={`Wszystkie zebrane frazy: ${formatInt(questions.total)}. Kreska oznacza, że fraza jest zbyt rzadka i Google nie podaje liczby. Gdy zainteresowanie mocno spadło, jak przy KSeF, liczba jest z ostatnich 3 miesięcy, nie z całego roku.`}>
          <DataTable
            columns={[
              { header: "Co ludzie wpisują", cell: (r: FlyiloQuestion) => <b>{r.keyword}</b> },
              { header: "Wyszukiwań / mies.", num: true, cell: (r) => num(r.volume) },
              { header: "Trudność", num: true, cell: (r) => num(r.difficulty) },
              { header: "Branża", cell: (r) => r.branch },
              { header: "Temat", cell: (r) => r.topic },
            ]}
            rows={questions.rows}
            rowKey={(r) => r.keyword}
            empty="Brak pytań dla tej branży."
          />
          <Pager f={f} pages={pages} />
        </Card>
      )}
    </AppShell>
  );
}

function ViewSwitch({ f }: { f: BlogFilters }) {
  return (
    <div className="mt-16">
      <Segmented
        label="Widok"
        items={[
          { label: "tematy artykułów", href: blogHref(f, { view: "tematy", page: 1 }), active: f.view === "tematy" },
          { label: "wszystkie pytania", href: blogHref(f, { view: "pytania", page: 1 }), active: f.view === "pytania" },
        ]}
      />
    </div>
  );
}

function Pager({ f, pages }: { f: BlogFilters; pages: number }) {
  return (
    <div className="pager vis-pad">
      {f.page > 1 ? <Link href={blogHref(f, { page: f.page - 1 })}>Poprzednia</Link> : null}
      <span className="small muted">Strona {Math.min(f.page, pages)} z {pages}</span>
      {f.page < pages ? <Link href={blogHref(f, { page: f.page + 1 })}>Następna</Link> : null}
    </div>
  );
}

export default async function AdminBlogQuestions({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin("/admin/seo/blog");
  const f = parseBlogFilters(await searchParams);
  const own = TOPIC_SITES[f.portal] ?? null; // nasza strona spoza rankingów
  if (own?.fromFile) return <FlyiloQuestions user={me} f={f} />;
  const name = own?.name ?? RANKING_PORTALS[f.portal];
  const hasBlog = own ? own.hasBlog : PORTALS_WITH_BLOG.has(f.portal);
  const [topicsRes, questionsRes, portals] = await Promise.all([
    safely(() => loadBlogTopics(f.portal, own?.sources)),
    f.view === "pytania"
      ? safely(() => loadQuestions(f.portal, f.page, PER_PAGE, { sources: own?.sources, english: own?.english }))
      : Promise.resolve(null),
    safely(listPortals),
  ]);
  const topics = topicsRes.ok ? topicsRes.value : [];
  const questions = questionsRes && questionsRes.ok ? questionsRes.value : null;
  const domain = own?.domain ?? (portals.ok ? portals.value.find((p) => p.slug === f.portal)?.domain ?? null : null);
  const close = topics.filter((t) => t.fit >= 4);
  const pages = questions ? Math.max(1, Math.ceil(questions.total / PER_PAGE)) : 1;

  return (
    <AppShell user={me} current="/admin/seo/blog">
      <PageHeader eyebrow="SEO" title="Pytania na bloga" sub={`Co ludzie pytają w Google, pogrupowane w tematy artykułów. Tematy ułożył Claude Code, liczby wyszukiwań są z DataForSEO.${own?.english ? " USA i Tajlandia razem." : ""}`} />
      <SeoTabs current="/admin/seo/blog" />

      <SiteNav current={f.portal} own={TOPIC_SITES} href={(slug) => blogHref(f, { portal: slug, page: 1, branch: "" })} />

      {!hasBlog ? (
        <p className="error">
          {own ? "Ta strona nie ma bloga. Tematy można wykorzystać na jej podstronach albo na blogu Witka." : "Ten portal nie ma jeszcze bloga. Przed publikacją artykułów trzeba go włączyć."}
        </p>
      ) : null}

      <div className="g3 mt-16">
        <StatTile icon="quote" label="Tematów na artykuły" value={formatInt(topics.length)} note={`bardzo przydatnych: ${formatInt(close.length)}`} />
        <StatTile icon="search" tone="good" label="Wyszukiwań w bardzo przydatnych" value={formatInt(close.reduce((s, t) => s + t.volume, 0))} note="miesięcznie" />
        <StatTile icon="file" tone="accent" label={own ? "Tematy z naszą stroną" : "Tematy z naszym wpisem"} value={formatInt(topics.filter((t) => t.existingPath).length)} note="reszta czeka na artykuł" />
      </div>

      <ViewSwitch f={f} />

      {f.view === "tematy" ? (
        <Card flush className="mt-16" title={`Tematy: ${name}`} sub="Kliknij temat, żeby zobaczyć zarys i frazy. Najbardziej przydatne na górze.">
          {topics.length ? (
            <ul className="blog-list">{topics.map((t) => <Topic key={t.id} topic={t} domain={domain} />)}</ul>
          ) : (
            <EmptyState icon="quote" title="Nie ma jeszcze tematów dla tego portalu">Claude Code układa je po badaniu fraz.</EmptyState>
          )}
        </Card>
      ) : (
        <Card flush className="mt-16" title={`Pytania: ${name}`} sub={`Frazy z pytaniem albo kosztem, co najmniej 30 wyszukiwań miesięcznie: ${formatInt(questions?.total ?? 0)}.`}>
          <DataTable
            columns={[
              { header: "Co ludzie wpisują", cell: (r: QuestionRow) => <b>{r.keyword}</b> },
              { header: "Wyszukiwań / mies.", num: true, cell: (r) => formatInt(r.volume) },
              { header: "Trudność", num: true, cell: (r) => num(r.difficulty) },
              { header: "Temat", cell: (r) => r.topic ?? <span className="muted">-</span> },
            ]}
            rows={questions?.rows ?? []}
            rowKey={(r) => r.keyword}
            empty={own ? "Brak pytań dla tej strony." : "Brak pytań dla tego portalu."}
          />
          <Pager f={f} pages={pages} />
        </Card>
      )}
    </AppShell>
  );
}

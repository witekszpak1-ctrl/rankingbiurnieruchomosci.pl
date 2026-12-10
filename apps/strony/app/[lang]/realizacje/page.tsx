import type { Metadata } from "next";
import { Cta, FlyShell, Marked } from "@/components/fly";
import { WorkGrid } from "@/components/fly/apps/WorkGrid";
import { dict } from "@/lib/i18n";
import { alternates, href, pageLang } from "@/lib/jezyki";
import { BRAND } from "@/lib/landing";
import { WORK_GROUPS, WORKS } from "@/lib/realizacje";
import "@/components/fly/fly-apps.css";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await pageLang(params);
  const t = dict(lang).work.meta;
  return { title: `${t.title} | ${BRAND.name}`, description: t.description, alternates: alternates(lang, "realizacje") };
}

/** Wszystkie realizacje z filtrem: /pl/realizacje. Tylko prawdziwe prace, oznaczone etykietami. */
export default async function Realizacje({ params }: Props) {
  const lang = await pageLang(params);
  const t = dict(lang).work;
  const ask = href(lang, "home", "zapytaj");
  const apps = href(lang, "aplikacje");
  // Linki do sekcji podstrony aplikacji dostają przedrostek języka.
  const local = (to: string) => (to.startsWith("/aplikacje") ? to.replace("/aplikacje", apps) : to === "/strony-3d" ? href(lang, "strony-3d") : to);
  const works = WORKS.map((w) => (w.link && !w.link.external ? { ...w, link: { ...w.link, href: local(w.link.href) } } : w));

  return (
    <FlyShell lang={lang} tone="lime" active="realizacje" route="realizacje" cta={ask}>
      <section className="fl-hero fl-sec--lime fl-gridbg">
        <div className="fl-wrap">
          <div className="fl-hero-copy">
            <span className="fl-eyebrow fl-eyebrow--pill">{t.hero.eyebrow}</span>
            <h1 className="fl-h1">
              <Marked text={t.hero.title} />
            </h1>
            <p className="fl-lead">{t.hero.lead}</p>
          </div>
        </div>
      </section>

      <section className="fl-answer">
        <div className="fl-wrap">
          <p>{t.answer}</p>
        </div>
      </section>

      <section className="fl-sec fl-sec--soft" style={{ marginTop: 56 }}>
        <div className="fl-wrap">
          <WorkGrid works={works} groups={WORK_GROUPS.map((g) => ({ key: g, label: t.groups[g] }))} all={t.all} label={t.filter} />
        </div>
      </section>

      <section className="fl-sec fl-sec--lime fl-gridbg">
        <div className="fl-wrap fl-ap-end">
          <div>
            <h2 className="fl-h2">{t.end.title}</h2>
            <p className="fl-lead">{t.end.text}</p>
          </div>
          <Cta lang={lang} to={ask} className="fl-btn--lg" />
        </div>
      </section>
    </FlyShell>
  );
}

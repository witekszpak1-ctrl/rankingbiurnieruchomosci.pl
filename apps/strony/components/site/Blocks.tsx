import { telHref, waHref } from "@/lib/sites";
import { areaText, listingPath, priceText, type Listing } from "@/lib/oferty";
import { cleanOfferTitle, isAiPhoto } from "@/lib/szablon";
import type { Block, BlogPost, FormBlock, OffersBlock, Site } from "@/lib/types";
import { Arrow, Camera, Chart, Check, Clock, Doc, Eye, House, Key2, Mail, Phone, Pin, Plus, Shield, Whatsapp } from "../Icons";
import { postPhoto } from "@/lib/knowledge";
import { Emph } from "./Emph";
import { LeadForm, PhoneForm, type FormState } from "./LeadForm";

/**
 * Strona główna z generatora w stylu dem zaakceptowanych przez Witka (9.12.2026, demo ADMA/Konkret):
 * zdjęcie na cały nagłówek z pigułkami i szklanym boksem, usługi jako pigułki, karty ofert z dużym zdjęciem,
 * kroki, ciemny boks rozmowy, pytania. Style: app/szablon.css, kolory z logo: lib/szablon.ts.
 * Starego stylu (kwadraty z ikonami, ciemne pigułki na zdjęciach, surowe tytuły ofert) nie przywracać.
 */

/** Kotwice sekcji, z których korzysta menu w nagłówku. */
function ofertyPl(n: number) {
  const d = n % 10, s = n % 100;
  if (n === 1) return "aktualna oferta";
  if (d >= 2 && d <= 4 && (s < 12 || s > 14)) return "aktualne oferty";
  return "aktualnych ofert";
}

export const SECTION_IDS: Partial<Record<Block["type"], { id: string; label: string }>> = {
  oferty: { id: "oferty", label: "Oferty" },
  uslugi: { id: "uslugi", label: "Usługi" },
  onas: { id: "o-nas", label: "O nas" },
  proces: { id: "jak-dzialamy", label: "Jak działamy" },
  galeria: { id: "galeria", label: "Galeria" },
  faq: { id: "faq", label: "Pytania" },
  blog: { id: "poradnik", label: "Poradnik" },
  kontakt: { id: "kontakt", label: "Kontakt" },
};

const WA_TEXT = "Dzień dobry, piszę ze strony internetowej.";

type Ctx = { site: Site; base: string; back: string; state: FormState; posts: BlogPost[]; listings?: Listing[]; formIndex: (b: FormBlock) => number; photos: string[] };

/** Ikona usługi dobrana po słowach w nazwie (mała, w jasnym kółku). */
function serviceIcon(title: string) {
  const t = title.toLowerCase();
  if (/wycen|cen[ay]/.test(t)) return <Chart />;
  if (/wynaj|najem|najm/.test(t)) return <Key2 />;
  if (/kredyt|finans|bezpiecz|ubezpiecz/.test(t)) return <Shield />;
  if (/dokument|notariusz|formaln|praw|umow/.test(t)) return <Doc />;
  if (/staging|zdj|sesj|foto|market/.test(t)) return <Camera />;
  if (/zakup|kup|szuka|poszuk/.test(t)) return <Eye />;
  if (/dział|dzial|grunt|teren|rol/.test(t)) return <Pin />;
  return <House />;
}

function Head({ kicker, title, lead }: { kicker: string; title: string; lead?: string }) {
  return (
    <>
      <span className="z-eb z-rv">{kicker}</span>
      <h2 className="z-h2 z-rv">
        <Emph text={title.includes("*") ? title : emphLast(title)} />
      </h2>
      {lead && <p className="z-lead z-rv">{lead}</p>}
    </>
  );
}

/** Ostatnie słowa tytułu kursywą w kolorze marki (jak w demach), gdy tytuł nie ma własnego wyróżnienia. */
function emphLast(title: string): string {
  const w = title.trim().split(/\s+/);
  if (w.length < 3) return title;
  const n = w.length > 5 ? 2 : 1;
  return `${w.slice(0, -n).join(" ")} *${w.slice(-n).join(" ")}*`;
}

/** Tytuł nagłówka w 2-3 liniach z animacją wjazdu (jak w demach). */
function HeroTitle({ text }: { text: string }) {
  const t = text.includes("*") ? text : emphLast(text);
  return (
    <h1>
      <span className="z-ln">
        <span>
          <Emph text={t} />
        </span>
      </span>
    </h1>
  );
}

function Lbl({ src }: { src?: string | null }) {
  return isAiPhoto(src) ? <span className="z-lbl">zdjęcie poglądowe</span> : null;
}

function BlockView({ b, ctx }: { b: Block; ctx: Ctx }) {
  const { site, base, back, state, posts } = ctx;
  const c = site.company;
  const policy = `${base}/polityka-prywatnosci`;
  switch (b.type) {
    case "hero": {
      const photo = b.photo || ctx.photos[0];
      const hl = site.highlights.slice(0, 3);
      const offers = ctx.listings?.length ?? 0;
      return (
        <section className={`z-hero${photo ? "" : " z-noph"}`} id="start" aria-label={c.name}>
          {photo && (
            <div className="z-hero-ph">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="" fetchPriority="high" decoding="async" />
            </div>
          )}
          <Lbl src={photo} />
          <div className="z-w">
            <div>
              <span className="z-eb z-fade">{b.eyebrow || c.city}</span>
              <HeroTitle text={b.title} />
              <p className="z-lead z-fade z-d2" style={{ marginTop: 24 }}>
                {b.lead}
              </p>
              {b.bullets.length > 0 && (
                <div className="z-feats z-fade z-d2">
                  {b.bullets.slice(0, 3).map((t) => (
                    <div key={t}>
                      <Check />
                      {t}
                    </div>
                  ))}
                </div>
              )}
              {(hl.length > 0 || offers > 0) && (
                <div className="z-glass z-fade z-d3" style={{ ["--n" as string]: Math.min(3, hl.length + (offers > 0 ? 1 : 0)) || 1 }}>
                  {offers > 0 && (
                    <div>
                      <small>Oferty</small>
                      <b>{offers}</b>
                      <span>{ofertyPl(offers)}</span>
                    </div>
                  )}
                  {hl.slice(0, offers > 0 ? 2 : 3).map((h) => (
                    <div key={h.label}>
                      <small>{h.label}</small>
                      <b>{h.value}</b>
                    </div>
                  ))}
                </div>
              )}
              <div className="z-cta z-fade z-d3">
                {c.phone && (
                  <a className="z-b z-b-red" href={telHref(c.phone)}>
                    <Phone /> Zadzwoń
                  </a>
                )}
                {offers > 0 ? (
                  <a className="z-b z-b-glass" href={`${base}/oferty`}>
                    Zobacz oferty <Arrow />
                  </a>
                ) : c.whatsapp ? (
                  <a className="z-b z-b-glass" href={waHref(c.whatsapp, WA_TEXT)} rel="noopener" target="_blank">
                    <Whatsapp /> WhatsApp
                  </a>
                ) : null}
              </div>
            </div>
            <div className="z-plan z-fade z-d3" id="f-hero">
              <h2>
                <Emph text={emphLast(b.formTitle)} />
              </h2>
              <p className="z-sub">Oddzwonimy i doradzimy bez zobowiązań.</p>
              <LeadForm site={site} back={back} source="hero" state={state} button={b.formTitle} messageLabel="Czego dotyczy sprawa? (opcjonalnie)" policy={policy} />
            </div>
          </div>
        </section>
      );
    }
    case "uslugi": {
      const photo = ctx.photos[1];
      return (
        <section id="uslugi">
          <div className={`z-w z-split${photo ? "" : " z-solo"}`}>
            <div>
              <Head kicker="Usługi" title={b.title} lead={b.lead} />
              <div className="z-chips">
                {b.items.map((s) => (
                  <div className="z-chip" key={s.title}>
                    <span className="z-ic">{serviceIcon(s.title)}</span>
                    <span>
                      <b>{s.title}</b>
                      <small>{s.text}</small>
                    </span>
                  </div>
                ))}
              </div>
            </div>
            {photo && (
              <div className="z-photo z-rv">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt="" loading="lazy" decoding="async" />
                <Lbl src={photo} />
                {site.highlights[0] && (
                  <div className="z-float">
                    <b>{site.highlights[0].value}</b>
                    <small>{site.highlights[0].label}</small>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      );
    }
    case "oferty": {
      const ls = ctx.listings ?? [];
      if (ls.length)
        return (
          <section className="z-offers" id="oferty">
            <div className="z-w">
              <Head kicker="Oferty" title={b.title} lead={b.lead} />
              <OfferCards listings={[...ls].sort((x, y) => Number(!x.photos[0]) - Number(!y.photos[0])).slice(0, 6)} base={base} site={site} />
              <div className="z-more z-rv">
                <a className="z-b z-b-ink" href={`${base}/oferty`}>
                  Wszystkie oferty ({ls.length}) <Arrow />
                </a>
              </div>
            </div>
          </section>
        );
      if (!b.items.length) return null;
      return (
        <section className="z-offers" id="oferty">
          <div className="z-w">
            <Head kicker="Oferty" title={b.title} lead={b.lead} />
            <div className="z-olist">{b.items.slice(0, 6).map((o, i) => sampleCard(o, i, b.sample, site))}</div>
          </div>
        </section>
      );
    }
    case "galeria": {
      if (!b.photos.length) return null;
      // 1 duże + pełne rzędy: 9, 5 albo tyle, ile jest (bez pustego miejsca na końcu siatki)
      const uniq = [...new Map(b.photos.map((p) => [p.src, p])).values()];
      const n = uniq.length >= 9 ? 9 : uniq.length >= 5 ? 5 : uniq.length;
      return (
        <section id="galeria" style={{ paddingTop: 0 }}>
          <div className="z-w">
            <Head kicker="Galeria" title={b.title} />
            <div className={`z-galeria${n % 2 ? " z-g-big" : ""}`}>
              {uniq.slice(0, n).map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.src} src={p.src} alt={p.alt} loading="lazy" decoding="async" className="z-rv" />
              ))}
            </div>
          </div>
        </section>
      );
    }
    case "formularz": {
      const k = `formularz${"abc"[ctx.formIndex(b)] ?? ""}`;
      return (
        <section id={`formularz-${ctx.formIndex(b)}`} style={{ paddingTop: 0 }}>
          <div className="z-w z-kontakt">
            <div>
              <Head kicker="Formularz" title={b.title} lead={b.lead} />
            </div>
            <div className="z-formbox z-rv" id={`f-${k}`}>
              <LeadForm site={site} back={back} source={k} state={state} button={b.button} withEmail extra={b.fields} policy={policy} />
            </div>
          </div>
        </section>
      );
    }
    case "proces":
      return (
        <section id="jak-dzialamy" style={{ paddingTop: 0 }}>
          <div className="z-w">
            <Head kicker="Jak działamy" title={b.title} />
            <ol className="z-steps">
              {b.steps.map((s, i) => (
                <li className="z-step" key={s.title}>
                  <span className="z-k">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      );
    case "onas": {
      const photo = ctx.photos[2] ?? ctx.photos[1];
      return (
        <section id="o-nas">
          <div className={`z-w z-split${photo ? "" : " z-solo"}`}>
            {photo && (
              <div className="z-photo z-rv">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt="" loading="lazy" decoding="async" />
                <Lbl src={photo} />
              </div>
            )}
            <div className="z-about">
              <Head kicker="O nas" title={b.title === "O nas" ? `Poznaj *${c.name}*` : b.title} />
              <div className="z-lead z-rv">
                {b.paragraphs.map((p) => (
                  <p key={p.slice(0, 24)}>{p}</p>
                ))}
              </div>
              {b.points.length > 0 && (
                <ul className="z-pts z-rv">
                  {b.points.map((p) => (
                    <li key={p}>
                      <Check />
                      {p}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      );
    }
    case "cta":
      return (
        <section className="z-talk" style={{ paddingTop: 0 }} aria-label="Rozmowa">
          <div className="z-w">
            <div className="z-box z-rv" id="f-cta">
              <div>
                <h2>
                  <Emph text={emphLast(b.title)} />
                </h2>
                <p>{b.text}</p>
              </div>
              <PhoneForm site={site} back={back} source="cta" state={state} button={b.button} policy={policy} />
            </div>
          </div>
        </section>
      );
    case "faq":
      return (
        <section id="faq" style={{ paddingTop: 0 }}>
          <div className="z-w z-qa">
            <div className="z-side">
              <span className="z-eb z-rv">Pytania</span>
              <h2 className="z-h2 z-rv">
                <Emph text={emphLast(b.title)} />
              </h2>
            </div>
            <div className="z-faq">
              {b.items.map((q) => (
                <details key={q.q}>
                  <summary>
                    {q.q}
                    <i aria-hidden="true">
                      <Plus />
                    </i>
                  </summary>
                  <p>{q.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      );
    case "blog":
      if (!posts.length) return null;
      return (
        <section className="z-offers" id="poradnik">
          <div className="z-w">
            <div className="z-row">
              <div>
                <Head kicker="Poradnik" title={b.title} lead={b.lead} />
              </div>
              <a className="z-lnk" href={`${base}/blog`}>
                Wszystkie artykuły <Arrow />
              </a>
            </div>
            <PostGrid posts={posts.slice(0, 3)} base={base} site={site} />
          </div>
        </section>
      );
    case "kontakt":
      return (
        <section id="kontakt">
          <div className="z-w z-kontakt">
            <div>
              <Head kicker="Kontakt" title={b.title} lead={b.lead} />
              <ul className="z-info">
                {c.address && (
                  <li className="z-rv">
                    <div>
                      <Pin />
                      <span>
                        <small>Adres</small>
                        <b>{c.address}</b>
                      </span>
                    </div>
                  </li>
                )}
                {c.phone && (
                  <li className="z-rv">
                    <a href={telHref(c.phone)}>
                      <Phone />
                      <span>
                        <small>Telefon</small>
                        <b>{c.phone}</b>
                      </span>
                    </a>
                  </li>
                )}
                {c.email && (
                  <li className="z-rv">
                    <a href={`mailto:${c.email}`}>
                      <Mail />
                      <span>
                        <small>E-mail</small>
                        <b>{c.email}</b>
                      </span>
                    </a>
                  </li>
                )}
                {c.hours && (
                  <li className="z-rv">
                    <div>
                      <Clock />
                      <span>
                        <small>Godziny pracy</small>
                        <b>{c.hours}</b>
                      </span>
                    </div>
                  </li>
                )}
                {c.whatsapp && (
                  <li className="z-rv">
                    <a href={waHref(c.whatsapp, WA_TEXT)} rel="noopener" target="_blank">
                      <Whatsapp />
                      <span>
                        <small>WhatsApp</small>
                        <b>Napisz do nas</b>
                      </span>
                    </a>
                  </li>
                )}
              </ul>
            </div>
            <div className="z-formbox z-rv" id="f-kontakt">
              <h3>
                Wypełnij <em>formularz</em>
              </h3>
              <p className="z-sub">Odpowiemy na e-mail albo oddzwonimy, jak wolisz.</p>
              <LeadForm site={site} back={back} source="kontakt" state={state} button="Wyślij wiadomość" withEmail messageLabel="Wiadomość" policy={policy} />
            </div>
          </div>
        </section>
      );
  }
}

/** Przykładowe oferty z treści strony (gdy biuro nie ma jeszcze ofert w panelu). */
function sampleCard(o: OffersBlock["items"][number], i: number, sample: boolean, site: Site) {
  return (
    <article className="z-offer" key={`${o.title}-${i}`}>
      <div className="z-ph">
        {o.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={o.photo} alt="" loading="lazy" decoding="async" />
        ) : (
          <div className="z-noimg">{o.tag}</div>
        )}
        <span className="z-pill">{sample ? "Przykładowa oferta" : o.tag}</span>
        {o.aiPhoto && <span className="z-lbl">zdjęcie poglądowe</span>}
      </div>
      <div className="z-bd">
        <h3>{cleanOfferTitle(o.title, site.company.name)}</h3>
        {o.place && <p className="z-loc">{o.place}</p>}
        <div className="z-spec">
          {o.area && (
            <div>
              <small>Metraż</small>
              <b>{o.area}</b>
            </div>
          )}
          {o.rooms && (
            <div>
              <small>Pokoje</small>
              <b>{o.rooms}</b>
            </div>
          )}
          <div className="z-pr">
            <small>Cena</small>
            <b>{o.price}</b>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Karty artykułów: na stronie głównej i na liście poradnika. */
export function PostGrid({ posts, base, site }: { posts: BlogPost[]; base: string; site: Site }) {
  return (
    <div className="z-posts">
      {posts.map((p) => {
        const photo = postPhoto(site, p.slug);
        return (
          <a className="z-post z-rv" href={`${base}/blog/${p.slug}`} key={p.slug}>
            <div className="z-ph" aria-hidden="true">
              {photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="" loading="lazy" decoding="async" />
              )}
              <span className="z-min">{p.minutes} min czytania</span>
            </div>
            <div className="z-bd">
              <h3>{p.title}</h3>
              <p>{p.lead}</p>
              <span className="z-lnk">
                Czytaj dalej <Arrow />
              </span>
            </div>
          </a>
        );
      })}
    </div>
  );
}

/** Karty prawdziwych ofert biura (z panelu albo importu), każda prowadzi do swojej podstrony. */
export function OfferCards({ listings, base, site, all }: { listings: Listing[]; base: string; site: Site; all?: boolean }) {
  return (
    <div className={`z-olist${all ? " z-all" : ""}`}>
      {listings.map((o, i) => (
        <a className="z-offer" key={o.id} href={`${base}/oferty/${listingPath(o)}`} data-deal={o.deal} data-kind={o.kind}>
          <div className="z-ph">
            {o.photos[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={o.photos[0]} alt="" loading={i < 3 && !all ? "eager" : "lazy"} decoding="async" />
            ) : (
              <div className="z-noimg">{o.deal === "wynajem" ? "Na wynajem" : "Na sprzedaż"}</div>
            )}
            {o.status === "sprzedana" ? (
              <span className="z-pill z-sold">{o.deal === "wynajem" ? "Wynajęte" : "Sprzedane"}</span>
            ) : (
              <span className="z-pill">{o.deal === "wynajem" ? "Wynajem" : "Sprzedaż"}</span>
            )}
          </div>
          <div className="z-bd">
            <h3>{cleanOfferTitle(o.title, site.company.name)}</h3>
            {o.place && <p className="z-loc">{o.place}</p>}
            <div className="z-spec">
              {o.area ? (
                <div>
                  <small>Metraż</small>
                  <b>{areaText(o)}</b>
                </div>
              ) : null}
              {o.rooms ? (
                <div>
                  <small>Pokoje</small>
                  <b>{o.rooms}</b>
                </div>
              ) : null}
              <div className="z-pr">
                <small>Cena</small>
                <b>{priceText(o)}</b>
              </div>
            </div>
            <div className="z-ft">
              <span>{o.kind === "dzialka" ? "Działka" : o.kind === "dom" ? "Dom" : o.kind === "lokal" ? "Lokal" : o.kind === "mieszkanie" ? "Mieszkanie" : "Nieruchomość"}</span>
              <span className="z-lnk">
                Szczegóły <Arrow />
              </span>
            </div>
          </div>
        </a>
      ))}
    </div>
  );
}

/** Zdjęcia do nagłówka i sekcji: zdjęcie z nagłówka, potem zdjęcia ofert i wygenerowane (bez powtórek). */
function sitePhotos(site: Site, listings: Listing[] = []): string[] {
  const hero = site.blocks.find((b) => b.type === "hero");
  const out: string[] = [];
  const add = (s?: string | null) => s && !out.includes(s) && out.push(s);
  add(hero?.type === "hero" ? hero.photo : null);
  for (const l of listings) add(l.photos[0]);
  for (const p of site.extraPhotos ?? []) add(p);
  const g = site.blocks.find((b) => b.type === "galeria");
  if (g?.type === "galeria") for (const p of g.photos) add(p.src);
  return out;
}

/** Składa stronę z bloków w stylu dem. */
export function Blocks({ site, base, back, state, posts, listings }: Omit<Ctx, "formIndex" | "photos">) {
  const forms = site.blocks.filter((b): b is FormBlock => b.type === "formularz");
  const formIndex = (b: FormBlock) => forms.indexOf(b);
  const photos = sitePhotos(site, listings);
  const order = [...site.blocks].sort((a, b) => Number(b.type === "hero") - Number(a.type === "hero"));
  return (
    <>
      {order.map((b, i) => (
        <BlockView key={`${b.type}-${i}`} b={b} ctx={{ site, base, back, state, posts, listings, formIndex, photos }} />
      ))}
    </>
  );
}

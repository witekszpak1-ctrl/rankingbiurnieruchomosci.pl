import { telHref, waHref } from "@/lib/sites";
import { areaText, listingPath, priceText, type Listing } from "@/lib/oferty";
import type { Block, BlogPost, FormBlock, OffersBlock, Site } from "@/lib/types";
import { Arrow, Camera, Chart, Check, Clock, Doc, Eye, House, Key2, Mail, Phone, Pin, Plus, Ruler, Shield, Whatsapp } from "../Icons";
import { postPhoto } from "@/lib/knowledge";
import { Emph } from "./Emph";
import { LeadForm, PhoneForm, type FormState } from "./LeadForm";

/** Kotwice sekcji, z których korzysta menu w nagłówku. */
export const SECTION_IDS: Partial<Record<Block["type"], { id: string; label: string }>> = {
  uslugi: { id: "uslugi", label: "Usługi" },
  oferty: { id: "oferty", label: "Oferty" },
  galeria: { id: "galeria", label: "Galeria" },
  proces: { id: "jak-dzialamy", label: "Jak działamy" },
  onas: { id: "o-nas", label: "O nas" },
  faq: { id: "faq", label: "Pytania" },
  blog: { id: "poradnik", label: "Poradnik" },
  kontakt: { id: "kontakt", label: "Kontakt" },
};

const OFFERS_SHOWN = 9;

const WA_TEXT = "Dzień dobry, piszę ze strony internetowej.";

type Ctx = { site: Site; base: string; back: string; state: FormState; posts: BlogPost[]; alt: boolean; listings?: Listing[]; formIndex: (b: FormBlock) => number };

/** Ikona usługi dobrana po słowach w nazwie, żeby karty nie wyglądały tak samo. */
function serviceIcon(title: string) {
  const t = title.toLowerCase();
  if (/wycen|cen[ay]/.test(t)) return <Chart />;
  if (/wynaj|najem|najm/.test(t)) return <Key2 />;
  if (/kredyt|finans|bezpiecz/.test(t)) return <Shield />;
  if (/dokument|notariusz|formaln|praw/.test(t)) return <Doc />;
  if (/staging|zdj|sesj|foto/.test(t)) return <Camera />;
  if (/zakup|kup|szuka|poszuk/.test(t)) return <Eye />;
  return <House />;
}

function Head({ kicker, title, lead, center }: { kicker: string; title: string; lead?: string; center?: boolean }) {
  return (
    <div className={`sec-head${center ? " sec-head-c" : ""}`}>
      <span className="eyebrow">{kicker}</span>
      <h2>
        <Emph text={title} />
      </h2>
      {lead && <p>{lead}</p>}
    </div>
  );
}

function BlockView({ b, ctx }: { b: Block; ctx: Ctx }) {
  const { site, base, back, state, posts, alt } = ctx;
  const c = site.company;
  const secClass = `sec${alt ? " sec-alt" : ""}`;
  switch (b.type) {
    case "hero":
      return (
        <section className="hero" id="start">
          <div className="wrap">
            <div className={`hero-panel hero-${b.variant}${b.photo ? " hero-has-photo" : ""}`}>
              {b.variant === "foto" && b.photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="hero-bg" src={b.photo} alt="" fetchPriority="high" decoding="async" />
              )}
              <div className="hero-deco" aria-hidden="true" />
              <div className="hero-copy">
                <div className="hero-tags">
                  <span>{b.eyebrow}</span>
                </div>
                <h1>
                  <Emph text={b.title} />
                </h1>
                <p className="hero-lead">{b.lead}</p>
                <ul className="hero-pills">
                  {b.bullets.map((t) => (
                    <li key={t}>
                      <Check />
                      {t}
                    </li>
                  ))}
                </ul>
                <div className="hero-actions">
                  {c.whatsapp && (
                    <a className="sbtn sbtn-wa" href={waHref(c.whatsapp, WA_TEXT)} rel="noopener" target="_blank">
                      <Whatsapp />
                      Napisz na WhatsApp
                    </a>
                  )}
                  {c.phone && (
                    <a className="sbtn sbtn-glass sbtn-chip sbtn-chip-start" href={telHref(c.phone)}>
                      <Phone />
                      {c.phone}
                    </a>
                  )}
                </div>
              </div>
              <div className="hero-form" id="f-hero">
                <span className="form-kicker">Formularz kontaktowy</span>
                <h2>{b.formTitle}</h2>
                <p className="sub">Zostaw numer, oddzwonimy w godzinach pracy biura.</p>
                <LeadForm site={site} back={back} source="hero" state={state} button={b.formTitle} messageLabel="Czego dotyczy sprawa? (opcjonalnie)" policy={`${base}/polityka-prywatnosci`} />
              </div>
            </div>
            {b.variant === "redakcja" && b.photo && (
              <figure className="hero-band">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.photo} alt={c.name} loading="lazy" decoding="async" />
              </figure>
            )}
            {site.highlights.length > 0 && (
              <ul className="hl">
                {site.highlights.map((h) => (
                  <li key={h.label}>
                    <span className="hl-l">{h.label}</span>
                    <span className="hl-v">{h.value}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      );
    case "uslugi":
      return (
        <section className={secClass} id="uslugi">
          <div className="wrap">
            <Head kicker="Usługi" title={b.title} lead={b.lead} />
            {b.variant === "cards" ? (
              <div className="svc-grid">
                {b.items.map((s) => (
                  <article className="svc" key={s.title}>
                    <span className="svc-ic">{serviceIcon(s.title)}</span>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </article>
                ))}
              </div>
            ) : (
              <ol className="svc-rows">
                {b.items.map((s, i) => (
                  <li key={s.title}>
                    <span className="svc-n">{String(i + 1).padStart(2, "0")}</span>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                    <span className="svc-ic">{serviceIcon(s.title)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      );
    case "oferty": {
      if (ctx.listings?.length)
        return (
          <section className={secClass} id="oferty">
            <div className="wrap">
              <Head kicker="Oferty" title={b.title} lead={b.lead} />
              <OfferCards listings={[...ctx.listings].sort((x, y) => Number(!x.photos[0]) - Number(!y.photos[0])).slice(0, 6)} base={base} />
              {ctx.listings.length > 6 && (
                <p style={{ textAlign: "center", marginTop: 28 }}>
                  <a className="sbtn sbtn-line" href={`${base}/oferty`}>
                    Wszystkie oferty ({ctx.listings.length})
                    <Arrow />
                  </a>
                </p>
              )}
            </div>
          </section>
        );
      const offerCard = (o: OffersBlock["items"][number], i: number) => (
          <article className="offer" key={`${o.title}-${i}`}>
            <div className={`offer-img offer-img-${(i % 3) + 1}${o.photo ? " offer-img-photo" : ""}`}>
              {o.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={o.photo} alt={o.title} loading={i < 3 ? "eager" : "lazy"} decoding="async" />
              ) : (
                <House className="offer-house" />
              )}
              <div className="offer-tags">
                <span>{o.tag}</span>
                {b.sample && <span className="offer-sample">Przykładowa oferta</span>}
              </div>
              {o.aiPhoto && <span className="offer-ai">Zdjęcie poglądowe</span>}
            </div>
            <div className="offer-body">
              <h3>{o.title}</h3>
              <div className="offer-meta">
                {o.place && (
                  <span>
                    <Pin />
                    {o.place}
                  </span>
                )}
                <span>
                  <Ruler />
                  {o.area}
                </span>
                {o.rooms && <span>{o.rooms} pok.</span>}
              </div>
              <div className="offer-price">
                <span>Cena</span>
                <b>{o.price}</b>
              </div>
              {!b.sample && (
                <a className="offer-ask" href={`${base || ""}#kontakt`}>
                  Zapytaj o tę ofertę <Arrow />
                </a>
              )}
            </div>
          </article>
      );
      return (
        <section className={secClass} id="oferty">
          <div className="wrap">
            <Head kicker="Oferty" title={b.title} lead={b.lead} />
            <div className="offers">{b.items.slice(0, OFFERS_SHOWN).map((o, i) => offerCard(o, i))}</div>
            {b.items.length > OFFERS_SHOWN && (
              <details className="offers-more">
                <summary>Pokaż wszystkie oferty ({b.items.length})</summary>
                <div className="offers">{b.items.slice(OFFERS_SHOWN).map((o, i) => offerCard(o, i + OFFERS_SHOWN))}</div>
              </details>
            )}
          </div>
        </section>
      );
    }
    case "galeria":
      return (
        <section className={secClass} id="galeria">
          <div className="wrap">
            <Head kicker="Galeria" title={b.title} />
            <div className="gallery">
              {b.photos.map((p, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.src} src={p.src} alt={p.alt} loading={i < 4 ? "eager" : "lazy"} decoding="async" />
              ))}
            </div>
          </div>
        </section>
      );
    case "formularz":
      return (
        <section className={secClass} id={`formularz-${ctx.formIndex(b)}`}>
          <div className="wrap form-wrap">
            <Head kicker="Formularz" title={b.title} lead={b.lead} />
            <div className="contact-form" id={`f-formularz${"abc"[ctx.formIndex(b)] ?? ""}`}>
              <LeadForm site={site} back={back} source={`formularz${"abc"[ctx.formIndex(b)] ?? ""}`} state={state} button={b.button} withEmail extra={b.fields} />
            </div>
          </div>
        </section>
      );
    case "proces":
      return (
        <section className={secClass} id="jak-dzialamy">
          <div className="wrap">
            <Head kicker="Jak działamy" title={b.title} />
            <ol className="steps">
              {b.steps.map((s, i) => (
                <li className="step" key={s.title}>
                  <span className="step-n">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      );
    case "onas":
      return (
        <section className={secClass} id="o-nas">
          <div className="wrap about">
            <div className="about-dark">
              <span className="about-mono" aria-hidden="true">
                {c.logoText}
              </span>
              <p className="about-name">{c.name}</p>
              <p className="about-city">{c.city}</p>
              <ul>
                {site.highlights.map((h) => (
                  <li key={h.label}>
                    <span>{h.label}</span>
                    <b>{h.value}</b>
                  </li>
                ))}
              </ul>
            </div>
            <div className="about-card">
              <span className="eyebrow">O nas</span>
              <h2>
                <Emph text={b.title === "O nas" ? `Poznaj *${c.name}*` : b.title} />
              </h2>
              {b.paragraphs.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
              <ul className="checks">
                {b.points.map((p) => (
                  <li key={p}>
                    <Check />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      );
    case "cta":
      return (
        <section className="sec sec-cta">
          <div className="wrap">
            <div className="cta-panel" id="f-cta">
              <div>
                <span className="eyebrow eyebrow-light">Bezpłatnie i bez zobowiązań</span>
                <h2>
                  <Emph text={b.title} />
                </h2>
                <p>{b.text}</p>
              </div>
              <PhoneForm site={site} back={back} source="cta" state={state} button={b.button} policy={`${base}/polityka-prywatnosci`} />
            </div>
          </div>
        </section>
      );
    case "faq":
      return (
        <section className={secClass} id="faq">
          <div className="wrap faq-wrap">
            <Head kicker="Pytania" title={b.title} lead="Nie ma tu Twojego pytania? Zapytaj asystenta w prawym dolnym rogu albo zadzwoń." />
            <div className="faq">
              {b.items.map((q) => (
                <details key={q.q}>
                  <summary>
                    {q.q}
                    <span className="faq-ic" aria-hidden="true">
                      <Plus />
                    </span>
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
        <section className={secClass} id="poradnik">
          <div className="wrap">
            <div className="sec-row">
              <Head kicker="Poradnik" title={b.title} lead={b.lead} />
              <a className="sbtn sbtn-link" href={`${base}/blog`}>
                Wszystkie artykuły
                <Arrow />
              </a>
            </div>
            <PostGrid posts={posts.slice(0, 3)} base={base} site={site} />
          </div>
        </section>
      );
    case "kontakt":
      return (
        <section className={secClass} id="kontakt">
          <div className="wrap contact">
            <div className="contact-side">
              <Head kicker="Kontakt" title={b.title} lead={b.lead} />
              <ul className="contact-list">
                {c.phone && (
                  <li>
                    <span className="ci">
                      <Phone />
                    </span>
                    <div>
                      <small>Telefon</small>
                      <a href={telHref(c.phone)}>{c.phone}</a>
                    </div>
                  </li>
                )}
                {c.email && (
                  <li>
                    <span className="ci">
                      <Mail />
                    </span>
                    <div>
                      <small>E-mail</small>
                      <a href={`mailto:${c.email}`}>{c.email}</a>
                    </div>
                  </li>
                )}
                {c.address && (
                <li>
                  <span className="ci">
                    <Pin />
                  </span>
                  <div>
                    <small>Adres</small>
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name}, ${c.address}`)}`} rel="noopener" target="_blank">
                      {c.address}
                    </a>
                  </div>
                </li>
                )}
                {c.hours && (
                <li>
                  <span className="ci">
                    <Clock />
                  </span>
                  <div>
                    <small>Godziny pracy</small>
                    <span>{c.hours}</span>
                  </div>
                </li>
                )}
              </ul>
              {c.whatsapp && (
                <a className="wa-card" href={waHref(c.whatsapp, WA_TEXT)} rel="noopener" target="_blank">
                  <span className="wa-ic">
                    <Whatsapp />
                  </span>
                  <span>
                    <b>Najszybciej przez WhatsApp</b>
                    <small>Odpisujemy zwykle w ciągu kilku godzin</small>
                  </span>
                  <Arrow />
                </a>
              )}
            </div>
            <div className="contact-form" id="f-kontakt">
              <span className="form-kicker">Formularz kontaktowy</span>
              <h3>
                Wypełnij <em>formularz</em>
              </h3>
              <p className="sub">Odpowiemy na e-mail albo oddzwonimy, jak wolisz.</p>
              <LeadForm site={site} back={back} source="kontakt" state={state} button="Wyślij wiadomość" withEmail messageLabel="Wiadomość" policy={`${base}/polityka-prywatnosci`} />
            </div>
          </div>
        </section>
      );
  }
}

/** Karty artykułów: na stronie głównej i na liście poradnika. */
export function PostGrid({ posts, base, site }: { posts: BlogPost[]; base: string; site: Site }) {
  return (
    <div className="posts">
      {posts.map((p, i) => {
        const photo = postPhoto(site, p.slug);
        return (
        <a className="post" href={`${base}/blog/${p.slug}`} key={p.slug}>
          <div className={`post-top post-top-${(i % 3) + 1}${photo ? " post-photo" : ""}`} aria-hidden="true">
            {photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="" loading="lazy" decoding="async" />
            )}
            <span className="post-mins">{p.minutes} min czytania</span>
          </div>
          <div className="post-body">
            <h3>{p.title}</h3>
            <p>{p.lead}</p>
            <span className="post-more">
              Czytaj dalej
              <Arrow />
            </span>
          </div>
        </a>
        );
      })}
    </div>
  );
}

/** Karty prawdziwych ofert biura (z panelu albo importu), każda prowadzi do swojej podstrony. */
export function OfferCards({ listings, base }: { listings: Listing[]; base: string }) {
  return (
    <div className="offers">
      {listings.map((o, i) => (
        <a className="offer offer-link" key={o.id} href={`${base}/oferty/${listingPath(o)}`}>
          <div className={`offer-img offer-img-${(i % 3) + 1}${o.photos[0] ? " offer-photo" : ""}`} style={o.photos[0] ? { backgroundImage: `url("${o.photos[0].replace(/"/g, "%22")}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
            <div className="offer-tags">
              <span>{o.deal === "wynajem" ? "Wynajem" : "Sprzedaż"}</span>
              {o.status === "sprzedana" && <span className="offer-sample">{o.deal === "wynajem" ? "Wynajęte" : "Sprzedane"}</span>}
            </div>
            {!o.photos[0] && <House className="offer-house" />}
          </div>
          <div className="offer-body">
            <h3>{o.title}</h3>
            <div className="offer-meta">
              {o.place && (
                <span>
                  <Pin />
                  {o.place}
                </span>
              )}
              {o.area && (
                <span>
                  <Ruler />
                  {areaText(o)}
                  {o.rooms ? `, ${o.rooms} pok.` : ""}
                </span>
              )}
            </div>
            <div className="offer-price">
              <span>Cena</span>
              <b>{priceText(o)}</b>
            </div>
          </div>
        </a>
      ))}
    </div>
  );
}

/** Składa stronę z bloków. Sekcje z tłem przeplatają się automatycznie, żeby układ był czytelny bez ręcznego ustawiania. */
export function Blocks({ site, base, back, state, posts, listings }: Omit<Ctx, "alt" | "formIndex">) {
  let alt = true;
  const forms = site.blocks.filter((b): b is FormBlock => b.type === "formularz");
  const formIndex = (b: FormBlock) => forms.indexOf(b);
  return (
    <>
      {site.blocks.map((b, i) => {
        const plain = b.type === "hero" || b.type === "cta";
        if (!plain) alt = !alt;
        return <BlockView key={`${b.type}-${i}`} b={b} ctx={{ site, base, back, state, posts, listings, alt: !plain && alt, formIndex }} />;
      })}
    </>
  );
}

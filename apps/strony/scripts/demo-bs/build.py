#!/usr/bin/env python3
"""Demo B&S Nieruchomości, Braniewo (public/demo/bs.html + public/demo/bs/oferta-1.html).

Styl 5 "Czysty produkt" (9.12.2026, po uwagach Witka "mało profesjonalne"):
- paleta 60/30/10: Chalk White (tło) / Onyx (tekst, ciemne pasy, stopka) / złoto z logo B&S (przyciski, znaczniki, ikony na onyksie),
- jeden krój grotesk: Inter Tight 700 na nagłówki (ciasny tracking), Inter na tekst,
- zasady Hallmark: tokeny w :root, bez "eyebrow", bez kursywy w nagłówkach, jeden styl głównego przycisku,
  focus-visible, prefers-reduced-motion, overflow-x: clip, liczby tylko prawdziwe,
- kontrast: menu onyks z złotym logo (logo PNG przezroczyste), "Zadzwoń" złoty, ikony złote na onyksie.
Dane: flyilo-stan.sh 1 strona:b-s-nieruchomosci. Zero linków zewnętrznych, oferta ma własną podstronę.

Użycie: python3 build.py
"""
import html, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent
DEMO = ROOT.parents[1] / "public/demo"
OUT = DEMO / "bs.html"
SUB = DEMO / "bs"
SLUG = "b-s-nieruchomosci"
Z = f"/api/zdjecia/{SLUG}/"
TEL, TEL_H = "+48500255124", "500 255 124"
MAIL = "kontakt@bsnieruchomosci.pl"
esc = html.escape


def svg(d, w=1.7):
    return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>'


I = {
    "arrow": svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    "phone": svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
    "mail": svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
    "pin": svg('<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'),
    "check": svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 2.2),
    "menu": svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    "x": svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    "area": svg('<path d="M4 4h16v16H4z"/><path d="M4 9h5V4M15 20v-5h5"/>'),
}
USL = [
    ("Sprzedaż nieruchomości", "Przygotujemy ofertę domu, mieszkania lub działki, pokażemy ją kupującym i poprowadzimy negocjacje.",
     svg('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>')),
    ("Kupno domu lub mieszkania", "Znajdziemy dom albo mieszkanie w Braniewie i okolicy, dopasowane do Twoich potrzeb i budżetu.",
     svg('<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>')),
    ("Wynajem", "Pośredniczymy w wynajmie domów i mieszkań. Łączymy właścicieli z najemcami.",
     svg('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>')),
    ("Działki budowlane", "Działki w Braniewie i okolicznych miejscowościach, także z wydanymi warunkami zabudowy.",
     svg('<path d="M3 20h18"/><path d="M5 20V9l7-5 7 5v11"/><path d="M9 20v-5h6v5"/>')),
    ("Grunty rolne i gospodarstwa", "Sprzedaż gruntów rolnych, siedlisk i gospodarstw w powiecie braniewskim.",
     svg('<path d="M12 21V10"/><path d="M12 10c0-4 3-6 7-6 0 4-3 6-7 6zM12 13c0-3-2.5-5-6-5 0 3.5 2.5 5 6 5z"/><path d="M4 21h16"/>')),
    ("Lokale użytkowe i hale", "Lokale pod biuro, sklep lub usługi oraz hale na sprzedaż i wynajem.",
     svg('<rect x="3" y="8" width="18" height="12" rx="1"/><path d="M3 8l9-5 9 5M8 20v-6h8v6"/>')),
]
KROKI = [
    ("Rozmowa", "Dzwonisz lub zostawiasz numer. Pytamy, czego szukasz albo co chcesz sprzedać."),
    ("Przygotowanie", "Oglądamy nieruchomość, sprawdzamy dokumenty i przygotowujemy ofertę lub listę propozycji."),
    ("Prezentacje i negocjacje", "Umawiamy oglądanie, odpowiadamy na pytania i prowadzimy rozmowy o cenie."),
    ("Finał transakcji", "Pomagamy przygotować się do umowy i jesteśmy z Tobą aż do podpisania aktu."),
]
FAQ = [
    ("Na jakim obszarze działacie?", "Mamy siedzibę w Braniewie i działamy w powiecie braniewskim i elbląskim, m.in. w Braniewie, Fromborku i okolicznych gminach."),
    ("Ile kosztuje pośrednictwo?", "Wynagrodzenie biura zależy od rodzaju nieruchomości i zakresu usługi. Szczegóły przedstawimy w rozmowie, zanim podpiszemy umowę."),
    ("Jakie dokumenty są potrzebne do sprzedaży?", "Zwykle dokument potwierdzający własność i numer księgi wieczystej, a przy działkach także informacje o przeznaczeniu terenu. Dokładną listę ustalimy po obejrzeniu nieruchomości."),
    ("Czy pomagacie przy wynajmie?", "Tak, pośredniczymy w wynajmie domów i mieszkań. Zadzwoń, a opowiemy, jak to wygląda w Twoim przypadku."),
    ("Jak długo trwa sprzedaż nieruchomości?", "To zależy od rodzaju nieruchomości, lokalizacji i ceny. Po oględzinach powiemy, czego realnie można się spodziewać."),
]
OFERTA = {"tytul": "Mieszkanie w wysokim standardzie", "miejsce": "Braniewo", "metraz": "77,52 m²", "typ": "Sprzedaż",
          "foto": Z + "c1a6c6ebe3a4dcfe67ba.jpg"}
GALERIA = [("6bf70495f8c8e79aa021.jpg", "Braniewo z lotu ptaka"), ("1d43e4256d7f80322df5.jpg", "Zabytkowa kamienica"),
           ("ecd3f2890a7990c3ee05.jpg", "Okolice Braniewa"), ("650479135536db4f6c5f.jpg", "Jadalnia"),
           ("21adbc5a8807063bc24d.jpg", "Wnętrze")]

FONTS = "".join(
    f'@font-face{{font-family:"{fam}";src:url(/demo/fonts/{plik}-latin{ext}-wght-normal.woff2) format("woff2");font-weight:100 900;font-display:swap;unicode-range:{ur}}}'
    for fam, plik in (("IT", "inter-tight"), ("IN", "inter"))
    for ext, ur in (("-ext", "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"),
                    ("", "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"))
)

CSS = FONTS + """
:root{
  --chalk:#f4f2ee;--paper:#fff;--onyx:#141416;--onyx-2:#202024;--ink:#141416;--ink-2:#4b4b52;--ink-3:#6b6b73;
  --line:#e3dfd7;--line-dk:#33333a;--gold:#e0b23a;--gold-hi:#f2c94c;--gold-dk:#c99a22;--gold-ink:#7a5a0c;
  --on-dk:#f4f2ee;--on-dk-2:#b9b9c0;
  --f-d:"IT","Inter Tight",system-ui,sans-serif;--f-b:"IN","Inter",system-ui,sans-serif;
  --r-s:12px;--r-m:20px;--r-l:28px;
  --sh-1:0 1px 2px rgb(20 20 22/.06),0 8px 24px -12px rgb(20 20 22/.14);
  --sh-2:0 2px 4px rgb(20 20 22/.06),0 24px 48px -20px rgb(20 20 22/.28);
  --w:1200px;--pad:clamp(20px,4vw,40px);--sec:clamp(72px,10vw,128px);
}
*,*::before,*::after{box-sizing:border-box}
html,body{overflow-x:clip}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--chalk);color:var(--ink);font:400 17px/1.6 var(--f-b);-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%;height:auto}
a{color:inherit}
h1,h2,h3{font-family:var(--f-d);font-weight:700;letter-spacing:-.035em;line-height:1.04;margin:0;color:var(--ink);text-wrap:balance}
h1{font-size:clamp(40px,5.6vw,76px)}
h2{font-size:clamp(32px,4.4vw,54px)}
h3{font-size:21px;letter-spacing:-.02em;line-height:1.2}
p{margin:0}
.hl{background:linear-gradient(transparent 68%,var(--gold-hi) 68%,var(--gold-hi) 92%,transparent 92%);padding:0 .04em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.w{max-width:var(--w);margin:0 auto;padding:0 var(--pad)}
.sec{padding:var(--sec) 0}
.head{display:grid;gap:18px;margin-bottom:clamp(36px,5vw,56px);max-width:720px}
.head p{color:var(--ink-2);font-size:19px}
:focus-visible{outline:3px solid var(--gold-dk);outline-offset:3px;border-radius:6px}
.skip{position:absolute;left:-9999px}.skip:focus{left:12px;top:12px;z-index:200;background:var(--paper);padding:10px 14px}

/* przyciski: jeden główny styl (czerwona pigułka), drugi onyks */
.b{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:0 26px;border-radius:999px;border:0;
  font:600 16px/1 var(--f-b);text-decoration:none;cursor:pointer;white-space:nowrap;
  transition:transform .2s ease,box-shadow .2s ease,background-color .2s ease,color .2s ease}
.b svg{width:18px;height:18px;flex:none}
.b-gold{background:var(--gold);color:var(--onyx);box-shadow:inset 0 -2px 0 rgb(0 0 0/.12),0 12px 26px -14px rgb(160 115 10/.9)}
.b-gold:hover{background:var(--gold-hi);transform:translateY(-2px)}
.b-dk{background:var(--onyx);color:#fff}
.b-dk:hover{background:#000;transform:translateY(-2px)}
.b-ghost{background:transparent;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--ink)}
.b-ghost:hover{background:var(--ink);color:#fff}
.b-wh{background:#fff;color:var(--onyx)}
.b-wh:hover{transform:translateY(-2px);box-shadow:0 14px 30px -14px rgb(0 0 0/.6)}
.b:active{transform:translateY(1px)}

/* nagłówek: jasny, przyklejony, logo widoczne, "Zadzwoń" onyks (kontrast do menu) */
.top{position:sticky;top:0;z-index:60;background:var(--onyx);border-bottom:1px solid #000}
.top .w{display:flex;align-items:center;gap:28px;min-height:76px}
.logo{display:flex;align-items:center;gap:12px;text-decoration:none;flex:none}
.logo img{height:46px;width:auto}
.logo b{font:700 19px/1.1 var(--f-d);letter-spacing:-.02em;color:var(--gold-hi)}
.logo-t{display:none}
.nav{display:flex;gap:6px;margin-left:auto}
.nav a{padding:10px 14px;border-radius:999px;text-decoration:none;font-weight:500;font-size:15.5px;color:var(--on-dk-2);transition:background-color .2s,color .2s}
.nav a:hover{background:var(--onyx-2);color:#fff}
.top .b{min-height:46px;padding:0 20px;font-size:15px}
.burger{display:none;margin-left:auto;width:48px;height:48px;border-radius:999px;border:1.5px solid var(--line-dk);background:var(--onyx-2);color:#fff;cursor:pointer;align-items:center;justify-content:center}
.burger svg{width:22px;height:22px}
.mnav{display:none}
@media (max-width:900px){
  .nav,.top .b-gold{display:none}
  .burger{display:inline-flex}
  .top .w{min-height:68px}
  .logo img{height:40px}
  .mnav{position:fixed;inset:68px 0 auto 0;z-index:59;background:var(--onyx);border-bottom:1px solid #000;box-shadow:var(--sh-2);padding:12px var(--pad) 24px}
  .mnav.on{display:grid}
  .mnav a{color:#fff;padding:16px 4px;border-bottom:1px solid var(--line-dk);text-decoration:none;font:600 20px/1.2 var(--f-d);letter-spacing:-.02em}
  .mnav .b{margin-top:18px;border-bottom:0;font:600 16px/1 var(--f-b);color:var(--onyx)}
}

/* hero */
.hero{padding:clamp(40px,6vw,72px) 0 clamp(56px,7vw,96px)}
.hero .w{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);gap:clamp(32px,5vw,64px);align-items:center}
.hero-t{display:grid;gap:24px;align-content:center}
.hero-t>p{font-size:clamp(18px,1.6vw,20px);color:var(--ink-2);max-width:540px}
.hero-cta{display:flex;flex-wrap:wrap;gap:12px}
.hero-ph{position:relative;border-radius:var(--r-l);overflow:hidden;aspect-ratio:4/5;background:var(--line);box-shadow:var(--sh-2)}
.hero-ph img{width:100%;height:100%;object-fit:cover}
.hero-ph figcaption{position:absolute;left:16px;bottom:16px;display:flex;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;background:rgb(255 255 255/.92);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font-weight:600;font-size:15px}
.hero-ph figcaption svg{width:18px;height:18px;color:var(--onyx)}
.who{display:flex;align-items:center;gap:14px;color:var(--ink-2);font-size:15.5px}
.who i{display:inline-flex;width:44px;height:44px;border-radius:50%;align-items:center;justify-content:center;background:var(--onyx);color:#fff;font:700 15px/1 var(--f-d);font-style:normal;flex:none}
.who i+i{margin-left:-20px;background:var(--gold);color:var(--onyx);box-shadow:0 0 0 3px var(--chalk)}
.who b{color:var(--ink);font-weight:600}
@media (max-width:900px){
  .hero{padding-top:28px}
  .hero .w{grid-template-columns:minmax(0,1fr);gap:20px}
  .hero-t{display:contents}
  .hero h1{order:1}.hero-ph{order:2;aspect-ratio:16/11;border-radius:var(--r-m)}
  .hero-t>p{order:3}.hero-cta{order:4}.who{order:5}
  .hero-t .b{flex:1 1 auto}
}

/* fakty */
.facts{background:var(--paper);border-block:1px solid var(--line)}
.facts ul{list-style:none;margin:0 auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
.facts li{display:flex;gap:14px;align-items:flex-start;padding:28px clamp(16px,2.4vw,32px);font-weight:500;font-size:16.5px;line-height:1.4}
.facts li+li{border-left:1px solid var(--line)}
.facts svg{width:28px;height:28px;flex:none;padding:5px;border-radius:50%;background:var(--onyx);color:var(--gold-hi)}
@media (max-width:800px){.facts ul{grid-template-columns:minmax(0,1fr)}.facts li+li{border-left:0;border-top:1px solid var(--line)}.facts li{padding:20px 0}}

/* usługi */
.grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
.card{background:var(--paper);border:1px solid var(--line);border-radius:var(--r-m);padding:30px;display:grid;gap:14px;align-content:start;box-shadow:var(--sh-1);transition:transform .25s ease,box-shadow .25s ease}
.card:hover{transform:translateY(-4px);box-shadow:var(--sh-2)}
.card p{color:var(--ink-2);font-size:16px}
.ic{width:52px;height:52px;border-radius:14px;background:var(--onyx);color:var(--gold-hi);display:flex;align-items:center;justify-content:center;margin-bottom:6px}
.ic svg{width:26px;height:26px}
@media (max-width:980px){.grid3{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:620px){.grid3{grid-template-columns:minmax(0,1fr);gap:12px}.card{grid-template-columns:48px minmax(0,1fr);column-gap:16px;row-gap:6px;padding:20px}.card .ic{grid-row:span 2;width:48px;height:48px;margin:0}.card p{font-size:15.5px}}

/* oferta */
.of{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);background:var(--paper);border:1px solid var(--line);border-radius:var(--r-l);overflow:hidden;box-shadow:var(--sh-2);text-decoration:none}
.of-ph{position:relative;min-height:380px;background:var(--line)}
.of-ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .6s ease}
.of:hover .of-ph img{transform:scale(1.03)}
.tag{position:absolute;left:18px;top:18px;padding:8px 14px;border-radius:999px;background:var(--gold);color:var(--onyx);font-weight:600;font-size:14px}
.of-t{padding:clamp(28px,4vw,48px);display:grid;gap:18px;align-content:center}
.meta{display:flex;flex-wrap:wrap;gap:10px}
.meta span{display:inline-flex;align-items:center;gap:8px;padding:9px 14px;border-radius:999px;background:var(--chalk);font-weight:500;font-size:15px}
.meta svg{width:17px;height:17px;color:var(--onyx)}
.price{font:700 28px/1.1 var(--f-d);letter-spacing:-.02em}
.price small{display:block;font:400 15px/1.4 var(--f-b);color:var(--ink-3);letter-spacing:0;margin-top:6px}
@media (max-width:860px){.of{grid-template-columns:minmax(0,1fr)}.of-ph{min-height:0;aspect-ratio:4/3}}

/* galeria */
.gal{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:220px;gap:14px}
.gal figure{margin:0;position:relative;border-radius:var(--r-m);overflow:hidden;background:var(--line)}
.gal figure:first-child{grid-column:span 2;grid-row:span 2}
.gal img{width:100%;height:100%;object-fit:cover;transition:transform .6s ease}
.gal figure:hover img{transform:scale(1.04)}
.gal figcaption{position:absolute;left:12px;bottom:12px;padding:7px 12px;border-radius:999px;background:rgb(20 20 22/.72);color:#fff;font-size:14px;font-weight:500}
@media (max-width:760px){.gal{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:150px;gap:10px}}

/* proces: pas onyks */
.dark{background:var(--onyx);color:var(--on-dk)}
.dark h2,.dark h3{color:#fff}
.dark .head p{color:var(--on-dk-2)}
.steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;counter-reset:k}
.step{border-top:2px solid var(--line-dk);padding-top:26px;display:grid;gap:12px;align-content:start}
.step::before{counter-increment:k;content:counter(k,decimal-leading-zero);font:700 52px/1 var(--f-d);letter-spacing:-.04em;color:var(--gold-hi)}
.step p{color:var(--on-dk-2);font-size:16px}
.step:first-child{border-top-color:var(--gold-hi)}
@media (max-width:900px){.steps{grid-template-columns:repeat(2,minmax(0,1fr));gap:36px 18px}}
@media (max-width:520px){.steps{grid-template-columns:minmax(0,1fr)}}

/* o nas */
.about{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:clamp(32px,5vw,72px);align-items:center}
.about figure{margin:0;position:relative;border-radius:var(--r-l);overflow:hidden;aspect-ratio:4/5;background:var(--line);box-shadow:var(--sh-2)}
.about figure img{width:100%;height:100%;object-fit:cover}
.about figcaption{position:absolute;right:12px;bottom:12px;padding:6px 11px;border-radius:999px;background:rgb(20 20 22/.6);color:#fff;font-size:12.5px}
.about-t{display:grid;gap:20px}
.about-t>p{color:var(--ink-2)}
.ppl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:8px}
.pp{background:var(--paper);border:1px solid var(--line);border-radius:var(--r-m);padding:22px;display:grid;gap:4px;box-shadow:var(--sh-1)}
.pp b{font:700 19px/1.2 var(--f-d);letter-spacing:-.02em}
.pp span{color:var(--ink-3);font-size:15px}
.pp a{margin-top:10px;display:inline-flex;align-items:center;gap:8px;font-weight:600;text-decoration:underline;text-decoration-color:var(--gold);text-decoration-thickness:2px;text-underline-offset:5px;color:var(--onyx)}
.pp a svg{width:17px;height:17px}
.pp a:hover{text-decoration-color:var(--onyx)}
@media (max-width:900px){.about{grid-template-columns:minmax(0,1fr)}.about figure{aspect-ratio:4/3}}
@media (max-width:520px){.ppl{grid-template-columns:minmax(0,1fr)}}

/* faq */
.faq{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:clamp(32px,5vw,72px);align-items:start}
.faq .head{margin:0;position:sticky;top:110px}
details{border-bottom:1px solid var(--line)}
details:first-child{border-top:1px solid var(--line)}
summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;gap:20px;align-items:center;padding:24px 0;font:600 19px/1.35 var(--f-d);letter-spacing:-.015em}
summary::-webkit-details-marker{display:none}
summary i{flex:none;width:36px;height:36px;border-radius:50%;background:var(--paper);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:20px;transition:transform .25s ease,background-color .25s,color .25s}
details[open] summary i{transform:rotate(45deg);background:var(--onyx);color:#fff;border-color:var(--onyx)}
details p{padding:0 56px 24px 0;color:var(--ink-2)}
@media (max-width:900px){.faq{grid-template-columns:minmax(0,1fr)}.faq .head{position:static}details p{padding-right:0}}

/* kontakt: numer telefonu jako podpis strony */
.contact{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:clamp(32px,5vw,72px);align-items:start}
.contact-t{display:grid;gap:22px}
.bigtel{display:inline-block;font:700 clamp(46px,8.4vw,108px)/.95 var(--f-d);letter-spacing:-.05em;color:var(--ink);text-decoration:none;white-space:nowrap}
.bigtel{background:linear-gradient(transparent 78%,var(--gold-hi) 78%);}.bigtel:hover{background:linear-gradient(transparent 0,var(--gold-hi) 0)}
.cl{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.cl li{display:flex;gap:12px;align-items:center;color:var(--ink-2)}
.cl svg{width:20px;height:20px;color:var(--onyx);flex:none}
.cl a{color:var(--ink);font-weight:500}
@media (max-width:900px){.contact{grid-template-columns:minmax(0,1fr)}}

/* formularz */
.fcard{background:var(--paper);border:1px solid var(--line);border-radius:var(--r-l);padding:clamp(24px,3vw,36px);box-shadow:var(--sh-2);display:grid;gap:18px}
.fcard h3{font-size:26px;letter-spacing:-.03em}
.fcard>p{color:var(--ink-2);font-size:16px;margin-top:-8px}
.f{display:grid;gap:14px}
.row2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.fld{display:grid;gap:7px;font-weight:500;font-size:14.5px;color:var(--ink-2)}
.fld input,.fld select{width:100%;min-height:52px;padding:0 16px;border-radius:var(--r-s);border:1.5px solid var(--line);background:var(--chalk);font:500 16px var(--f-b);color:var(--ink);transition:border-color .2s,background-color .2s;appearance:none;-webkit-appearance:none}
.fld select{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23141416' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 14px center;background-size:18px;padding-right:44px}
.fld input:hover,.fld select:hover{border-color:#cfc9bf}
.fld input:focus,.fld select:focus{outline:none;border-color:var(--ink);background-color:#fff}
.f .b{width:100%}
.hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.rodo{font-size:13px;color:var(--ink-3);line-height:1.5}
.rodo a{color:var(--ink-2)}
@media (max-width:420px){.row2{grid-template-columns:minmax(0,1fr)}}

/* stopka */
.foot{background:var(--onyx);color:var(--on-dk-2);padding:72px 0 40px;box-shadow:0 160px 0 var(--onyx)}
.foot .w{display:grid;grid-template-columns:minmax(0,1.4fr) repeat(2,minmax(0,1fr));gap:40px}
.foot b{display:block;color:#fff;font:700 22px/1.2 var(--f-d);letter-spacing:-.02em;margin-bottom:12px}
.foot h4{margin:0 0 14px;color:#fff;font:600 16px/1.2 var(--f-b)}
.foot ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.foot a{color:var(--on-dk);text-decoration:none}
.foot a:hover{color:#fff;text-decoration:underline}
.foot .legal{grid-column:1/-1;border-top:1px solid var(--line-dk);padding-top:24px;font-size:14px}
@media (max-width:760px){.foot .w{grid-template-columns:minmax(0,1fr)}}

/* podstrona oferty */
.crumbs{display:flex;gap:10px;flex-wrap:wrap;font-size:15px;color:var(--ink-3);margin-bottom:22px}
.crumbs a{color:var(--ink-2)}
.od{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:clamp(28px,4vw,56px);align-items:start}
.od-ph{border-radius:var(--r-l);overflow:hidden;aspect-ratio:3/2;background:var(--line);box-shadow:var(--sh-2)}
.od-ph img{width:100%;height:100%;object-fit:cover}
.od-t{display:grid;gap:18px;margin-top:28px}
.od-t p{color:var(--ink-2)}
.od aside{position:sticky;top:100px}
@media (max-width:900px){.od{grid-template-columns:minmax(0,1fr)}.od aside{position:static}}

/* jedno wejście sekcji (Hallmark: jedna animacja na stronę) */
.rv{opacity:0;transform:translateY(16px);transition:opacity .7s ease,transform .7s cubic-bezier(.2,.7,.2,1)}
.rv.in{opacity:1;transform:none}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important}.rv{opacity:1;transform:none}}
"""

JS = """<script>
(function(){var b=document.querySelector('.burger'),m=document.getElementById('mnav');
if(b&&m){b.addEventListener('click',function(){var on=m.classList.toggle('on');b.setAttribute('aria-expanded',on);b.innerHTML=on?b.dataset.x:b.dataset.m});
m.addEventListener('click',function(e){if(e.target.closest('a')){m.classList.remove('on');b.setAttribute('aria-expanded','false');b.innerHTML=b.dataset.m}})}
document.querySelectorAll('img[data-fb]').forEach(function(i){function f(){var s=document.createElement('b');s.className='logo-n';s.textContent=i.dataset.fb;i.replaceWith(s)}if(i.complete&&!i.naturalWidth)f();else i.addEventListener('error',f)});
var r=document.querySelectorAll('.rv');if(!('IntersectionObserver' in window)){r.forEach(function(e){e.classList.add('in')});return}
var o=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');o.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});r.forEach(function(e){o.observe(e)})})();
</script>"""


def head(title, desc, path):
    return (f'<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            f'<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><meta name="theme-color" content="#141416">'
            f'<link rel="canonical" href="https://flyilo.com/demo/{path}">'
            f'<link rel="preload" href="/demo/fonts/inter-tight-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>'
            f'<style>{CSS}</style></head><body><a class="skip" href="#top">Przejdź do treści</a>')


NAV = [("/demo/bs.html#uslugi", "Usługi"), ("/demo/bs.html#oferta", "Oferta"), ("/demo/bs.html#wspolpraca", "Współpraca"),
       ("/demo/bs.html#o-nas", "O nas"), ("/demo/bs.html#kontakt", "Kontakt")]


def top():
    links = "".join(f'<a href="{h}">{t}</a>' for h, t in NAV)
    return (f'<header class="top"><div class="w"><a class="logo" href="/demo/bs.html" aria-label="B&amp;S Nieruchomości, strona główna">'
            f'<img src="/api/logo/{SLUG}" alt="B&amp;S Nieruchomości" width="120" height="46" data-fb="B&amp;S Nieruchomości"></a>'
            f'<nav class="nav" aria-label="Menu">{links}</nav>'
            f'<a class="b b-gold" href="tel:{TEL}">{I["phone"]}Zadzwoń</a>'
            f'<button class="burger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="mnav" data-m=\'{I["menu"]}\' data-x=\'{I["x"]}\'>{I["menu"]}</button></div>'
            f'<nav class="mnav" id="mnav" aria-label="Menu na telefonie">{links}<a class="b b-gold" href="tel:{TEL}">{I["phone"]}Zadzwoń {TEL_H}</a></nav></header>')


def form(src, btn="Proszę o telefon"):
    return (f'<form class="f" action="/api/lead" method="post"><input type="hidden" name="slug" value="{SLUG}"><input type="hidden" name="back" value="/s/{SLUG}">'
            f'<input type="hidden" name="source" value="{src}"><input class="hp" tabindex="-1" autocomplete="off" name="website" aria-hidden="true">'
            f'<label class="fld"><span>Czego szukasz?</span><select name="message"><option>Chcę sprzedać nieruchomość</option><option>Chcę kupić dom lub mieszkanie</option>'
            f'<option>Szukam działki</option><option>Wynajem</option><option>Grunt rolny lub gospodarstwo</option><option>Lokal użytkowy</option></select></label>'
            f'<div class="row2"><label class="fld"><span>Imię</span><input name="name" autocomplete="name" maxlength="120" placeholder="Anna"></label>'
            f'<label class="fld"><span>Telefon</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="40" placeholder="600 100 200"></label></div>'
            f'<button class="b b-gold" type="submit">{btn} {I["arrow"]}</button></form>'
            f'<p class="rodo">Wysyłając formularz, zgadzasz się na kontakt w sprawie zapytania. Administratorem danych jest Bogdanowicz &amp; Semkiw s.c., '
            f'szczegóły w <a href="/s/{SLUG}/polityka-prywatnosci">polityce prywatności</a>.</p>')


def foot():
    return (f'<footer class="foot"><div class="w"><div><b>B&amp;S Nieruchomości</b><p>Pośrednictwo w obrocie nieruchomościami w Braniewie, '
            f'Fromborku i okolicy. Domy, mieszkania, działki, grunty i lokale.</p></div>'
            f'<div><h4>Strona</h4><ul>{"".join(f"<li><a href=\"{h}\">{t}</a></li>" for h, t in NAV)}<li><a href="/demo/bs/oferta-1.html">Aktualna oferta</a></li></ul></div>'
            f'<div><h4>Kontakt</h4><ul><li><a href="tel:{TEL}">+48 {TEL_H}</a></li><li><a href="mailto:{MAIL}">{MAIL}</a></li><li>14-500 Braniewo</li>'
            f'<li><a href="/s/{SLUG}/polityka-prywatnosci">Polityka prywatności</a></li></ul></div>'
            f'<p class="legal">Pośrednictwo w obrocie nieruchomościami Bogdanowicz &amp; Semkiw s.c., Braniewo.</p></div></footer>')


def strona(path, title, desc, body):
    s = head(title, desc, path) + top() + f'<main id="top">{body}</main>' + foot() + JS + "\n</body></html>\n"
    p = DEMO / path
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(s)
    return s


o = OFERTA
karta_oferty = (
    f'<a class="of rv" href="/demo/bs/oferta-1.html"><div class="of-ph"><img src="{o["foto"]}" alt="{esc(o["tytul"])}, {o["miejsce"]}" loading="lazy" width="900" height="600">'
    f'<span class="tag">{o["typ"]}</span></div><div class="of-t"><h3 style="font-size:clamp(26px,2.6vw,34px);letter-spacing:-.03em">{esc(o["tytul"])}</h3>'
    f'<div class="meta"><span>{I["pin"]}{o["miejsce"]}</span><span>{I["area"]}{o["metraz"]}</span></div>'
    f'<p class="price">Cena na zapytanie<small>Zadzwoń, podamy cenę i umówimy oglądanie.</small></p>'
    f'<span class="b b-dk" style="justify-self:start">Zobacz ofertę {I["arrow"]}</span></div></a>'
)

body = (
    # hero
    f'<section class="hero"><div class="w"><div class="hero-t">'
    f'<h1>Sprzedaj lub kup nieruchomość <span class="hl">w Braniewie</span></h1>'
    f'<p>Domy, mieszkania, działki i gospodarstwa w powiecie braniewskim i elbląskim. Rozmawiasz bezpośrednio z właścicielami biura.</p>'
    f'<div class="hero-cta"><a class="b b-gold" href="#kontakt">Zostaw numer {I["arrow"]}</a><a class="b b-ghost" href="tel:{TEL}">{I["phone"]}{TEL_H}</a></div>'
    f'<div class="who"><i>P</i><i>M</i><span><b>Patryk i Magda</b>, wspólnicy biura, odbierają telefon osobiście.</span></div></div>'
    f'<figure class="hero-ph" style="margin:0"><img src="{Z}0d897bdf17949b03d7f0.jpg" alt="Dom jednorodzinny w okolicy Braniewa" width="960" height="1200" fetchpriority="high">'
    f'<figcaption>{I["pin"]}Braniewo, Frombork i okolice</figcaption></figure></div></section>'
    # fakty
    f'<section class="facts" aria-label="Dlaczego B&amp;S"><ul class="w">'
    f'<li>{I["check"]}Znamy lokalny rynek Braniewa i Fromborka</li>'
    f'<li>{I["check"]}Zaplecze prawne z pracy w kancelariach radców prawnych</li>'
    f'<li>{I["check"]}Bezpośredni kontakt z właścicielami biura</li></ul></section>'
    # usługi
    f'<section class="sec" id="uslugi"><div class="w"><div class="head rv"><h2>Pomożemy przy każdej nieruchomości</h2>'
    f'<p>Od mieszkania w bloku po gospodarstwo pod Fromborkiem. Jedno biuro, jedna rozmowa.</p></div><div class="grid3">'
    + "".join(f'<article class="card rv"><span class="ic">{ic}</span><h3>{t}</h3><p>{d}</p></article>' for t, d, ic in USL)
    + '</div></div></section>'
    # oferta
    f'<section class="sec" id="oferta" style="padding-top:0"><div class="w"><div class="head rv"><h2>Aktualna oferta</h2>'
    f'<p>Zadzwoń, aby umówić prezentację albo zapytać o szczegóły.</p></div>{karta_oferty}</div></section>'
    # galeria
    f'<section class="sec" style="padding-top:0"><div class="w"><div class="head rv"><h2>Braniewo i okolice, które dobrze znamy</h2></div><div class="gal rv">'
    + "".join(f'<figure><img src="{Z}{f}" alt="{a}" loading="lazy" width="800" height="600"><figcaption>{a}</figcaption></figure>' for f, a in GALERIA)
    + '</div></div></section>'
    # proces
    f'<section class="sec dark" id="wspolpraca"><div class="w"><div class="head rv"><h2>Od pierwszej rozmowy do aktu notarialnego</h2>'
    f'<p>Cztery proste kroki. Przy każdym wiesz, co się dzieje i co będzie dalej.</p></div><div class="steps">'
    + "".join(f'<div class="step rv"><h3>{t}</h3><p>{d}</p></div>' for t, d in KROKI)
    + f'</div><div style="margin-top:56px" class="rv"><a class="b b-wh" href="#kontakt">Zacznijmy od rozmowy {I["arrow"]}</a></div></div></section>'
    # o nas
    f'<section class="sec" id="o-nas"><div class="w about"><figure class="rv"><img src="{Z}4c2289a293b9d548ea23.webp" alt="Przekazanie kluczy do mieszkania" loading="lazy" width="900" height="1125">'
    f'<figcaption>Zdjęcie poglądowe</figcaption></figure><div class="about-t rv"><h2>Biuro prowadzą Patryk i Magda</h2>'
    f'<p>B&amp;S Nieruchomości to biuro wspólników Patryka Bogdanowicza i Magdaleny Semkiw z siedzibą w Braniewie. Działamy w powiecie braniewskim i elbląskim.</p>'
    f'<p>Doświadczenie zdobyliśmy w kancelariach radców prawnych w Trójmieście i Elblągu oraz jako agent i broker ubezpieczeniowy. Dlatego dobrze znamy formalności i negocjacje.</p>'
    f'<div class="ppl"><div class="pp"><b>Patryk Bogdanowicz</b><span>Wspólnik</span><a href="tel:{TEL}">{I["phone"]}{TEL_H}</a></div>'
    f'<div class="pp"><b>Magdalena Semkiw</b><span>Wspólniczka</span><a href="tel:+48530252600">{I["phone"]}530 252 600</a></div></div></div></div></section>'
    # faq
    f'<section class="sec" style="padding-top:0"><div class="w faq"><div class="head rv"><h2>Odpowiedzi na częste pytania</h2>'
    f'<p>Nie ma tu Twojego pytania? Zadzwoń, odpowiemy od razu.</p></div><div class="rv">'
    + "".join(f'<details{" open" if i == 0 else ""}><summary>{esc(q)}<i aria-hidden="true">+</i></summary><p>{esc(a)}</p></details>' for i, (q, a) in enumerate(FAQ))
    + '</div></div></section>'
    # kontakt
    f'<section class="sec" id="kontakt" style="background:var(--paper);border-top:1px solid var(--line)"><div class="w contact"><div class="contact-t rv">'
    f'<h2>Porozmawiajmy o Twojej nieruchomości</h2><a class="bigtel" href="tel:{TEL}">{TEL_H}</a>'
    f'<ul class="cl"><li>{I["phone"]}Magda: <a href="tel:+48530252600">530 252 600</a></li><li>{I["mail"]}<a href="mailto:{MAIL}">{MAIL}</a></li>'
    f'<li>{I["pin"]}14-500 Braniewo</li></ul></div>'
    f'<div class="fcard rv"><h3>Zostaw numer, oddzwonimy</h3><p>Patryk lub Magda oddzwonią i porozmawiają o Twojej sprawie.</p>{form("demo-bs-kontakt")}</div></div></section>'
)
s = strona("bs.html", "B&S Nieruchomości Braniewo - sprzedaż, kupno i wynajem nieruchomości",
           "Biuro nieruchomości w Braniewie. Domy, mieszkania, działki, gospodarstwa i lokale w powiecie braniewskim i elbląskim. Zadzwoń: 500 255 124.", body)

# podstrona oferty
pod = (
    f'<section class="sec" style="padding-top:clamp(32px,5vw,56px)"><div class="w"><nav class="crumbs" aria-label="Ścieżka"><a href="/demo/bs.html">Strona główna</a>'
    f'<span>/</span><a href="/demo/bs.html#oferta">Oferta</a><span>/</span><span>{esc(o["tytul"])}</span></nav>'
    f'<div class="od"><div><div class="od-ph"><img src="{o["foto"]}" alt="{esc(o["tytul"])}, {o["miejsce"]}" width="1200" height="800" fetchpriority="high"></div>'
    f'<div class="od-t"><h1 style="font-size:clamp(34px,4.6vw,56px)">{esc(o["tytul"])}</h1>'
    f'<div class="meta"><span>{I["pin"]}{o["miejsce"]}</span><span>{I["area"]}{o["metraz"]}</span><span>{o["typ"]}</span></div>'
    f'<p>Mieszkanie o powierzchni {o["metraz"]} w Braniewie, wykończone w wysokim standardzie. Pełny opis, zdjęcia wszystkich pomieszczeń i cenę '
    f'przekażemy telefonicznie lub mailowo. Chętnie pokażemy mieszkanie na miejscu.</p>'
    f'<div class="hero-cta"><a class="b b-gold" href="tel:{TEL}">{I["phone"]}Zadzwoń {TEL_H}</a><a class="b b-ghost" href="mailto:{MAIL}?subject=Mieszkanie%2077%2C52%20m2%20Braniewo">{I["mail"]}Napisz</a></div></div></div>'
    f'<aside class="fcard"><p class="price" style="margin:0">Cena na zapytanie</p><h3>Umów oglądanie</h3><p>Zostaw numer, oddzwonimy i ustalimy termin.</p>{form("demo-bs-oferta-1", "Umów oglądanie")}</aside></div></div></section>'
)
strona("bs/oferta-1.html", f'{o["tytul"]}, {o["miejsce"]}, {o["metraz"]} | B&S Nieruchomości',
       f'{o["tytul"]} w Braniewie, {o["metraz"]}. Zadzwoń do B&S Nieruchomości i umów oglądanie.', pod)

zew = [m for f in [OUT, SUB / "oferta-1.html"] for m in re.findall(r'<a [^>]*href="(https?://[^"]+)"', f.read_text())]
assert not zew, f"linki zewnętrzne: {zew[:5]}"
assert "—" not in s and "–" not in s, "długi myślnik"
print(OUT, len(s))

import runpy as _r; _r.run_path(str(ROOT.parent / "demo-wspolne/lcp.py"))
import runpy as _r; _r.run_path(str(ROOT.parent / "demo-wspolne/zamow.py"))

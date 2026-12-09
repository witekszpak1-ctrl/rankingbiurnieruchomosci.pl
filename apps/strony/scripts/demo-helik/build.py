#!/usr/bin/env python3
"""Demo Biuro Obrotu Nieruchomościami Helik, Gniezno (public/demo/helik.html).

Styl 6 "Granat i sygnał" (9.12.2026), na bazie zaakceptowanego B&S (styl 5) i palety Witka
Gypsum White / Prussian Velvet / Traffic Orange (60/30/10):
- tło Gypsum #f2f0eb, granat Prussian #1b2a47 (menu, ciemne pasy, nagłówki), pomarańcz #f25c05 tylko na przyciskach i znacznikach,
- Sora 700 na nagłówki, DM Sans na tekst,
- hero: granatowy panel z tekstem obok dużego zdjęcia, pasek prawdziwych liczb (12 lat, licencja 5540, certyfikat 127),
- firma nie ma logo (napis "Helik" w menu), nie ma ofert (sekcja ofert pominięta), zdjęcia to grafiki GPT z etykietą "Zdjęcie poglądowe".
Zasady Hallmark jak w demo-bs. Zero linków zewnętrznych.

Użycie: python3 build.py
"""
import html, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent
DEMO = ROOT.parents[1] / "public/demo"
OUT = DEMO / "helik.html"
SLUG = "biuro-obrotu-nieruchomosciami-helik"
Z = f"/api/zdjecia/{SLUG}/"
TEL, TEL_H = "+48662042226", "662 042 226"
TEL2, TEL2_H = "+48614258586", "61 425 85 86"
ADR = "ul. Dąbrówki 18, 62-200 Gniezno"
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
FONTS = "".join(
    f'@font-face{{font-family:"{fam}";src:url(/demo/fonts/{plik}-latin{ext}-wght-normal.woff2) format("woff2");font-weight:100 900;font-display:swap;unicode-range:{ur}}}'
    for fam, plik in (("IT", "sora"), ("IN", "dm-sans"))
    for ext, ur in (("-ext", "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"),
                    ("", "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"))
)

CSS = FONTS + """
:root{
  --chalk:#f2f0eb;--paper:#fff;--onyx:#1b2a47;--onyx-2:#243659;--ink:#131b2e;--ink-2:#465068;--ink-3:#626b80;
  --line:#e1ddd4;--line-dk:#33466b;--gold:#f25c05;--gold-hi:#ff7a2e;--gold-dk:#d94f00;--gold-ink:#a33c00;
  --on-dk:#f2f0eb;--on-dk-2:#b8c2d6;
  --f-d:"IT","Sora",system-ui,sans-serif;--f-b:"IN","DM Sans",system-ui,sans-serif;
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
h1,h2,h3{font-family:var(--f-d);font-weight:700;letter-spacing:-.03em;line-height:1.08;margin:0;color:var(--ink);text-wrap:balance}
h1{font-size:clamp(40px,5.6vw,76px)}
h2{font-size:clamp(32px,4.4vw,54px)}
h3{font-size:21px;letter-spacing:-.02em;line-height:1.2}
p{margin:0}
.hl{color:var(--gold-hi)}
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
.b-gold{background:var(--gold);color:#fff;box-shadow:inset 0 -2px 0 rgb(0 0 0/.12),0 12px 26px -14px rgb(242 92 5/.75)}
.b-gold:hover{background:var(--gold-dk);transform:translateY(-2px)}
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
  .mnav .b{margin-top:18px;border-bottom:0;font:600 16px/1 var(--f-b);color:#fff}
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
.who i+i{margin-left:-20px;background:var(--gold);color:#fff;box-shadow:0 0 0 3px var(--chalk)}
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
.tag{position:absolute;left:18px;top:18px;padding:8px 14px;border-radius:999px;background:var(--gold);color:#fff;font-weight:600;font-size:14px}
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
.bigtel{box-shadow:inset 0 -.14em 0 var(--gold)}.bigtel:hover{color:var(--gold-dk)}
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

/* hero Helik: granatowy panel z tekstem + zdjęcie na pełną wysokość */
.hx{background:var(--onyx);color:var(--on-dk)}
.hx .w{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0;max-width:none;padding:0}
.hx-t{padding:clamp(48px,6vw,96px) clamp(24px,4vw,64px) clamp(48px,6vw,88px) max(var(--pad),calc((100vw - var(--w))/2 + var(--pad)));display:grid;gap:26px;align-content:center}
.hx h1{color:#fff;font-size:clamp(38px,4.8vw,66px)}
.hx-t>p{color:var(--on-dk-2);font-size:clamp(17px,1.5vw,19px);max-width:520px}
.hx .b-ghost{color:#fff;box-shadow:inset 0 0 0 1.5px rgb(255 255 255/.5)}
.hx .b-ghost:hover{background:#fff;color:var(--onyx)}
.hx figure{margin:0;position:relative;min-height:560px}
.hx figure img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pog{position:absolute;right:12px;bottom:12px;padding:6px 11px;border-radius:999px;background:rgb(19 27 46/.6);color:#fff;font-size:12.5px}
.stats{background:var(--paper);border-bottom:1px solid var(--line)}
.stats ul{list-style:none;margin:0 auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
.stats li{padding:30px clamp(16px,2.4vw,32px);display:grid;gap:4px}
.stats li+li{border-left:1px solid var(--line)}
.stats b{font:700 clamp(26px,2.6vw,34px)/1.1 var(--f-d);letter-spacing:-.03em;color:var(--onyx)}
.stats b span{color:var(--gold)}
.stats small{color:var(--ink-2);font-size:15.5px}
.skup{background:linear-gradient(135deg,var(--gold) 0%,var(--gold-dk) 100%);color:#fff;border-radius:var(--r-l);padding:clamp(32px,5vw,56px);display:grid;grid-template-columns:minmax(0,1.3fr) auto;gap:28px;align-items:center;box-shadow:var(--sh-2)}
.skup h2{color:#fff}
.skup p{font-size:18px;color:#fff;opacity:.95;margin-top:12px;max-width:620px}
.skup .b{background:var(--onyx);color:#fff}
.skup .b:hover{background:#0f1830}
@media (max-width:900px){
  .hx .w{grid-template-columns:minmax(0,1fr)}
  .hx-t{padding:36px var(--pad) 40px}
  .hx figure{min-height:0;aspect-ratio:16/10;order:-1}
  .hx-t .b{flex:1 1 auto}
  .stats ul{grid-template-columns:minmax(0,1fr)}.stats li+li{border-left:0;border-top:1px solid var(--line)}.stats li{padding:18px 0}
  .skup{grid-template-columns:minmax(0,1fr)}
}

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
            f'<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><meta name="theme-color" content="#1b2a47">'
            f'<link rel="canonical" href="https://flyilo.com/demo/{path}">'
            f'<link rel="preload" href="/demo/fonts/sora-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>'
            f'<style>{CSS}</style></head><body><a class="skip" href="#top">Przejdź do treści</a>')



NAV = [("/demo/helik.html#uslugi", "Usługi"), ("/demo/helik.html#skup", "Skup za gotówkę"), ("/demo/helik.html#wspolpraca", "Współpraca"),
       ("/demo/helik.html#o-biurze", "O biurze"), ("/demo/helik.html#kontakt", "Kontakt")]
USL = [
    ("Sprzedaż i wynajem", "Znajdziemy kupca lub najemcę dla mieszkania, domu albo lokalu. Przygotujemy i pokażemy ofertę.",
     svg('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>')),
    ("Bezpieczny zakup domu", "Także spoza naszej oferty. Przygotujemy dokumentację i ekspertyzę techniczną budynku.",
     svg('<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>')),
    ("Sprawdzenie działki", "Przed zakupem sprawdzimy grunt, przyłącza i dostęp do drogi publicznej, czyli ukryte koszty.",
     svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>')),
    ("Spadki i stan prawny", "Pomożemy uregulować stan prawny odziedziczonej nieruchomości i zebrać dokumenty do odbioru domu.",
     svg('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>')),
    ("Wycena nieruchomości", "Wycena poglądowa albo pełna wycena z operatem rzeczoznawcy majątkowego.",
     svg('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>')),
    ("Zarządzanie i remonty", "Licencjonowany zarządca. Gdy nie masz czasu na remont mieszkania, przeprowadzimy go za Ciebie.",
     svg('<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>')),
]
KROKI = [
    ("Rozmowa", "Dzwonisz lub zostawiasz numer. Pytamy o Twoją sytuację i oczekiwania."),
    ("Spotkanie w biurze", "Zapraszamy na ul. Dąbrówki 18 w Gnieźnie. Omawiamy nieruchomość, dokumenty i warunki."),
    ("Sprawdzenie i przygotowanie", "Sprawdzamy stan prawny i techniczny, przygotowujemy dokumenty, wycenę i ofertę."),
    ("Bezpieczna transakcja", "Prowadzimy sprzedaż, zakup lub wynajem do końca, dbając o bezpieczeństwo prawne."),
]
FAQ = [
    ("Czy kupicie mieszkanie lub dom w złym stanie?", "Tak. Kupujemy nieruchomości zaniedbane, do kapitalnego remontu lub wymagające opróżnienia. Płacimy gotówką. Kwotę ustalimy po obejrzeniu."),
    ("Odziedziczyłem nieruchomość. Od czego zacząć?", "Najpierw trzeba uregulować stan prawny, np. przeprowadzić postępowanie spadkowe i wpisać się do księgi wieczystej. Przeprowadzimy Cię przez te kroki."),
    ("Czy pomożecie kupić dom spoza Waszej oferty?", "Tak. Doradzimy, jak kupić bezpiecznie, przygotujemy dokumentację i ekspertyzę techniczną budynku."),
    ("Co sprawdzić przed zakupem działki budowlanej?", "Rodzaj gruntu, dostęp do drogi publicznej i położenie przyłączy. Od tego zależą dodatkowe koszty budowy. Możemy to sprawdzić za Ciebie."),
    ("Ile kosztuje współpraca z biurem?", "Koszt zależy od rodzaju usługi i nieruchomości. Warunki przedstawimy w rozmowie telefonicznej lub na spotkaniu w biurze."),
]


def top():
    links = "".join(f'<a href="{h}">{t}</a>' for h, t in NAV)
    return (f'<header class="top"><div class="w"><a class="logo" href="/demo/helik.html" aria-label="Biuro Nieruchomości Helik, strona główna">'
            f'<b style="font-size:24px;color:#fff">Helik<span style="color:var(--gold-hi)">.</span></b></a>'
            f'<nav class="nav" aria-label="Menu">{links}</nav>'
            f'<a class="b b-gold" href="tel:{TEL}">{I["phone"]}Zadzwoń</a>'
            f'<button class="burger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="mnav" data-m=\'{I["menu"]}\' data-x=\'{I["x"]}\'>{I["menu"]}</button></div>'
            f'<nav class="mnav" id="mnav" aria-label="Menu na telefonie">{links}<a class="b b-gold" href="tel:{TEL}">{I["phone"]}Zadzwoń {TEL_H}</a></nav></header>')


def form(src, btn="Proszę o telefon"):
    return (f'<form class="f" action="/api/lead" method="post"><input type="hidden" name="slug" value="{SLUG}"><input type="hidden" name="back" value="/s/{SLUG}">'
            f'<input type="hidden" name="source" value="{src}"><input class="hp" tabindex="-1" autocomplete="off" name="website" aria-hidden="true">'
            f'<label class="fld"><span>W czym pomóc?</span><select name="message"><option>Chcę sprzedać nieruchomość</option><option>Chcę kupić dom lub mieszkanie</option>'
            f'<option>Skup za gotówkę</option><option>Spadek, stan prawny</option><option>Wycena</option><option>Wynajem</option></select></label>'
            f'<div class="row2"><label class="fld"><span>Imię</span><input name="name" autocomplete="name" maxlength="120" placeholder="Anna"></label>'
            f'<label class="fld"><span>Telefon</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="40" placeholder="600 100 200"></label></div>'
            f'<button class="b b-gold" type="submit">{btn} {I["arrow"]}</button></form>'
            f'<p class="rodo">Wysyłając formularz, zgadzasz się na kontakt w sprawie zapytania. Administratorem danych jest Biuro Obrotu Nieruchomościami Helik, '
            f'szczegóły w <a href="/s/{SLUG}/polityka-prywatnosci">polityce prywatności</a>.</p>')


def foot():
    return (f'<footer class="foot"><div class="w"><div><b>Helik<span style="color:var(--gold-hi)">.</span></b><p>Biuro Obrotu Nieruchomościami w Gnieźnie. '
            f'Sprzedaż, kupno, wynajem, wycena i skup nieruchomości za gotówkę.</p></div>'
            f'<div><h4>Strona</h4><ul>{"".join(f"<li><a href=\"{h}\">{t}</a></li>" for h, t in NAV)}</ul></div>'
            f'<div><h4>Kontakt</h4><ul><li><a href="tel:{TEL}">+48 {TEL_H}</a></li><li><a href="tel:{TEL2}">{TEL2_H}</a></li><li>{ADR}</li>'
            f'<li><a href="/s/{SLUG}/polityka-prywatnosci">Polityka prywatności</a></li></ul></div>'
            f'<p class="legal">Biuro Obrotu Nieruchomościami Helik, Gniezno. Licencja pośrednika nr 5540, licencja zarządcy nr 16666.</p></div></footer>')


def strona(path, title, desc, body):
    s = head(title, desc, path) + top() + f'<main id="top">{body}</main>' + foot() + JS + "\n</body></html>\n"
    (DEMO / path).write_text(s)
    return s


body = (
    f'<section class="hx"><div class="w"><div class="hx-t">'
    f'<h1>Nieruchomości w Gnieźnie, <span class="hl">bez ryzyka</span></h1>'
    f'<p>Sprzedaż, kupno i wynajem z licencjonowanym pośrednikiem. Sprawdzamy dokumenty i grunt, a domy do remontu kupujemy za gotówkę.</p>'
    f'<div class="hero-cta"><a class="b b-gold" href="#kontakt">Zostaw numer {I["arrow"]}</a><a class="b b-ghost" href="tel:{TEL}">{I["phone"]}{TEL_H}</a></div></div>'
    f'<figure><img src="{Z}6652dad8865962863c74.webp" alt="Jasny salon z widokiem na katedrę w Gnieźnie" width="1200" height="800" fetchpriority="high"><span class="pog">Zdjęcie poglądowe</span></figure></div></section>'
    f'<section class="stats" aria-label="Biuro w liczbach"><ul class="w">'
    f'<li><b>12 lat</b><small>na rynku nieruchomości</small></li>'
    f'<li><b>Licencja <span>5540</span></b><small>pośrednika w obrocie nieruchomościami</small></li>'
    f'<li><b>Certyfikat <span>127</span></b><small>doradztwa PTEiDRN, członek od 2009 roku</small></li></ul></section>'
    f'<section class="sec" id="uslugi"><div class="w"><div class="head rv"><h2>Cała obsługa nieruchomości w jednym biurze</h2>'
    f'<p>Od doradztwa i dokumentów po sprzedaż, wynajem i skup.</p></div><div class="grid3">'
    + "".join(f'<article class="card rv"><span class="ic">{ic}</span><h3>{t}</h3><p>{d}</p></article>' for t, d, ic in USL)
    + '</div></div></section>'
    f'<section class="sec" id="skup" style="padding-top:0"><div class="w"><div class="skup rv"><div><h2>Skup nieruchomości za gotówkę</h2>'
    f'<p>Kupujemy mieszkania i domy do kapitalnego remontu, budynki do wyburzenia, grunty rolne oraz lokale i obiekty komercyjne.</p></div>'
    f'<a class="b" href="#kontakt">Zapytaj o skup {I["arrow"]}</a></div></div></section>'
    f'<section class="sec dark" id="wspolpraca"><div class="w"><div class="head rv"><h2>Jak wygląda współpraca z nami</h2>'
    f'<p>Cztery kroki, a przy każdym wiesz, co dzieje się dalej.</p></div><div class="steps">'
    + "".join(f'<div class="step rv"><h3>{t}</h3><p>{d}</p></div>' for t, d in KROKI)
    + f'</div><div style="margin-top:56px" class="rv"><a class="b b-gold" href="#kontakt">Umów spotkanie {I["arrow"]}</a></div></div></section>'
    f'<section class="sec" id="o-biurze"><div class="w about"><figure class="rv"><img src="{Z}90a3918baca2c0117cd1.webp" alt="Przekazanie kluczy przed domem" loading="lazy" width="900" height="1125">'
    f'<figcaption>Zdjęcie poglądowe</figcaption></figure><div class="about-t rv"><h2>Biuro prowadzi Michał Helik</h2>'
    f'<p>Od 12 lat zapewniamy pełną obsługę przy sprzedaży, kupnie i wynajmie nieruchomości w Gnieźnie. Łączymy wiedzę z praktyką.</p>'
    f'<p>Michał Helik ma licencję pośrednika nr 5540 i licencję zarządcy nieruchomości nr 16666, uzyskane w drodze egzaminu. Od 2009 roku należy do Powszechnego Towarzystwa Ekspertów i Doradców Rynku Nieruchomości.</p>'
    f'<div class="ppl"><div class="pp"><b>Licencja pośrednika</b><span>nr 5540</span></div><div class="pp"><b>Licencja zarządcy</b><span>nr 16666</span></div></div></div></div></section>'
    f'<section class="sec" style="padding-top:0"><div class="w faq"><div class="head rv"><h2>Odpowiedzi na częste pytania</h2>'
    f'<p>Masz inne pytanie? Zadzwoń albo wpadnij do biura.</p></div><div class="rv">'
    + "".join(f'<details{" open" if i == 0 else ""}><summary>{esc(q)}<i aria-hidden="true">+</i></summary><p>{esc(a)}</p></details>' for i, (q, a) in enumerate(FAQ))
    + '</div></div></section>'
    f'<section class="sec" id="kontakt" style="background:var(--paper);border-top:1px solid var(--line)"><div class="w contact"><div class="contact-t rv">'
    f'<h2>Zapraszamy do biura w Gnieźnie</h2><a class="bigtel" href="tel:{TEL}">{TEL_H}</a>'
    f'<ul class="cl"><li>{I["phone"]}Biuro: <a href="tel:{TEL2}">{TEL2_H}</a></li><li>{I["pin"]}{ADR}</li></ul></div>'
    f'<div class="fcard rv"><h3>Zostaw numer, oddzwonimy</h3><p>Wysłuchamy i podpowiemy, jak najlepiej sprzedać, kupić lub wynająć.</p>{form("demo-helik-kontakt")}</div></div></section>'
)
s = strona("helik.html", "Biuro nieruchomości Gniezno - sprzedaż, kupno, skup za gotówkę | Helik",
           "Biuro Obrotu Nieruchomościami Helik w Gnieźnie. Licencjonowany pośrednik, 12 lat na rynku. Sprzedaż, wynajem, wycena i skup nieruchomości za gotówkę.", body)
zew = re.findall(r'<a [^>]*href="(https?://[^"]+)"', s)
assert not zew, f"linki zewnętrzne: {zew[:5]}"
assert "—" not in s and "–" not in s, "długi myślnik"
print(OUT, len(s))

import runpy as _r; _r.run_path(str(ROOT.parent / "demo-wspolne/lcp.py"))
import runpy as _r; _r.run_path(str(ROOT.parent / "demo-wspolne/zamow.py"))

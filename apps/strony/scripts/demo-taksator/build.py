#!/usr/bin/env python3
"""Demo TAKSATOR Tarnobrzeg, wersja 2 (9.12.2026).

Witek o wersji Hallmark: "tragedia". Wzór stylu od Witka: witekwtajlandii.pl i aistats.pl (screeny 9.12):
nowocześnie, czysto, minimalistycznie. Szczegóły: cienkie jasne linie (1px), duże zaokrąglone karty z miękkim cieniem,
karta unosi się po najechaniu, ciasna gruba czcionka (Inter Tight 800), przyciski-pigułki z cieniem, szare kafelki ikon,
duże ciężkie liczby. "Kolory różne": kolory z marki firmy, tu czerwień z logo TAKSATOR (przyciski, akcenty) + czerń i biel.

Źródła treści: agencja-taksator.pl (oferty, realizacje, kontakt) i analiza flyilo. Zdjęcia ofert: kopie na naszym serwerze.
Wynik: public/demo/taksator.html + public/demo/taksator/oferta-<id>.html
"""
import hashlib, html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent
APP = ROOT.parents[1]
DEMO = APP / "public/demo"
SUB = DEMO / "taksator"
SUB.mkdir(parents=True, exist_ok=True)
SLUG = "agencja-obrotu-nieruchomosciami-i-wyceny"
TEL, TEL_H = "+48502688927", "502 688 927"
TEL2, TEL2_H = "+48509674558", "509 674 558"
STAC, STAC_H = "+48158226311", "15 822 63 11"
MAIL = "taksator@interia.eu"
OF = json.loads((ROOT / "oferty.json").read_text(encoding="utf-8"))
KOP = json.loads((ROOT / "zdjecia.json").read_text(encoding="utf-8"))


def esc(s):
    return html.escape(str(s), quote=True)


def foto(url):
    if url in KOP:
        return KOP[url]
    return f"/api/zdjecia/{SLUG}/{hashlib.sha1(url.encode()).hexdigest()[:20]}.jpg"


for o in OF:
    o["zdjecia"] = [foto(u) for u in o["zdjecia_src"]]

HERO = foto(OF[0]["zdjecia_src"][1])  # dom w Woli Baranowskiej, ładne niebo


def svg(d, w=1.8):
    return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>'


I = {
    "arrow": svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 2),
    "phone": svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
    "pin": svg('<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'),
    "check": svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 2.2),
    "menu": svg('<path d="M4 7h16M4 12h16M4 17h16"/>', 2),
    "x": svg('<path d="M6 6l12 12M18 6 6 18"/>', 2),
    "plus": svg('<path d="M12 5v14M5 12h14"/>', 2),
    "home": svg('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
    "key": svg('<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>'),
    "build": svg('<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M10 21v-4h4v4"/>'),
    "doc": svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'),
    "gear": svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>'),
    "bank": svg('<path d="M3 10h18L12 4z"/><path d="M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>'),
    "shield": svg('<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>'),
}

LAT = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
LATX = "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
FONTS = "".join(
    f'@font-face{{font-family:"{fam}";src:url(/demo/fonts/{plik}-latin{ext}-wght-normal.woff2) format("woff2");font-weight:100 900;font-display:swap;unicode-range:{ur}}}'
    for fam, plik in (("ITx", "inter-tight"), ("INx", "inter")) for ext, ur in (("-ext", LATX), ("", LAT)))

CSS = FONTS + """
:root{
  --bg:#fff;--soft:#f6f6f8;--ink:#0b0b0f;--ink-2:#4b4d57;--ink-3:#71737d;--line:#e7e7ec;--line-2:#d6d7de;
  --br:#d0121b;--br-dk:#ab0e16;--br-soft:#fdeced;
  --f-d:"ITx","Inter Tight",system-ui,sans-serif;--f-b:"INx","Inter",system-ui,sans-serif;
  --r-s:14px;--r-m:22px;--r-l:30px;
  --sh-1:0 1px 2px rgb(16 16 28/.04),0 10px 30px -18px rgb(16 16 28/.16);
  --sh-2:0 2px 6px rgb(16 16 28/.05),0 30px 60px -28px rgb(16 16 28/.28);
  --sh-br:0 1px 0 rgb(255 255 255/.18) inset,0 8px 20px -8px rgb(208 18 27/.55);
  --w:1200px;--pad:clamp(18px,4vw,40px);--sec:clamp(72px,9vw,120px);
}
*,*::before,*::after{box-sizing:border-box}
html,body{overflow-x:clip}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:400 17px/1.6 var(--f-b);-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%;height:auto}
a{color:inherit}
h1,h2,h3{font-family:var(--f-d);font-weight:800;letter-spacing:-.045em;line-height:1;margin:0;text-wrap:balance}
h1{font-size:clamp(42px,5.3vw,72px)}
h2{font-size:clamp(34px,4.6vw,58px)}
h3{font-size:21px;letter-spacing:-.025em;line-height:1.2;font-weight:700}
p{margin:0}
.hl{color:var(--br)}
.w{max-width:var(--w);margin:0 auto;padding:0 var(--pad)}
.sec{padding:var(--sec) 0}
.soft{background:var(--soft);border-block:1px solid var(--line)}
.head{display:grid;gap:16px;margin-bottom:clamp(36px,5vw,56px);max-width:740px}
.head p{color:var(--ink-3);font-size:clamp(17px,1.5vw,19px)}
.head.c{margin-inline:auto;text-align:center;justify-items:center}
:focus-visible{outline:3px solid var(--ink);outline-offset:3px;border-radius:8px}
.skip{position:absolute;left:-9999px}.skip:focus{left:12px;top:12px;z-index:200;background:#fff;padding:10px 14px}

/* przyciski: główny czerwony z logo, drugi biały z cienką linią */
.b{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:0 24px;border-radius:999px;border:0;
  font:600 16px/1 var(--f-b);text-decoration:none;cursor:pointer;white-space:nowrap;
  transition:transform .2s ease,box-shadow .2s ease,background-color .2s ease}
.b svg{width:18px;height:18px;flex:none;transition:transform .2s ease}
.b-k{background:var(--br);color:#fff;box-shadow:var(--sh-br)}
.b-k:hover{background:var(--br-dk);transform:translateY(-2px);box-shadow:0 1px 0 rgb(255 255 255/.18) inset,0 14px 28px -10px rgb(208 18 27/.6)}
.b-k:hover svg{transform:translateX(3px)}
.b-o{background:#fff;color:var(--ink);box-shadow:inset 0 0 0 1px var(--line-2),var(--sh-1)}
.b-o:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 1px var(--ink),var(--sh-2)}
.b:active{transform:translateY(0) scale(.98)}

/* nagłówek: biały jak tło logo, rozmycie, cienka linia */
.top{position:sticky;top:0;z-index:60;background:rgb(255 255 255/.86);-webkit-backdrop-filter:saturate(1.6) blur(14px);backdrop-filter:saturate(1.6) blur(14px);border-bottom:1px solid var(--line)}
.top .w{display:flex;align-items:center;gap:24px;min-height:74px}
.logo{display:flex;align-items:center;gap:12px;text-decoration:none;flex:none}
.logo img{height:40px;width:auto}
.lgi{object-fit:cover;aspect-ratio:2.5/1;object-position:50% 0;mix-blend-mode:multiply}
.logo-n{font:800 22px/1 var(--f-d);letter-spacing:-.03em}
.nav{display:flex;gap:2px;margin-left:auto}
.nav a{padding:10px 14px;border-radius:999px;text-decoration:none;font-weight:500;font-size:15.5px;color:var(--ink-2);transition:background-color .2s,color .2s}
.nav a:hover{background:var(--soft);color:var(--ink)}
.top .b{min-height:46px;padding:0 20px;font-size:15px}
.burger{display:none;margin-left:auto;width:50px;height:50px;border-radius:16px;border:1px solid var(--line-2);background:#fff;color:var(--ink);cursor:pointer;align-items:center;justify-content:center;box-shadow:var(--sh-1)}
.burger svg{width:22px;height:22px}
.drawer{display:none}
@media (max-width:920px){
  .nav,.top .b-k{display:none}
  .burger{display:inline-flex}
  .top .w{min-height:68px}
  .logo img{height:36px}
  .drawer{position:fixed;inset:0;z-index:80;background:#fff;padding:16px var(--pad) 28px;flex-direction:column;gap:6px}
  .drawer.on{display:flex}
  .drawer .dt{display:flex;align-items:center;justify-content:space-between;min-height:52px;margin-bottom:12px}
  .drawer .x{display:inline-flex;margin:0}
  .drawer nav{display:grid}
  .drawer nav a{padding:18px 4px;border-bottom:1px solid var(--line);text-decoration:none;font:700 24px/1.1 var(--f-d);letter-spacing:-.03em}
  .drawer .b{margin-top:auto}
}

/* hero */
.hero{padding:clamp(40px,6vw,88px) 0 clamp(56px,7vw,96px);background:radial-gradient(1100px 520px at 88% -12%,var(--br-soft),transparent 70%)}
.hero .w{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:clamp(32px,5vw,72px);align-items:center}
.hero-t{display:grid;gap:26px;align-content:center}
.pill{justify-self:start;display:inline-flex;align-items:center;gap:10px;padding:7px 14px 7px 8px;border-radius:999px;background:#fff;border:1px solid var(--line);box-shadow:var(--sh-1);font-size:14.5px;font-weight:500;color:var(--ink-2)}
.pill i{width:24px;height:24px;border-radius:50%;background:var(--br-soft);display:inline-flex;align-items:center;justify-content:center}
.pill i::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--br)}
.hero-t>p{font-size:clamp(18px,1.6vw,20px);color:var(--ink-3);max-width:540px}
.cta{display:flex;flex-wrap:wrap;gap:12px}
.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--line);margin-top:10px}
.stats div{padding:22px 18px 0 0;display:grid;gap:4px;align-content:start}
.stats div+div{border-left:1px solid var(--line);padding-left:22px}
.stats b{font:800 clamp(32px,3.6vw,46px)/1 var(--f-d);letter-spacing:-.05em}
.stats span{color:var(--ink-3);font-size:15px;line-height:1.35}

/* karta podglądu oferty w nagłówku */
.peek{position:relative;background:#fff;border:1px solid var(--line);border-radius:var(--r-l);padding:12px;box-shadow:var(--sh-2);text-decoration:none;display:block;transition:transform .35s cubic-bezier(.2,.7,.2,1),box-shadow .35s ease}
.peek:hover{transform:translateY(-6px);box-shadow:0 2px 6px rgb(16 16 28/.05),0 44px 80px -32px rgb(16 16 28/.36)}
.peek .ph{border-radius:20px;aspect-ratio:4/3.3}
.peek:hover .ph img{transform:scale(1.04)}
.peek .pb{padding:18px 10px 8px;display:grid;gap:10px}
.peek .row{display:flex;justify-content:space-between;align-items:end;gap:12px}
.peek .pr{font:800 28px/1 var(--f-d);letter-spacing:-.04em}
.float{position:absolute;left:-26px;bottom:118px;z-index:2;display:flex;align-items:center;gap:12px;background:#fff;border:1px solid var(--line);border-radius:18px;padding:12px 16px 12px 12px;box-shadow:var(--sh-2);font-size:14.5px;line-height:1.3}
.float i{width:40px;height:40px;border-radius:12px;background:var(--br-soft);display:inline-flex;align-items:center;justify-content:center;flex:none}
.float i svg{width:20px;height:20px;color:var(--br)}
.float b{display:block;font-weight:700}
.float span{color:var(--ink-3)}
@media (max-width:920px){
  .hero{padding-top:28px}
  .hero .w{grid-template-columns:minmax(0,1fr);gap:28px}
  .float{left:auto;right:12px;bottom:auto;top:-18px}
  .stats div{padding-right:10px}.stats div+div{padding-left:14px}
}
@media (max-width:520px){.cta .b{flex:1 1 100%}.stats span{font-size:13.5px}}

/* zdjęcie */
.ph{position:relative;overflow:hidden;background:var(--soft)}
.ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .7s cubic-bezier(.2,.7,.2,1)}
.ph.lg img{object-fit:contain;padding:16%;background:#fff}
.tag{position:absolute;left:12px;top:12px;z-index:1;padding:7px 12px;border-radius:999px;background:rgb(255 255 255/.92);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font-size:13px;font-weight:600;box-shadow:0 4px 14px -6px rgb(0 0 0/.3)}
.go{width:46px;height:46px;border-radius:50%;background:var(--br);color:#fff;display:inline-flex;align-items:center;justify-content:center;box-shadow:var(--sh-br);flex:none;transition:transform .25s ease,background-color .25s}
.go svg{width:18px;height:18px}
.peek:hover .go,.oc:hover .go{transform:rotate(-45deg);background:var(--br-dk)}

/* usługi: karty z szarym kafelkiem ikony */
.g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.card{background:#fff;border:1px solid var(--line);border-radius:var(--r-m);padding:28px;display:grid;gap:12px;align-content:start;box-shadow:var(--sh-1);
  transition:transform .3s cubic-bezier(.2,.7,.2,1),box-shadow .3s ease,border-color .3s ease}
.card:hover{transform:translateY(-4px);box-shadow:var(--sh-2);border-color:var(--line-2)}
.card p{color:var(--ink-3);font-size:16px}
.ic{width:56px;height:56px;border-radius:16px;background:var(--soft);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;margin-bottom:8px;transition:background-color .3s,color .3s,border-color .3s}
.ic svg{width:26px;height:26px}
.card:hover .ic{background:var(--br);color:#fff;border-color:var(--br)}
@media (max-width:980px){.g3{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:620px){.g3{grid-template-columns:minmax(0,1fr);gap:12px}.card{grid-template-columns:52px minmax(0,1fr);column-gap:16px;row-gap:4px;padding:20px}.card .ic{grid-row:span 2;width:52px;height:52px;margin:0}.card p{font-size:15.5px}}

/* oferty */
.oh{display:flex;justify-content:space-between;align-items:end;gap:24px;margin-bottom:clamp(32px,4vw,48px)}
.oh .head{margin:0}
.ofs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.oc.lead{grid-column:span 2;flex-direction:row}
.oc.lead>div:first-child{flex:1.15}.oc.lead .ph{aspect-ratio:auto;height:100%;min-height:340px}
.oc.lead .ob{flex:1;padding:26px}.oc.lead h3{font-size:clamp(22px,1.9vw,26px);letter-spacing:-.04em;font-weight:800}.oc.lead .pr{font-size:30px}
.oc{display:flex;flex-direction:column;background:#fff;border:1px solid var(--line);border-radius:var(--r-m);overflow:hidden;box-shadow:var(--sh-1);text-decoration:none;
  transition:transform .3s cubic-bezier(.2,.7,.2,1),box-shadow .3s ease,border-color .3s ease}
.oc:hover{transform:translateY(-6px);box-shadow:var(--sh-2);border-color:var(--line-2)}
.oc:hover .ph img{transform:scale(1.05)}
.oc .ph{aspect-ratio:4/3}
.oc .ob{padding:20px 22px 22px;display:flex;flex-direction:column;gap:14px;flex:1}
.oc h3{font-size:18.5px}
.oc .pl{color:var(--ink-3);font-size:15px;margin-top:-6px;display:flex;gap:6px;align-items:center}
.oc .pl svg{width:16px;height:16px;flex:none}
.spec{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;border-top:1px solid var(--line);padding-top:14px}
.spec div{display:grid;gap:2px}
.spec small{font-size:12.5px;color:var(--ink-3);font-weight:500}
.spec b{font-weight:600;font-size:15.5px}
.oc .of{margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:10px;padding-top:4px}
.oc .pr{font:800 24px/1 var(--f-d);letter-spacing:-.04em}
.oc .pr small{display:block;font:500 12.5px/1.4 var(--f-b);letter-spacing:0;color:var(--ink-3);margin-top:4px}
@media (max-width:1080px){.ofs{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:700px){.oc.lead{flex-direction:column}.oc.lead .ph{aspect-ratio:4/3;min-height:0}}
@media (max-width:620px){.ofs{grid-template-columns:minmax(0,1fr);gap:14px}.oc.lead{grid-column:auto}.oh{display:grid}.oh .b{justify-self:start}}

/* wycena: segmenty + duża karta */
.seg{display:inline-flex;flex-wrap:wrap;gap:4px;padding:5px;background:#fff;border:1px solid var(--line);border-radius:999px;box-shadow:var(--sh-1);margin-bottom:28px}
.seg button{min-height:42px;padding:0 18px;border-radius:999px;border:0;background:transparent;font:600 15px var(--f-b);color:var(--ink-2);cursor:pointer;transition:background-color .2s,color .2s,box-shadow .2s}
.seg button:hover{color:var(--ink);background:var(--soft)}
.seg button[aria-pressed=true]{background:var(--ink);color:#fff;box-shadow:0 6px 16px -8px rgb(0 0 0/.5)}
.wyc{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);gap:16px}
.big{position:relative;background:#fff;border:2px solid var(--br);border-radius:var(--r-l);padding:clamp(28px,4vw,44px);box-shadow:var(--sh-2);display:grid;gap:18px;align-content:start}
.big .lab{position:absolute;top:-15px;left:28px;background:var(--br);color:#fff;border-radius:999px;padding:6px 14px;font-size:14px;font-weight:600}
.big h3{font-size:clamp(30px,3.4vw,42px);letter-spacing:-.045em;font-weight:800}
.big p{color:var(--ink-2);font-size:18px}
.big .b{justify-self:start}
.ul{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.ul li{display:flex;gap:12px;align-items:flex-start;font-size:16.5px}
.ul svg{width:20px;height:20px;flex:none;margin-top:3px;color:var(--br)}
.side{background:#fff;border:1px solid var(--line);border-radius:var(--r-l);padding:clamp(24px,3vw,36px);box-shadow:var(--sh-1);display:grid;gap:16px;align-content:start}
.side h3{font-size:24px}
.side .ul svg{color:var(--ink)}
@media (max-width:900px){.wyc{grid-template-columns:minmax(0,1fr);gap:28px}.seg{display:flex;border-radius:22px}.seg button{flex:1 1 auto}}

/* klienci: rzędy z cienką linią */
.kl{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);gap:clamp(32px,5vw,72px);align-items:start}
.kl .head{margin:0;position:sticky;top:110px}
.rows{list-style:none;margin:0;padding:0;background:#fff;border:1px solid var(--line);border-radius:var(--r-m);box-shadow:var(--sh-1);overflow:hidden}
.rows li{display:flex;align-items:center;gap:16px;padding:18px 22px;font-weight:600;font-size:17px;transition:background-color .2s}
.rows li+li{border-top:1px solid var(--line)}
.rows li:hover{background:var(--soft)}
.rows li i{width:36px;height:36px;border-radius:11px;background:var(--soft);border:1px solid var(--line);display:inline-flex;align-items:center;justify-content:center;flex:none}
.rows li i svg{width:18px;height:18px}
.rows li span{margin-left:auto;font-weight:500;font-size:14px;color:var(--ink-3);text-align:right}
@media (max-width:900px){.kl{grid-template-columns:minmax(0,1fr)}.kl .head{position:static}}
@media (max-width:520px){.rows li{font-size:15.5px;padding:15px 16px;gap:12px}}

/* faq */
.faq{display:grid;gap:12px;max-width:860px;margin:0 auto}
.faq details{background:#fff;border:1px solid var(--line);border-radius:var(--r-m);box-shadow:var(--sh-1);transition:box-shadow .3s,border-color .3s}
.faq details:hover{border-color:var(--line-2)}
.faq details[open]{box-shadow:var(--sh-2)}
.faq summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;gap:20px;align-items:center;padding:22px 24px;font:700 18px/1.35 var(--f-d);letter-spacing:-.02em}
.faq summary::-webkit-details-marker{display:none}
.faq summary i{flex:none;width:36px;height:36px;border-radius:50%;background:var(--soft);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;transition:transform .3s ease,background-color .3s,color .3s}
.faq summary i svg{width:16px;height:16px}
.faq details[open] summary i{transform:rotate(45deg);background:var(--br);color:#fff;border-color:var(--br)}
.faq details p{padding:0 24px 22px;color:var(--ink-2)}

/* kontakt */
.kt{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:start}
.kt-l{display:grid;gap:16px}
.tel{background:var(--ink);color:#fff;border-radius:var(--r-l);padding:clamp(28px,4vw,40px);display:grid;gap:10px;text-decoration:none;box-shadow:var(--sh-2);transition:transform .3s cubic-bezier(.2,.7,.2,1)}
.tel:hover{transform:translateY(-4px)}
.tel span{color:#b9bac2;font-size:16px;display:flex;align-items:center;gap:10px}
.tel span::before{content:"";width:8px;height:8px;border-radius:50%;background:#3ccf6e;box-shadow:0 0 0 4px rgb(60 207 110/.2)}
.tel b{font:800 clamp(40px,6vw,64px)/1 var(--f-d);letter-spacing:-.05em;white-space:nowrap}
.of2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.of2 .card{gap:8px}
.of2 .card p{font-size:15.5px;line-height:1.55}
.of2 a{color:var(--ink);font-weight:600}
.fcard{background:#fff;border:1px solid var(--line);border-radius:var(--r-l);padding:clamp(24px,3vw,36px);box-shadow:var(--sh-2);display:grid;gap:16px}
.fcard h3{font-size:28px;letter-spacing:-.04em;font-weight:800}
.fcard>p{color:var(--ink-3);font-size:16px;margin-top:-6px}
.f{display:grid;gap:14px}
.fld{display:grid;gap:7px;font-weight:600;font-size:14px;color:var(--ink-2)}
.fld input,.fld select{width:100%;min-height:54px;padding:0 16px;border-radius:var(--r-s);border:1px solid var(--line-2);background:#fff;font:500 16px var(--f-b);color:var(--ink);
  box-shadow:0 1px 2px rgb(16 16 28/.05);transition:border-color .2s,box-shadow .2s;appearance:none;-webkit-appearance:none}
.fld select{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%230b0b0f' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 14px center;background-size:18px;padding-right:44px}
.fld input:hover,.fld select:hover{border-color:#b9bac4}
.fld input:focus,.fld select:focus{outline:none;border-color:var(--br);box-shadow:0 0 0 4px rgb(208 18 27/.12)}
.row2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.f .b{width:100%}
.hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.rodo{font-size:13px;color:var(--ink-3);line-height:1.5}
.rodo a{color:var(--ink-2)}
@media (max-width:900px){.kt{grid-template-columns:minmax(0,1fr)}}
@media (max-width:520px){.of2,.row2{grid-template-columns:minmax(0,1fr)}}

/* stopka */
.foot{border-top:1px solid var(--line);padding:64px 0 36px;background:#fff}
.foot .w{display:grid;grid-template-columns:minmax(0,1.4fr) repeat(2,minmax(0,1fr));gap:40px}
.foot img{height:38px;width:auto;margin-bottom:16px}
.foot p{color:var(--ink-3);font-size:15.5px}
.foot h4{margin:0 0 14px;font:700 15px/1.2 var(--f-b)}
.foot ul{list-style:none;margin:0;padding:0;display:grid;gap:10px;font-size:15.5px}
.foot a{color:var(--ink-2);text-decoration:none}
.foot a:hover{color:var(--ink);text-decoration:underline}
.foot .legal{grid-column:1/-1;border-top:1px solid var(--line);padding-top:22px;font-size:13.5px}
@media (max-width:760px){.foot .w{grid-template-columns:minmax(0,1fr)}}

/* podstrona oferty */
.crumbs{display:flex;gap:8px;flex-wrap:wrap;font-size:14.5px;color:var(--ink-3);margin:28px 0 22px}
.crumbs a{color:var(--ink-2);text-decoration:none}.crumbs a:hover{text-decoration:underline}
.oferta{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:clamp(24px,4vw,48px);align-items:start;padding-bottom:var(--sec)}
.gal{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.gal .ph{border-radius:16px;aspect-ratio:4/3;border:1px solid var(--line)}
.gal .ph:first-child{grid-column:1/-1;border-radius:var(--r-l);aspect-ratio:3/2;box-shadow:var(--sh-2)}
.gal .ph:hover img{transform:scale(1.04)}
.otx{display:grid;gap:16px;margin-top:32px}
.otx h1{font-size:clamp(34px,4.4vw,54px)}
.otx .pl{color:var(--ink-3);display:flex;gap:8px;align-items:center}
.otx .pl svg{width:18px;height:18px}
.otx p{color:var(--ink-2)}
.fx{position:sticky;top:96px;display:grid;gap:16px}
.fx .fcard{gap:14px}
.fx .pr{font:800 40px/1 var(--f-d);letter-spacing:-.05em}
.fx .pr small{display:block;font:500 14px/1.4 var(--f-b);letter-spacing:0;color:var(--ink-3);margin-top:6px}
.fx dl{margin:0;display:grid;grid-template-columns:auto minmax(0,1fr);border-top:1px solid var(--line)}
.fx dt,.fx dd{margin:0;padding:12px 0;border-bottom:1px solid var(--line);font-size:15.5px}
.fx dt{color:var(--ink-3);padding-right:16px}
.fx dd{font-weight:600;text-align:right}
.lic{font-size:13px;color:var(--ink-3)}
@media (max-width:900px){.oferta{grid-template-columns:minmax(0,1fr)}.fx{position:static}.gal{grid-template-columns:repeat(3,minmax(0,1fr))}}

/* wejście sekcji */
.rv{opacity:0;transform:translateY(14px);transition:opacity .7s ease,transform .7s cubic-bezier(.2,.7,.2,1)}
.rv.in{opacity:1;transform:none}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important}.rv{opacity:1;transform:none}}
"""

JS = """<script>
(function(){var m=document.getElementById('mnav'),o=document.querySelector('.top .burger');
function s(on){m.classList.toggle('on',on);o.setAttribute('aria-expanded',on);document.body.style.overflow=on?'hidden':''}
if(m&&o){o.addEventListener('click',function(){s(true)});m.querySelector('.x').addEventListener('click',function(){s(false)});
m.addEventListener('click',function(e){if(e.target.closest('nav a'))s(false)});document.addEventListener('keydown',function(e){if(e.key==='Escape')s(false)})}
document.querySelectorAll('img[data-fb]').forEach(function(i){function f(){var b=document.createElement('b');b.className='logo-n';b.textContent=i.dataset.fb;i.replaceWith(b)}if(i.complete&&!i.naturalWidth)f();else i.addEventListener('error',f)});
var c=document.querySelectorAll('.seg button'),h=document.getElementById('wy-h'),t=document.getElementById('wy-t'),l=document.getElementById('wy-l'),a=document.getElementById('wy-a'),f=document.getElementById('sprawa');
c.forEach(function(b){b.addEventListener('click',function(){c.forEach(function(x){x.setAttribute('aria-pressed',x===b)});h.textContent=b.dataset.h;t.textContent=b.dataset.t;
l.innerHTML=b.dataset.l.split('|').map(function(x){return '<li>'+l.dataset.ic+x+'</li>'}).join('');a.dataset.m='Wycena: '+b.textContent.toLowerCase()})});
if(a)a.addEventListener('click',function(){if(!f)return;var v=a.dataset.m||'Chcę zamówić wycenę',e=[].some.call(f.options,function(x){return x.text===v});if(!e){var op=document.createElement('option');op.text=v;f.add(op,0)}f.value=v});
var r=document.querySelectorAll('.rv');if(!('IntersectionObserver' in window)){r.forEach(function(e){e.classList.add('in')});return}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});r.forEach(function(e){io.observe(e)})})();
</script>"""

B = "/demo/taksator.html"
NAV = [(f"{B}#oferty", "Oferty"), (f"{B}#wycena", "Wycena"), (f"{B}#uslugi", "Usługi"), (f"{B}#pytania", "Pytania"), (f"{B}#kontakt", "Kontakt")]
# /api/logo nie ma logo TAKSATOR; ich logo (czerwony dach, białe tło) jest zdjęciem oferty 550
LOGO_SRC = next(o["zdjecia"][0] for o in OF if o.get("logo_zdjecie"))
LOGO = f'<img class="lgi" src="{LOGO_SRC}?w=480" alt="TAKSATOR" width="100" height="40" data-fb="TAKSATOR">'


def head(title, desc, path):
    return (f'<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            f'<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><meta name="theme-color" content="#ffffff">'
            f'<link rel="canonical" href="https://flyilo.com/demo/{path}">'
            f'<link rel="preload" href="/demo/fonts/inter-tight-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>'
            f'<style>{CSS}</style></head><body><a class="skip" href="#top">Przejdź do treści</a>')


def top():
    links = "".join(f'<a href="{h}">{t}</a>' for h, t in NAV)
    return (f'<header class="top"><div class="w"><a class="logo" href="{B}" aria-label="TAKSATOR, strona główna">{LOGO}</a>'
            f'<nav class="nav" aria-label="Menu">{links}</nav>'
            f'<a class="b b-k" href="tel:{TEL}">{I["phone"]}Zadzwoń</a>'
            f'<button class="burger" type="button" aria-label="Otwórz menu" aria-expanded="false" aria-controls="mnav">{I["menu"]}</button></div></header>'
            f'<div class="drawer" id="mnav" role="dialog" aria-label="Menu"><div class="dt"><span class="logo">{LOGO}</span>'
            f'<button class="burger x" type="button" aria-label="Zamknij menu">{I["x"]}</button></div>'
            f'<nav>{links}</nav><a class="b b-k" href="tel:{TEL}">{I["phone"]}Zadzwoń {TEL_H}</a></div>')


def form(src, msg=""):
    opts = ["Chcę zamówić wycenę", "Chcę sprzedać nieruchomość", "Pytam o ofertę", "Wynajem", "Wycena firmy lub maszyn"]
    lst = ([msg] if msg and msg not in opts else []) + opts
    o = "".join(f'<option{" selected" if x == msg else ""}>{esc(x)}</option>' for x in lst)
    return (f'<form class="f" action="/api/lead" method="post"><input type="hidden" name="slug" value="{SLUG}"><input type="hidden" name="back" value="/s/{SLUG}">'
            f'<input type="hidden" name="source" value="{esc(src)}"><input class="hp" tabindex="-1" autocomplete="off" name="website" aria-hidden="true">'
            f'<label class="fld"><span>W jakiej sprawie</span><select name="message" id="sprawa">{o}</select></label>'
            f'<div class="row2"><label class="fld"><span>Imię</span><input name="name" autocomplete="given-name" maxlength="120" placeholder="Anna"></label>'
            f'<label class="fld"><span>Telefon</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="40" placeholder="600 100 200"></label></div>'
            f'<button class="b b-k" type="submit">Proszę o telefon {I["arrow"]}</button></form>'
            f'<p class="rodo">Wysyłając formularz, zgadzasz się na kontakt w sprawie zapytania. Szczegóły w <a href="/s/{SLUG}/polityka-prywatnosci">polityce prywatności</a>.</p>')


def kontakt(src, msg=""):
    return (f'<section class="sec soft" id="kontakt"><div class="w"><div class="head rv"><h2>Zadzwoń albo wpadnij do biura</h2>'
            f'<p>Tarnobrzeg i Sandomierz. Zostaw numer, a oddzwonimy.</p></div><div class="kt">'
            f'<div class="kt-l rv"><a class="tel" href="tel:{TEL}"><span>Telefon do biura</span><b>{TEL_H}</b></a><div class="of2">'
            f'<div class="card"><span class="ic">{I["pin"]}</span><h3>Tarnobrzeg</h3><p>Al. Warszawska 77<br>39-400 Tarnobrzeg<br>tel. <a href="tel:{STAC}">{STAC_H}</a><br>pn-pt 8:00-16:00<br>sob. 8:00-12:00 po umówieniu</p></div>'
            f'<div class="card"><span class="ic">{I["pin"]}</span><h3>Sandomierz</h3><p>ul. Mickiewicza 17A, pok. 203<br>27-600 Sandomierz<br>tel. <a href="tel:{TEL2}">{TEL2_H}</a><br><a href="mailto:{MAIL}">{MAIL}</a></p></div>'
            f'</div></div><div class="fcard rv" id="formularz"><h3>Oddzwonimy</h3><p>Zostaw numer, a powiemy, jak możemy pomóc.</p>{form(src, msg)}</div></div></div></section>')


def foot():
    return (f'<footer class="foot"><div class="w"><div>{LOGO}<p>Agencja Obrotu Nieruchomościami i Wyceny TAKSATOR. Pośrednik i rzeczoznawca majątkowy w Tarnobrzegu i Sandomierzu od 1995 roku.</p></div>'
            f'<div><h4>Strona</h4><ul>{"".join(f"<li><a href=\"{h}\">{t}</a></li>" for h, t in NAV)}</ul></div>'
            f'<div><h4>Kontakt</h4><ul><li><a href="tel:{TEL}">{TEL_H}</a></li><li><a href="tel:{TEL2}">{TEL2_H}</a></li><li><a href="mailto:{MAIL}">{MAIL}</a></li>'
            f'<li><a href="/s/{SLUG}/polityka-prywatnosci">Polityka prywatności</a></li></ul></div>'
            f'<p class="legal">TAKSATOR, Al. Warszawska 77, 39-400 Tarnobrzeg. Licencja pośrednika nr 1054.</p></div></footer>')


def strona(path, title, desc, body):
    s = head(title, desc, path) + top() + f'<main id="top">{body}</main>' + foot() + JS + "\n</body></html>\n"
    (DEMO / path).write_text(s, encoding="utf-8")
    return s


def img(o, i=0, pri=False, w=800, h=600):
    lg = " lg" if o.get("logo_zdjecie") else ""
    return (f'<div class="ph{lg}"><img src="{o["zdjecia"][i]}" alt="{esc(o["title"])}, {esc(o["place"])}" width="{w}" height="{h}"'
            f'{" fetchpriority=\"high\"" if pri else " loading=\"lazy\""} decoding="async"></div>')


def specs(o):
    k = []
    if o.get("area"):
        k.append(("Powierzchnia", o["area"]))
    if o.get("plot"):
        k.append(("Działka", o["plot"]))
    if o.get("year") and len(k) < 2:
        k.append(("Rok budowy", o["year"]))
    return '<div class="spec">' + "".join(f'<div><small>{a}</small><b>{esc(b)}</b></div>' for a, b in k[:2]) + '</div>'


def karta(o, lead=False):
    return (f'<a class="oc rv{" lead" if lead else ""}" href="/demo/taksator/oferta-{o["id"]}.html"><div style="position:relative"><span class="tag">{esc(o["tag"])}</span>{img(o)}</div>'
            f'<div class="ob"><h3>{esc(o["title"])}</h3><p class="pl">{I["pin"]}{esc(o["place"])}</p>{specs(o)}'
            f'<div class="of"><p class="pr">{esc(o["price"])}<small>do negocjacji</small></p><span class="go">{I["arrow"]}</span></div></div></a>')


USL = [
    ("Sprzedaż", "Domy, działki, mieszkania, lokale, dworki i gospodarstwa. Pomagamy też znaleźć nieruchomość do kupienia.", I["home"]),
    ("Wynajem", "Nieruchomości mieszkalne i użytkowe w Tarnobrzegu i okolicy.", I["key"]),
    ("Nieruchomości komercyjne", "Biura, lokale handlowe, magazyny i grunty inwestycyjne.", I["build"]),
    ("Wycena nieruchomości", "Operaty szacunkowe gruntów, budynków i lokali, do każdego celu.", I["doc"]),
    ("Wycena firm i maszyn", "Spółki, aporty i udziały, maszyny, linie technologiczne, znaki i licencje.", I["gear"]),
    ("Kredyt", "Współpracujemy z bankami: nieruchomość, wycena i kredyt w jednym biurze.", I["bank"]),
]
CELE = [
    ("Kredyt", "Wycena do kredytu", "Operat szacunkowy dla banku. Nieruchomość, wycenę i kredyt załatwisz w jednym biurze.",
     ["Operat dla banku", "Pomoc w sprawie kredytu", "Jedno biuro zamiast trzech"]),
    ("Spadek", "Wycena do spadku", "Wartość domu, mieszkania, działki albo gospodarstwa do sprawy spadkowej.",
     ["Domy, mieszkania, działki", "Gospodarstwa rolne", "Operat do urzędu i sądu"]),
    ("Podział majątku", "Wycena do podziału majątku", "Wartość nieruchomości przy podziale majątku, policzona przez rzeczoznawcę.",
     ["Niezależny rzeczoznawca", "Dla obu stron", "Do ugody albo do sądu"]),
    ("Aport", "Wycena aportu", "Wyceniamy aporty, udziały i całe spółki, także maszyny i linie technologiczne.",
     ["Spółki i udziały", "Maszyny i urządzenia", "Znaki towarowe i licencje"]),
    ("Urząd i sąd", "Wycena dla urzędu i sądu", "Wykonujemy wyceny dla urzędów, syndyków i likwidatorów.",
     ["Urzędy", "Syndycy i likwidatorzy", "Sprawy sądowe"]),
]
KLIENCI = [("Huta Stalowa Wola", "huta"), ("Huta Częstochowa", "huta"), ("Huta Ostrowiec", "huta"), ("Chemar w Kielcach", "fabryka"),
           ("Organika-Sarzyna", "zakład chemiczny"), ("Fabryka Pomp Białogon", "fabryka"), ("Polmos Stalowa Wola", "zakład"), ("Federal-Mogul w Gorzycach", "fabryka")]
FAQ = [
    ("Ile kosztuje pośrednictwo w sprzedaży?", "Wynagrodzenie zależy od rodzaju nieruchomości i zakresu pracy. Konkretne warunki podamy w rozmowie."),
    ("Do czego potrzebna jest wycena nieruchomości?", "Operat szacunkowy przydaje się przy kredycie, sprawie spadkowej, podziale majątku, aporcie do spółki czy w sprawach urzędowych. Powiedz nam, w jakim celu go potrzebujesz."),
    ("Ile trwa przygotowanie wyceny?", "Czas zależy od rodzaju nieruchomości i dostępności dokumentów. Termin ustalimy w rozmowie."),
    ("Czy wyceniacie także firmy i maszyny?", "Tak. Wyceniamy spółki, udziały, aporty, maszyny, urządzenia, linie technologiczne oraz znaki i licencje."),
    ("Czy można przyjść w sobotę?", "Tak, po wcześniejszym umówieniu przyjmujemy w soboty od 8:00 do 12:00. W tygodniu biuro jest czynne od 8:00 do 16:00."),
]


def ofert(n):
    return "oferta" if n == 1 else ("oferty" if n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14) else "ofert")


o0, c0 = OF[0], CELE[0]
seg = "".join(f'<button type="button" aria-pressed="{"true" if i == 0 else "false"}" data-h="{esc(h)}" data-t="{esc(t)}" data-l="{esc("|".join(l))}">{esc(n)}</button>'
              for i, (n, h, t, l) in enumerate(CELE))
body = (
    f'<section class="hero"><div class="w"><div class="hero-t">'
    f'<span class="pill"><i></i>Tarnobrzeg i Sandomierz, od 1995 roku</span>'
    f'<h1>Wycena i sprzedaż <span class="hl">nieruchomości</span></h1>'
    f'<p>Pośrednik i rzeczoznawca majątkowy w jednym biurze. Sprzedamy Twoją nieruchomość albo przygotujemy operat do banku, spadku czy sądu.</p>'
    f'<div class="cta"><a class="b b-k" href="tel:{TEL}">{I["phone"]}Zadzwoń: {TEL_H}</a><a class="b b-o" href="#oferty">Zobacz oferty {I["arrow"]}</a></div>'
    f'<div class="stats"><div><b>1995</b><span>rok założenia</span></div><div><b>{len(OF)}</b><span>{ofert(len(OF))} na sprzedaż</span></div><div><b>2</b><span>biura: Tarnobrzeg i Sandomierz</span></div></div></div>'
    f'<div style="position:relative"><a class="peek" href="/demo/taksator/oferta-{o0["id"]}.html">'
    f'<div class="ph"><span class="tag">Najnowsza oferta</span><img src="{HERO}" alt="{esc(o0["title"])}" width="900" height="740" fetchpriority="high" decoding="async"></div>'
    f'<div class="pb"><h3>{esc(o0["title"])}</h3><div class="row"><div><p class="pr">{esc(o0["price"])}</p>'
    f'<p style="color:var(--ink-3);font-size:15px;margin-top:6px">{esc(o0["area"])}, działka {esc(o0["plot"])}</p></div><span class="go">{I["arrow"]}</span></div></div></a>'
    f'<div class="float"><i>{I["shield"]}</i><div><b>Licencja nr 1054</b><span>pośrednik w obrocie</span></div></div></div></div></section>'
    # oferty
    f'<section class="sec soft" id="oferty"><div class="w"><div class="oh"><div class="head rv"><h2>Oferty na sprzedaż</h2>'
    f'<p>Domy, działki i budynki z Tarnobrzega i okolic. Każda cena do negocjacji.</p></div>'
    f'<a class="b b-o rv" href="tel:{TEL}">{I["phone"]}Zapytaj o ofertę</a></div>'
    f'<div class="ofs">{"".join(karta(o, i == 0) for i, o in enumerate(OF))}</div></div></section>'
    # wycena
    f'<section class="sec" id="wycena"><div class="w"><div class="head rv"><h2>Po co Ci wycena?</h2>'
    f'<p>Wybierz cel, a powiemy, czego potrzebujesz. Operaty przygotowuje rzeczoznawca majątkowy.</p></div>'
    f'<div class="seg rv" role="group" aria-label="Cel wyceny">{seg}</div>'
    f'<div class="wyc rv"><div class="big"><span class="lab">Rzeczoznawca majątkowy</span><h3 id="wy-h" aria-live="polite">{esc(c0[1])}</h3><p id="wy-t">{esc(c0[2])}</p>'
    f'<ul class="ul" id="wy-l" data-ic="{esc(I["check"])}">{"".join(f"<li>{I["check"]}{esc(x)}</li>" for x in c0[3])}</ul>'
    f'<a class="b b-k" id="wy-a" href="#formularz" data-m="Wycena: {esc(c0[0].lower())}">Zamów wycenę {I["arrow"]}</a></div>'
    f'<div class="side"><span class="ic">{I["doc"]}</span><h3>Co wyceniamy</h3><ul class="ul">'
    + "".join(f"<li>{I['check']}{x}</li>" for x in ["Grunty budowlane, rolne i leśne", "Domy, budynki i lokale", "Hotele, ośrodki i stacje paliw", "Spółki, udziały i aporty", "Maszyny i linie technologiczne", "Inwentaryzacje budowlane"])
    + '</ul></div></div></div></section>'
    # usługi
    f'<section class="sec soft" id="uslugi"><div class="w"><div class="head rv"><h2>Pośrednictwo i rzeczoznawstwo</h2>'
    f'<p>Dwa zawody w jednym biurze, z pełną obsługą transakcji.</p></div><div class="g3">'
    + "".join(f'<article class="card rv"><span class="ic">{ic}</span><h3>{t}</h3><p>{d}</p></article>' for t, d, ic in USL)
    + '</div></div></section>'
    # klienci
    f'<section class="sec"><div class="w kl"><div class="head rv"><h2>Wyceniamy majątek hut i fabryk</h2>'
    f'<p>Wyceny zlecają nam urzędy, syndycy, likwidatorzy, firmy i osoby prywatne. Także hotele, ośrodki wypoczynkowe i stacje benzynowe.</p></div>'
    f'<ul class="rows rv">' + "".join(f'<li><i>{I["build"]}</i>{esc(n)}<span>{esc(r)}</span></li>' for n, r in KLIENCI) + '</ul></div></section>'
    # faq
    f'<section class="sec soft" id="pytania"><div class="w"><div class="head c rv"><h2>Częste pytania</h2><p>Nie ma tu Twojego pytania? Zadzwoń, odpowiemy od razu.</p></div><div class="faq rv">'
    + "".join(f'<details{" open" if i == 0 else ""}><summary>{esc(q)}<i aria-hidden="true">{I["plus"]}</i></summary><p>{esc(a)}</p></details>' for i, (q, a) in enumerate(FAQ))
    + '</div></div></section>'
).replace('class="sec soft" id="pytania"', 'class="sec" id="pytania"')
s = strona("taksator.html", "TAKSATOR Tarnobrzeg - wycena i sprzedaż nieruchomości od 1995 roku",
           f"Agencja nieruchomości i wyceny TAKSATOR w Tarnobrzegu i Sandomierzu. Pośrednictwo, operaty szacunkowe, wyceny firm i maszyn. Zadzwoń: {TEL_H}.",
           body + kontakt("demo-taksator"))

for o in OF:
    gal = '<div class="gal">' + "".join(img(o, i, pri=(i == 0), w=1200, h=800) for i in range(len(o["zdjecia"][:9]))) + '</div>'
    dl = [("Rodzaj", o["tag"]), ("Miejsce", o["place"])]
    for k, n in (("area", "Powierzchnia"), ("plot", "Działka"), ("year", "Rok budowy")):
        if o.get(k):
            dl.append((n, o[k]))
    dl.append(("Dodano", o["added"]))
    pod = (
        f'<div class="w"><nav class="crumbs" aria-label="Ścieżka"><a href="{B}">Strona główna</a><span>/</span><a href="{B}#oferty">Oferty</a><span>/</span><span>{esc(o["title"])}</span></nav>'
        f'<div class="oferta"><div>{gal}<div class="otx"><h1>{esc(o["title"])}</h1><p class="pl">{I["pin"]}{esc(o["place"])}</p>'
        + "".join(f'<p>{esc(p)}</p>' for p in o["desc"])
        + f'<p class="lic">Ogłoszenie nie jest ofertą handlową w rozumieniu Kodeksu cywilnego. Licencja pośrednika nr 1054.</p></div></div>'
        f'<aside class="fx"><div class="fcard"><p class="pr">{esc(o["price"])}<small>cena do negocjacji</small></p>'
        f'<dl>{"".join(f"<dt>{esc(a)}</dt><dd>{esc(b)}</dd>" for a, b in dl)}</dl>'
        f'<a class="b b-k" href="tel:{TEL}">{I["phone"]}Zadzwoń: {TEL_H}</a><a class="b b-o" href="#formularz">Poproś o telefon</a></div></aside></div></div>'
        + kontakt(f'demo-taksator-oferta-{o["id"]}', f'Oferta: {o["title"]}')
    )
    strona(f'taksator/oferta-{o["id"]}.html', f'{o["title"]} - {o["price"]} - TAKSATOR Tarnobrzeg',
           f'{o["title"]}, {o["place"]}. Cena {o["price"]} do negocjacji. TAKSATOR, tel. {TEL_H}.', pod)

for f in [DEMO / "taksator.html", *SUB.glob("*.html")]:
    t = f.read_text()
    zew = re.findall(r'<a [^>]*href="(https?://[^"]+)"', t)
    assert not zew, f"linki zewnętrzne {f}: {zew[:3]}"
    assert "—" not in t and "–" not in t, f"długi myślnik {f}"
print("ok", len(s), "podstron:", len(OF))

import runpy as _r; _r.run_path(str(ROOT.parent / "demo-wspolne/lcp.py"))
import runpy as _r; _r.run_path(str(ROOT.parent / "demo-wspolne/zamow.py"))

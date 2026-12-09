#!/usr/bin/env python3
"""Wspólny styl dem v2 (Witek 9.12.2026).

Historia: Witek o starych demach "tragedia", "do dupy". Zaakceptował kierunek TAKSATOR v2 ("nie jest źle") i dał wzory
poziomu: aistats.pl, witekwtajlandii.pl, heyrebuild.framer.website, rivos.framer.website ("to jest fajne").
Zasady: nowocześnie, czysto, minimalistycznie; cienkie jasne linie 1px, duże zaokrąglone karty z miękkim cieniem,
uniesienie i większy cień po najechaniu, duże zdjęcie w zaokrąglonej ramce w nagłówku, dużo powietrza.
Styl jest jeden, kolory i czcionki z marki firmy ("kolory różne"). Zero linków zewnętrznych, liczby tylko prawdziwe.

Użycie (w scripts/demo-<firma>/build.py):
    import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "demo-wspolne"))
    import styl2; styl2.zbuduj(C)
C = słownik firmy (opis pól w zbuduj()).
"""
import html, pathlib, re, runpy

DEMO = pathlib.Path(__file__).resolve().parents[2] / "public/demo"
WSP = pathlib.Path(__file__).resolve().parent
esc = lambda s: html.escape(str(s), quote=True)


def svg(d, w=1.8):
    return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>'


I = {
    "arrow": svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 2),
    "phone": svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
    "mail": svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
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
    "search": svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
    "land": svg('<path d="M3 20h18M5 20l4-9 4 5 3-4 3 8"/><circle cx="17" cy="6" r="2"/>'),
    "chat": svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'),
    "star": svg('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),
    "users": svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>'),
    "area": svg('<path d="M4 4h16v16H4z"/><path d="M4 9h5V4M15 20v-5h5"/>'),
    "spark": svg('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>'),
}

LAT = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
LATX = "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"


def fonts(d, b):
    out = ""
    for fam, plik in (("FD", d), ("FB", b)):
        for ext, ur in (("-ext", LATX), ("", LAT)):
            out += f'@font-face{{font-family:"{fam}";src:url(/demo/fonts/{plik}-latin{ext}-wght-normal.woff2) format("woff2");font-weight:100 900;font-display:swap;unicode-range:{ur}}}'
    return out


def hexrgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def jasny(h):
    r, g, b = hexrgb(h)
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150


CSS = """
:root{
  --bg:#fff;--soft:#f6f6f8;--ink:#0d0e12;--ink-2:#4a4c56;--ink-3:#71737d;--line:#e8e8ed;--line-2:#d7d8de;
  --f-d:"FD",system-ui,sans-serif;--f-b:"FB",system-ui,sans-serif;
  --r-s:14px;--r-m:22px;--r-l:30px;
  --sh-1:0 1px 2px rgb(16 16 28/.04),0 10px 30px -18px rgb(16 16 28/.16);
  --sh-2:0 2px 6px rgb(16 16 28/.05),0 30px 60px -28px rgb(16 16 28/.3);
  --sh-br:0 1px 0 rgb(255 255 255/.2) inset,0 8px 20px -8px rgb(var(--br-rgb)/.55);
  --w:1240px;--pad:clamp(18px,4vw,40px);--sec:clamp(72px,9vw,120px);
}
*,*::before,*::after{box-sizing:border-box}
html,body{overflow-x:clip}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:400 17px/1.6 var(--f-b);-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%;height:auto}
a{color:inherit}
h1,h2,h3{font-family:var(--f-d);font-weight:var(--wd);letter-spacing:var(--ls);line-height:1.02;margin:0;text-wrap:balance}
h1{font-size:clamp(42px,5.6vw,80px)}
h2{font-size:clamp(34px,4.4vw,56px)}
h3{font-size:21px;letter-spacing:-.02em;line-height:1.2;font-weight:600}
p{margin:0}
.hl{color:var(--br-tx)}
.w{max-width:var(--w);margin:0 auto;padding:0 var(--pad)}
.sec{padding:var(--sec) 0}
.soft{background:var(--soft);border-block:1px solid var(--line)}
.lab{display:inline-flex;align-items:center;gap:8px;justify-self:start;padding:6px 12px;border-radius:999px;background:#fff;border:1px solid var(--line);font-size:13.5px;font-weight:600;color:var(--ink-2);box-shadow:var(--sh-1)}
.lab::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--br)}
.head{display:grid;gap:16px;margin-bottom:clamp(36px,5vw,56px);max-width:760px}
.head p{color:var(--ink-3);font-size:clamp(17px,1.5vw,19px)}
.head.c{margin-inline:auto;text-align:center;justify-items:center}
.head.c .lab{justify-self:center}
:focus-visible{outline:3px solid var(--ink);outline-offset:3px;border-radius:8px}
.skip{position:absolute;left:-9999px}.skip:focus{left:12px;top:12px;z-index:200;background:#fff;padding:10px 14px}

/* przyciski */
.b{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:0 24px;border-radius:999px;border:0;
  font:600 16px/1 var(--f-b);text-decoration:none;cursor:pointer;white-space:nowrap;
  transition:transform .2s ease,box-shadow .2s ease,background-color .2s ease}
.b svg{width:18px;height:18px;flex:none;transition:transform .2s ease}
.b-k{background:var(--br);color:var(--on-br);box-shadow:var(--sh-br)}
.b-k:hover{background:var(--br-dk);transform:translateY(-2px);box-shadow:0 1px 0 rgb(255 255 255/.2) inset,0 14px 28px -10px rgb(var(--br-rgb)/.6)}
.b-k:hover svg{transform:translateX(3px)}
.b-o{background:#fff;color:var(--ink);box-shadow:inset 0 0 0 1px var(--line-2),var(--sh-1)}
.b-o:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 1px var(--ink),var(--sh-2)}
.b-g{background:rgb(255 255 255/.14);color:#fff;box-shadow:inset 0 0 0 1px rgb(255 255 255/.35);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.b-g:hover{background:rgb(255 255 255/.24);transform:translateY(-2px)}
.b-w{background:#fff;color:var(--ink);box-shadow:0 10px 24px -12px rgb(0 0 0/.5)}
.b-w:hover{transform:translateY(-2px)}
.b:active{transform:translateY(0) scale(.98)}

/* nagłówek: tło = tło logo */
.top{position:sticky;top:0;z-index:60;background:var(--nav);border-bottom:1px solid var(--nav-line)}
.top.glass{background:color-mix(in srgb,var(--nav) 86%,transparent);-webkit-backdrop-filter:saturate(1.6) blur(14px);backdrop-filter:saturate(1.6) blur(14px)}
.top .w{display:flex;align-items:center;gap:24px;min-height:74px}
.logo{display:flex;align-items:center;gap:12px;text-decoration:none;flex:none;color:var(--nav-tx)}
.logo img{height:var(--logo-h);width:auto}
.logo-n{font:700 22px/1 var(--f-d);letter-spacing:-.02em;color:var(--nav-tx)}
.nav{display:flex;gap:2px;margin-left:auto}
.nav a{padding:10px 14px;border-radius:999px;text-decoration:none;font-weight:500;font-size:15.5px;color:var(--nav-tx2);transition:background-color .2s,color .2s}
.nav a:hover{background:var(--nav-hov);color:var(--nav-tx)}
.top .b{min-height:46px;padding:0 20px;font-size:15px}
.burger{display:none;margin-left:auto;width:50px;height:50px;border-radius:16px;border:1px solid var(--nav-line);background:var(--nav-hov);color:var(--nav-tx);cursor:pointer;align-items:center;justify-content:center}
.burger svg{width:22px;height:22px}
.drawer{display:none}
@media (max-width:920px){
  .nav,.top .b-k{display:none}
  .burger{display:inline-flex}
  .top .w{min-height:68px}
  .drawer{position:fixed;inset:0;z-index:80;background:var(--nav);color:var(--nav-tx);padding:16px var(--pad) 28px;flex-direction:column;gap:6px}
  .drawer.on{display:flex}
  .drawer .dt{display:flex;align-items:center;justify-content:space-between;min-height:52px;margin-bottom:12px}
  .drawer .x{display:inline-flex;margin:0}
  .drawer nav{display:grid}
  .drawer nav a{padding:18px 4px;border-bottom:1px solid var(--nav-line);text-decoration:none;font:600 24px/1.1 var(--f-d);letter-spacing:-.02em}
  .drawer .b{margin-top:auto}
}

/* nagłówek strony: zdjęcie w zaokrąglonej ramce, tekst na zdjęciu */
.hero{padding:12px}
.hf{position:relative;border-radius:var(--r-l);overflow:hidden;min-height:min(86svh,820px);display:flex;align-items:flex-end;color:#fff;background:var(--ink);isolation:isolate}
.hf>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
.hf::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgb(8 9 12/.8) 0%,rgb(8 9 12/.5) 48%,rgb(8 9 12/.08) 100%),linear-gradient(0deg,rgb(8 9 12/.55) 0%,transparent 45%)}
.hf .w{width:100%;padding-top:clamp(80px,10vw,140px);padding-bottom:clamp(28px,4vw,48px);display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,.7fr);gap:32px;align-items:end}
.ht{display:grid;gap:24px;max-width:700px}
.ht .lab{background:rgb(255 255 255/.14);border-color:rgb(255 255 255/.28);color:#fff;box-shadow:none;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.ht h1{color:#fff}
.ht h1 .hl{color:var(--br-on-dk)}
.ht p{font-size:clamp(17px,1.5vw,20px);color:rgb(255 255 255/.86);max-width:560px}
.cta{display:flex;flex-wrap:wrap;gap:12px}
.hst{display:flex;flex-wrap:wrap;gap:clamp(20px,3vw,44px);margin-top:12px}
.hst div{display:grid;gap:2px}
.hst b{font:var(--wd) clamp(30px,3.2vw,42px)/1 var(--f-d);letter-spacing:var(--ls)}
.hst span{font-size:14.5px;color:rgb(255 255 255/.76)}
.hcard{justify-self:end;display:flex;gap:14px;align-items:center;max-width:380px;padding:10px 18px 10px 10px;border-radius:22px;background:rgb(255 255 255/.14);border:1px solid rgb(255 255 255/.25);
  -webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);text-decoration:none;color:#fff;transition:transform .3s cubic-bezier(.2,.7,.2,1),background-color .3s}
.hcard:hover{transform:translateY(-4px);background:rgb(255 255 255/.22)}
.hcard .ph{width:110px;aspect-ratio:1;border-radius:14px;flex:none}
.hcard b{display:block;font-weight:600;font-size:15.5px;line-height:1.3}
.hcard span{display:block;font-size:14px;color:rgb(255 255 255/.8);margin-top:4px}
.hcard em{font-style:normal;display:inline-flex;align-items:center;gap:6px;margin-top:8px;font-weight:600;font-size:14.5px}
.hcard em svg{width:16px;height:16px}
@media (max-width:920px){
  .hero{padding:8px}
  .hf{min-height:min(84svh,760px);border-radius:24px}
  .hf::before{background:linear-gradient(0deg,rgb(8 9 12/.82) 0%,rgb(8 9 12/.45) 55%,rgb(8 9 12/.15) 100%)}
  .hf .w{grid-template-columns:minmax(0,1fr)}
  .hcard{justify-self:stretch;max-width:none}
}
@media (max-width:520px){.cta .b{flex:1 1 100%}.hcard .ph{width:84px}}

/* nagłówek bez dobrego zdjęcia: jasny, karta oferty obok */
.hero2{padding:clamp(40px,6vw,88px) 0 clamp(56px,7vw,96px);background:radial-gradient(1100px 520px at 88% -12%,var(--br-soft),transparent 70%)}
.hero2 .w{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:clamp(32px,5vw,72px);align-items:center}
.hero2 .ht{max-width:none}
.hero2 .ht h1{color:var(--ink)}.hero2 .ht h1 .hl{color:var(--br-tx)}
.hero2 .ht p{color:var(--ink-3)}
.hero2 .ht .lab{background:#fff;border-color:var(--line);color:var(--ink-2);box-shadow:var(--sh-1)}
.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--line);margin-top:10px}
.stats div{padding:22px 18px 0 0;display:grid;gap:4px;align-content:start}
.stats div+div{border-left:1px solid var(--line);padding-left:22px}
.stats b{font:var(--wd) clamp(32px,3.6vw,46px)/1 var(--f-d);letter-spacing:var(--ls)}
.stats span{color:var(--ink-3);font-size:15px;line-height:1.35}
.peek{position:relative;background:#fff;border:1px solid var(--line);border-radius:var(--r-l);padding:12px;box-shadow:var(--sh-2);text-decoration:none;display:block;transition:transform .35s cubic-bezier(.2,.7,.2,1),box-shadow .35s ease}
.peek:hover{transform:translateY(-6px);box-shadow:0 2px 6px rgb(16 16 28/.05),0 44px 80px -32px rgb(16 16 28/.36)}
.peek .ph{border-radius:20px;aspect-ratio:4/3.3}
.peek:hover .ph img{transform:scale(1.04)}
.peek .pb{padding:18px 10px 8px;display:grid;gap:10px}
.peek .row{display:flex;justify-content:space-between;align-items:end;gap:12px}
.peek .pr{font:var(--wd) 28px/1 var(--f-d);letter-spacing:var(--ls)}
@media (max-width:920px){.hero2{padding-top:28px}.hero2 .w{grid-template-columns:minmax(0,1fr);gap:28px}.stats div{padding-right:10px}.stats div+div{padding-left:14px}}
@media (max-width:520px){.stats span{font-size:13.5px}}

/* zdjęcie */
.ph{position:relative;overflow:hidden;background:var(--soft)}
.ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .7s cubic-bezier(.2,.7,.2,1)}
.ph.lg img{object-fit:contain;padding:16%;background:#fff}
.ph small.pg{position:absolute;right:10px;bottom:10px;z-index:1;padding:4px 9px;border-radius:999px;background:rgb(10 10 14/.55);color:#fff;font-size:11.5px}
.tag{position:absolute;left:12px;top:12px;z-index:1;padding:7px 12px;border-radius:999px;background:rgb(255 255 255/.92);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font-size:13px;font-weight:600;color:var(--ink);box-shadow:0 4px 14px -6px rgb(0 0 0/.3)}
.go{width:46px;height:46px;border-radius:50%;background:var(--br);color:var(--on-br);display:inline-flex;align-items:center;justify-content:center;box-shadow:var(--sh-br);flex:none;transition:transform .25s ease,background-color .25s}
.go svg{width:18px;height:18px}
.peek:hover .go,.oc:hover .go{transform:rotate(-45deg);background:var(--br-dk)}

/* oferty */
.oh{display:flex;justify-content:space-between;align-items:end;gap:24px;margin-bottom:clamp(32px,4vw,48px)}
.oh .head{margin:0}
.ofs{display:grid;grid-template-columns:repeat(var(--ofk,3),minmax(0,1fr));gap:16px}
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
.oc .pr{font:var(--wd) 23px/1.05 var(--f-d);letter-spacing:var(--ls)}
.oc .pr small{display:block;font:500 12.5px/1.4 var(--f-b);letter-spacing:0;color:var(--ink-3);margin-top:4px}
.oc.lead{grid-column:span 2;flex-direction:row}
.oc.lead>div:first-child{flex:1.15}.oc.lead .ph{aspect-ratio:auto;height:100%;min-height:340px}
.oc.lead .ob{flex:1;padding:26px}.oc.lead h3{font-size:clamp(22px,1.9vw,26px)}.oc.lead .pr{font-size:30px}
.oc[hidden]{display:none}
.tabs{display:flex;flex-wrap:wrap;gap:4px;padding:5px;background:#fff;border:1px solid var(--line);border-radius:999px;box-shadow:var(--sh-1);margin-bottom:24px;width:max-content;max-width:100%}
.tabs button{min-height:42px;padding:0 18px;border-radius:999px;border:0;background:transparent;font:600 15px var(--f-b);color:var(--ink-2);cursor:pointer;transition:background-color .2s,color .2s}
.tabs button:hover{background:var(--soft);color:var(--ink)}
.tabs button[aria-pressed=true]{background:var(--ink);color:#fff;box-shadow:0 6px 16px -8px rgb(0 0 0/.5)}
.more{margin-top:32px;display:flex;justify-content:center}
@media (max-width:1080px){.ofs{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:700px){.oc.lead{flex-direction:column}.oc.lead .ph{aspect-ratio:4/3;min-height:0}}
@media (max-width:620px){.ofs{grid-template-columns:minmax(0,1fr);gap:14px}.oc.lead{grid-column:auto}.oh{display:grid}.oh .b{justify-self:start}.tabs{border-radius:22px}}

/* liczby i zalety: karty z ikoną i dużą liczbą */
.g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.card{background:#fff;border:1px solid var(--line);border-radius:var(--r-m);padding:26px;display:grid;gap:12px;align-content:start;box-shadow:var(--sh-1);
  transition:transform .3s cubic-bezier(.2,.7,.2,1),box-shadow .3s ease,border-color .3s ease}
.card:hover{transform:translateY(-4px);box-shadow:var(--sh-2);border-color:var(--line-2)}
.card p{color:var(--ink-3);font-size:15.5px}
.card .num{font:var(--wd) clamp(36px,3.4vw,48px)/1 var(--f-d);letter-spacing:var(--ls);margin-top:auto;padding-top:18px}
.card .num+small{color:var(--ink-3);font-size:14px;margin-top:-4px}
.ic{width:52px;height:52px;border-radius:50%;background:var(--soft);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;margin-bottom:6px;transition:background-color .3s,color .3s,border-color .3s}
.ic svg{width:24px;height:24px}
.card:hover .ic{background:var(--br);color:var(--on-br);border-color:var(--br)}
@media (max-width:1000px){.g4,.g3{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:560px){.g4,.g3{grid-template-columns:minmax(0,1fr);gap:12px}}

/* usługi: zdjęcie + lista rozwijana */
.split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(28px,5vw,72px);align-items:stretch}
.split>.ph{border-radius:var(--r-l);min-height:520px;box-shadow:var(--sh-2)}
.split .rt{display:grid;gap:22px;align-content:center}
.acc{display:grid;gap:10px}
.acc details{border:1px solid var(--line);border-radius:18px;background:#fff;box-shadow:var(--sh-1);transition:box-shadow .3s,border-color .3s}
.acc details:hover{border-color:var(--line-2)}
.acc details[open]{box-shadow:var(--sh-2);border-color:var(--line-2)}
.acc summary{list-style:none;cursor:pointer;display:flex;gap:14px;align-items:center;padding:16px 18px;font:600 17px/1.3 var(--f-b)}
.acc summary::-webkit-details-marker{display:none}
.acc summary .si{width:38px;height:38px;border-radius:12px;background:var(--soft);display:inline-flex;align-items:center;justify-content:center;flex:none;transition:background-color .3s,color .3s}
.acc summary .si svg{width:19px;height:19px}
.acc details[open] .si{background:var(--br);color:var(--on-br)}
.acc summary i{margin-left:auto;flex:none;width:32px;height:32px;border-radius:50%;border:1px solid var(--line);display:flex;align-items:center;justify-content:center;transition:transform .3s,background-color .3s,color .3s}
.acc summary i svg{width:15px;height:15px}
.acc details[open] summary i{transform:rotate(45deg);background:var(--ink);color:#fff;border-color:var(--ink)}
.acc details p{padding:0 18px 18px 70px;color:var(--ink-3);font-size:15.5px}
@media (max-width:900px){.split{grid-template-columns:minmax(0,1fr)}.split>.ph{min-height:0;aspect-ratio:4/3}}

/* proces: karty 01 02 03 */
.steps{display:grid;grid-template-columns:repeat(var(--stk,4),minmax(0,1fr));gap:14px}
.step{border-radius:var(--r-m);padding:26px;min-height:240px;display:flex;flex-direction:column;gap:10px;background:var(--soft);border:1px solid var(--line);transition:transform .3s cubic-bezier(.2,.7,.2,1),box-shadow .3s}
.step:hover{transform:translateY(-4px);box-shadow:var(--sh-2)}
.step b{font:var(--wd) 30px/1 var(--f-d);letter-spacing:var(--ls)}
.step h3{margin-top:auto}
.step p{color:var(--ink-3);font-size:15.5px}
.step:first-child{background:var(--ink);border-color:var(--ink);color:#fff}
.step:first-child p{color:rgb(255 255 255/.7)}
.step:first-child b{color:var(--br-on-dk)}
@media (max-width:900px){.steps{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:520px){.steps{grid-template-columns:minmax(0,1fr)}.step{min-height:0}}

/* o nas */
.about{display:grid;grid-template-columns:minmax(0,.95fr) minmax(0,1.05fr);gap:clamp(32px,5vw,72px);align-items:center}
.about>.ph{border-radius:var(--r-l);aspect-ratio:4/4.6;box-shadow:var(--sh-2)}
.about .rt{display:grid;gap:20px}
.about .rt>p{color:var(--ink-2)}
.ppl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:6px}
.pp{background:#fff;border:1px solid var(--line);border-radius:18px;padding:18px 20px;display:grid;gap:2px;box-shadow:var(--sh-1);transition:transform .3s,box-shadow .3s}
.pp:hover{transform:translateY(-3px);box-shadow:var(--sh-2)}
.pp b{font-weight:700;font-size:17px}
.pp span{color:var(--ink-3);font-size:14.5px}
.pp a{margin-top:8px;display:inline-flex;align-items:center;gap:8px;font-weight:600;text-decoration:none;color:var(--br-tx)}
.pp a svg{width:16px;height:16px}
@media (max-width:900px){.about{grid-template-columns:minmax(0,1fr)}.about>.ph{aspect-ratio:4/3}}
@media (max-width:520px){.ppl{grid-template-columns:minmax(0,1fr)}}

/* pytania */
.faq{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:clamp(28px,5vw,72px);align-items:start}
.faq .head{margin:0;position:sticky;top:110px}
.faq .head .b{justify-self:start;margin-top:6px}
.fl{display:grid;gap:10px}
.fl details{background:#fff;border:1px solid var(--line);border-radius:18px;box-shadow:var(--sh-1);transition:box-shadow .3s,border-color .3s}
.fl details:hover{border-color:var(--line-2)}
.fl details[open]{box-shadow:var(--sh-2)}
.fl summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;gap:20px;align-items:center;padding:20px 22px;font:600 17px/1.35 var(--f-b)}
.fl summary::-webkit-details-marker{display:none}
.fl summary i{flex:none;width:34px;height:34px;border-radius:50%;background:var(--soft);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;transition:transform .3s,background-color .3s,color .3s}
.fl summary i svg{width:15px;height:15px}
.fl details[open] summary i{transform:rotate(45deg);background:var(--br);color:var(--on-br);border-color:var(--br)}
.fl details p{padding:0 22px 20px;color:var(--ink-2);font-size:16px}
@media (max-width:900px){.faq{grid-template-columns:minmax(0,1fr)}.faq .head{position:static}}

/* ciemny pas z wezwaniem */
.band{margin:0 12px;border-radius:var(--r-l);overflow:hidden;position:relative;color:#fff;isolation:isolate;background:var(--ink)}
.band>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
.band::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgb(8 9 12/.82),rgb(8 9 12/.45))}
.band .w{padding-top:clamp(64px,8vw,110px);padding-bottom:clamp(64px,8vw,110px);display:flex;justify-content:space-between;align-items:end;gap:28px;flex-wrap:wrap}
.band h2{color:#fff;max-width:14ch}
.band p{color:rgb(255 255 255/.8);margin-top:14px;max-width:520px}
@media (max-width:920px){.band{margin:0 8px;border-radius:24px}}

/* kontakt */
.kt{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:start}
.kt-l{display:grid;gap:16px}
.tel{background:var(--ink);color:#fff;border-radius:var(--r-l);padding:clamp(28px,4vw,40px);display:grid;gap:10px;text-decoration:none;box-shadow:var(--sh-2);transition:transform .3s cubic-bezier(.2,.7,.2,1)}
.tel:hover{transform:translateY(-4px)}
.tel span{color:#b9bac2;font-size:16px;display:flex;align-items:center;gap:10px}
.tel span::before{content:"";width:8px;height:8px;border-radius:50%;background:#3ccf6e;box-shadow:0 0 0 4px rgb(60 207 110/.2)}
.tel b{font:var(--wd) clamp(38px,5.6vw,62px)/1 var(--f-d);letter-spacing:var(--ls);white-space:nowrap}
.of2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.of2 .card{gap:8px}
.of2 .card p{font-size:15.5px;line-height:1.55}
.of2 a{color:var(--ink);font-weight:600}
.fcard{background:#fff;border:1px solid var(--line);border-radius:var(--r-l);padding:clamp(24px,3vw,36px);box-shadow:var(--sh-2);display:grid;gap:16px}
.fcard h3{font:var(--wd) 28px/1.1 var(--f-d);letter-spacing:var(--ls)}
.fcard>p{color:var(--ink-3);font-size:16px;margin-top:-6px}
.f{display:grid;gap:14px}
.fld{display:grid;gap:7px;font-weight:600;font-size:14px;color:var(--ink-2)}
.fld input,.fld select{width:100%;min-height:54px;padding:0 16px;border-radius:var(--r-s);border:1px solid var(--line-2);background:#fff;font:500 16px var(--f-b);color:var(--ink);
  box-shadow:0 1px 2px rgb(16 16 28/.05);transition:border-color .2s,box-shadow .2s;appearance:none;-webkit-appearance:none}
.fld select{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%230d0e12' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 14px center;background-size:18px;padding-right:44px}
.fld input:hover,.fld select:hover{border-color:#b9bac4}
.fld input:focus,.fld select:focus{outline:none;border-color:var(--br);box-shadow:0 0 0 4px rgb(var(--br-rgb)/.14)}
.row2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.f .b{width:100%}
.hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.rodo{font-size:13px;color:var(--ink-3);line-height:1.5}
.rodo a{color:var(--ink-2)}
@media (max-width:900px){.kt{grid-template-columns:minmax(0,1fr)}}
@media (max-width:520px){.of2,.row2{grid-template-columns:minmax(0,1fr)}}

/* stopka */
.foot{background:var(--ink);color:#b6b8c0;padding:64px 0 36px;margin-top:12px;box-shadow:0 160px 0 var(--ink)}
.foot .w{display:grid;grid-template-columns:minmax(0,1.4fr) repeat(2,minmax(0,1fr));gap:40px}
.foot .fb{display:block;color:#fff;font:var(--wd) 24px/1.15 var(--f-d);letter-spacing:var(--ls);margin-bottom:12px}
.foot p{font-size:15.5px}
.foot h4{margin:0 0 14px;color:#fff;font:600 15px/1.2 var(--f-b)}
.foot ul{list-style:none;margin:0;padding:0;display:grid;gap:10px;font-size:15.5px}
.foot a{color:#d9dae0;text-decoration:none}
.foot a:hover{color:#fff;text-decoration:underline}
.foot .legal{grid-column:1/-1;border-top:1px solid #2a2c33;padding-top:22px;font-size:13.5px}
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
.otx h1{font-size:clamp(32px,4.2vw,52px)}
.otx .pl{color:var(--ink-3);display:flex;gap:8px;align-items:center}
.otx .pl svg{width:18px;height:18px}
.otx p{color:var(--ink-2)}
.fx{position:sticky;top:96px;display:grid;gap:16px}
.fx .fcard{gap:14px}
.fx .pr{font:var(--wd) 38px/1.05 var(--f-d);letter-spacing:var(--ls)}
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

CSS_V = """
/* warianty układu (Witek 9.12: każda strona inna, wspólna tylko jakość) */
.pgh{position:absolute;right:20px;top:18px;z-index:2;padding:4px 9px;border-radius:999px;background:rgb(10 10 14/.5);color:#fff;font-size:11.5px}
.b{border-radius:var(--r-b)}
.b-k{box-shadow:0 1px 0 rgb(255 255 255/.22) inset,0 -2px 0 rgb(0 0 0/.12) inset,0 10px 22px -10px rgb(var(--br-rgb)/.7),0 2px 4px rgb(0 0 0/.08)}
.b-o{border-radius:var(--r-b2)}
.b-ink{background:var(--ink);color:#fff;box-shadow:0 1px 0 rgb(255 255 255/.14) inset,0 12px 24px -12px rgb(0 0 0/.6)}
.b-ink:hover{transform:translateY(-2px);box-shadow:0 1px 0 rgb(255 255 255/.14) inset,0 18px 30px -12px rgb(0 0 0/.6)}
.burger{border-radius:var(--r-ic)}
.ic{border-radius:var(--r-ic);width:60px;height:60px;background:#f4f4f6;border:0;box-shadow:inset 0 0 0 1px rgb(16 16 28/.04)}
.ic svg{width:26px;height:26px}
.go{border-radius:var(--r-go)}
.acc summary .si{border-radius:var(--r-ic)}
.card,.oc,.fcard,.pp,.fl details,.acc details{box-shadow:0 1px 2px rgb(16 16 28/.04),0 18px 40px -28px rgb(16 16 28/.22)}
.card.wyr{border:2px solid var(--ink);position:relative;overflow:visible}
.card.wyr::before{content:attr(data-wyr);position:absolute;top:-14px;left:22px;padding:5px 12px;border-radius:999px;background:var(--ink);color:#fff;font:600 13px/1.2 var(--f-b)}
.top.fl{top:10px;margin:10px 12px 0;border:1px solid var(--nav-line);border-radius:calc(var(--r-l) - 4px);box-shadow:0 12px 32px -18px rgb(16 16 28/.35)}
.top.fl .w{min-height:66px}
body.cieply{--bg:#fbf9f5;--soft:#f4f0e8;--line:#ebe5da;--line-2:#ddd5c7}
body.chlodny{--soft:#f3f5f9;--line:#e5e9f0}
body.bialy{--soft:#f7f7f7}
/* nagłówek: dzielony */
.hs{padding:12px}
.hs-g{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:12px}
.hs-t{border-radius:var(--r-l);padding:clamp(28px,5vw,72px);align-content:end;min-height:min(82svh,780px);max-width:none;background:var(--soft);border:1px solid var(--line)}
.hs-t h1 .hl{color:var(--br-tx)}.hs-t p{color:var(--ink-3)}
.hs-d .hs-t{background:var(--dk);color:#fff;border-color:transparent}
.hs-d .hs-t h1{color:#fff}.hs-d .hs-t h1 .hl{color:var(--br-on-dk)}.hs-d .hs-t p{color:rgb(255 255 255/.78)}
.hs-d .hs-t .lab{background:rgb(255 255 255/.1);border-color:rgb(255 255 255/.2);color:#fff;box-shadow:none}
.hs-d .stats{border-color:rgb(255 255 255/.16)}.hs-d .stats div+div{border-color:rgb(255 255 255/.16)}.hs-d .stats span{color:rgb(255 255 255/.66)}
.hs-ph{border-radius:var(--r-l);min-height:min(82svh,780px)}
.hs-ph .hcard{position:absolute;left:18px;right:18px;bottom:18px;justify-self:auto;max-width:400px}
@media (max-width:920px){.hs{padding:8px}.hs-g{grid-template-columns:minmax(0,1fr);gap:8px}.hs-t{min-height:0;padding:28px 22px 30px}.hs-ph{min-height:0;aspect-ratio:4/3.4}.hs-ph .hcard{display:none}}
/* nagłówek: wyśrodkowany */
.hc .hf{align-items:center;text-align:center}
.hc .hf::before{background:radial-gradient(70% 70% at 50% 50%,rgb(8 9 12/.62),rgb(8 9 12/.38))}
.hc .hf .w{grid-template-columns:minmax(0,1fr);justify-items:center;padding-top:clamp(90px,12vw,160px)}
.hc .ht{justify-items:center;max-width:900px}.hc .ht .lab{justify-self:center}.hc .ht p{margin-inline:auto}
.hc .cta,.hc .hst{justify-content:center}
.chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:4px}
.chips a{padding:9px 14px;border-radius:var(--r-b2);background:rgb(255 255 255/.12);border:1px solid rgb(255 255 255/.26);color:#fff;text-decoration:none;font-weight:600;font-size:14.5px;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:background-color .2s,transform .2s}
.chips a:hover{background:#fff;color:var(--ink);transform:translateY(-2px)}
.szuk{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:end;background:#fff;color:var(--ink);padding:14px;border-radius:calc(var(--r-l) - 6px);box-shadow:0 30px 60px -24px rgb(0 0 0/.55);width:min(640px,100%);text-align:left}
.szuk .b{min-height:54px}
@media (max-width:620px){.szuk{grid-template-columns:minmax(0,1fr)}}
/* nagłówek: plakat */
.hpl{padding:clamp(36px,6vw,80px) 0 12px}
.hpl h1{font-size:clamp(48px,8.6vw,128px);line-height:.95;margin:22px 0 0;max-width:15ch}
.hpl-r{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(24px,5vw,80px);align-items:end;margin:clamp(28px,4vw,48px) 0}
.hpl .ht p{color:var(--ink-3);font-size:clamp(17px,1.5vw,20px)}
.hpl-ph{border-radius:var(--r-l);aspect-ratio:16/6.4;box-shadow:var(--sh-2)}
.hpl-ph .hcard{position:absolute;right:18px;bottom:18px;max-width:380px}
@media (max-width:860px){.hpl-r{grid-template-columns:minmax(0,1fr)}.hpl-ph{aspect-ratio:4/3}.hpl-ph .hcard{display:none}}
/* nagłówek: mozaika zdjęć */
.hmz{padding:clamp(28px,5vw,64px) 0 clamp(40px,6vw,80px);background:radial-gradient(900px 480px at 0% 0%,var(--br-soft),transparent 70%)}
.hmz .w{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(28px,5vw,64px);align-items:center}
.hmz .ht{max-width:none}.hmz .ht p{color:var(--ink-3)}.hmz .ht h1 .hl{color:var(--br-tx)}
.moz{display:grid;grid-template-columns:1.2fr 1fr;grid-template-rows:1fr 1fr;gap:12px;height:min(72svh,640px)}
.moz .ph{border-radius:var(--r-l);box-shadow:var(--sh-2)}
.moz .m0{grid-row:1/3}
.moz.n1{grid-template-columns:1fr}.moz.n2 .m1{grid-row:1/3}
@media (max-width:900px){.hmz .w{grid-template-columns:minmax(0,1fr)}.moz{height:auto;aspect-ratio:1/0.9}}
/* nagłówek: pasek zdjęcia i karta */
.hpa{padding:12px 12px 0}
.hpa-ph{border-radius:var(--r-l);height:min(60svh,560px)}
.hpa-c{position:relative;margin-top:-170px;background:#fff;border:1px solid var(--line);border-radius:var(--r-l);padding:clamp(26px,4vw,52px);box-shadow:0 40px 80px -40px rgb(16 16 28/.4);
  display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,.6fr);gap:clamp(24px,4vw,56px);align-items:end}
.hpa-c .ht{max-width:none}.hpa-c .ht p{color:var(--ink-3)}.hpa-c h1{font-size:clamp(38px,5vw,70px)}.hpa-c h1 .hl{color:var(--br-tx)}
.hpa-s{display:grid;gap:0}
.hpa-s div{display:grid;gap:2px;padding:16px 0;border-top:1px solid var(--line)}
.hpa-s b{font:var(--wd) clamp(30px,3vw,40px)/1 var(--f-d);letter-spacing:var(--ls)}
.hpa-s span{color:var(--ink-3);font-size:14.5px}
@media (max-width:900px){.hpa{padding:8px 8px 0}.hpa-ph{height:42svh}.hpa-c{margin-top:-80px;grid-template-columns:minmax(0,1fr)}}
/* oferty: rzędy */
.ofs.ofr{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
.or{display:grid;grid-template-columns:280px minmax(0,1fr) auto;gap:24px;align-items:center;padding:12px;background:#fff;border:1px solid var(--line);border-radius:var(--r-m);text-decoration:none;
  box-shadow:0 1px 2px rgb(16 16 28/.04),0 18px 40px -28px rgb(16 16 28/.22);transition:transform .3s cubic-bezier(.2,.7,.2,1),box-shadow .3s,border-color .3s}
.or:hover{transform:translateY(-4px);box-shadow:var(--sh-2);border-color:var(--line-2)}
.or:hover .ph img{transform:scale(1.05)}
.or .ph{aspect-ratio:4/3;border-radius:calc(var(--r-m) - 6px)}
.or-t{display:grid;gap:8px}
.or h3{font-size:clamp(19px,1.7vw,23px)}
.or .pl{color:var(--ink-3);display:flex;gap:6px;align-items:center;font-size:15px}.or .pl svg{width:16px;height:16px}
.otag{justify-self:start;font-size:12.5px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--br-tx)}
.or-s{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
.or-s span{display:grid;padding:8px 12px;border-radius:12px;background:var(--soft);border:1px solid var(--line);font-weight:600;font-size:14.5px}
.or-s small{font-weight:500;font-size:11.5px;color:var(--ink-3)}
.or-p{display:grid;justify-items:end;gap:12px;padding-right:12px;text-align:right}
.or-p .pr{font:var(--wd) clamp(22px,2vw,28px)/1.05 var(--f-d);letter-spacing:var(--ls)}
.or-p .pr small{display:block;font:500 12.5px/1.4 var(--f-b);letter-spacing:0;color:var(--ink-3);margin-top:4px}
.or[hidden]{display:none}
@media (max-width:860px){.or{grid-template-columns:minmax(0,1fr);gap:14px}.or-p{justify-items:start;text-align:left;grid-auto-flow:column;align-items:center;justify-content:space-between;padding:0 8px 6px}}
/* oferty: duże zdjęcia z opisem na zdjęciu */
.ofs.ofd{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.od2{position:relative;display:block;border-radius:var(--r-l);overflow:hidden;aspect-ratio:4/3.2;color:#fff;text-decoration:none;isolation:isolate;box-shadow:var(--sh-2);transition:transform .35s cubic-bezier(.2,.7,.2,1),box-shadow .35s}
.od2 .ph{position:absolute;inset:0;z-index:-2}
.od2::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,rgb(8 9 12/.78),rgb(8 9 12/.1) 55%)}
.od2:hover{transform:translateY(-6px);box-shadow:0 2px 6px rgb(16 16 28/.06),0 50px 90px -40px rgb(16 16 28/.5)}
.od2:hover .ph img{transform:scale(1.05)}
.od2-t{position:absolute;left:0;right:0;bottom:0;padding:clamp(18px,2.4vw,28px);display:flex;justify-content:space-between;align-items:end;gap:16px}
.od2 h3{color:#fff;font-size:clamp(20px,2vw,26px)}
.od2-t p{color:rgb(255 255 255/.8);font-size:15px;margin-top:6px}
.od2 .pr{font:var(--wd) clamp(20px,2vw,26px)/1 var(--f-d);letter-spacing:var(--ls);white-space:nowrap;padding:10px 14px;border-radius:var(--r-b2);background:rgb(255 255 255/.16);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.od2[hidden]{display:none}
@media (max-width:760px){.ofs.ofd{grid-template-columns:minmax(0,1fr)}.od2-t{flex-direction:column;align-items:start}}
/* oferty: przewijane */
.ofp-w{position:relative}
.ofp{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(300px,340px);grid-template-columns:none;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding:6px 2px 26px;scrollbar-width:none}
.ofp::-webkit-scrollbar{display:none}
.ofp .oc{scroll-snap-align:start}
.ofp-n{display:flex;gap:10px;justify-content:flex-end}
.ofp-n button{width:52px;height:52px;border-radius:var(--r-ic);border:1px solid var(--line-2);background:#fff;color:var(--ink);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-shadow:var(--sh-1);transition:transform .2s,background-color .2s,color .2s}
.ofp-n button:hover{background:var(--ink);color:#fff;transform:translateY(-2px)}
.ofp-n svg{width:20px;height:20px}.ofp-n .pv svg{transform:rotate(180deg)}
@media (max-width:620px){.ofp{grid-auto-columns:84%}}
/* usługi: kafle */
.bento{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.bt-a{grid-row:span 2;border-radius:var(--r-l);padding:clamp(26px,3vw,40px);display:grid;gap:18px;align-content:end;background:var(--dk);color:#fff;box-shadow:var(--sh-2)}
.bt-a h2{color:#fff;font-size:clamp(28px,2.7vw,40px);overflow-wrap:anywhere}.bt-a p{color:rgb(255 255 255/.76)}
.bt-a .lab{background:rgb(255 255 255/.1);border-color:rgb(255 255 255/.2);color:#fff;box-shadow:none}
.bento .card{min-height:220px}
.bt-ph .ph{border-radius:var(--r-m);height:100%;min-height:220px;box-shadow:var(--sh-1)}
@media (max-width:1000px){.bento{grid-template-columns:repeat(2,minmax(0,1fr))}.bt-a{grid-column:1/-1;grid-row:auto}}
@media (max-width:560px){.bento{grid-template-columns:minmax(0,1fr)}.bento .card{min-height:0}}
/* usługi: lista numerowana */
.ul2{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);gap:clamp(28px,5vw,80px);align-items:start}
.ul2 .head{position:sticky;top:110px;margin:0}
.ul2 .head .ph{border-radius:var(--r-m);aspect-ratio:4/3;margin-top:10px;box-shadow:var(--sh-2)}
.ulr{list-style:none;margin:0;padding:0;border-top:1px solid var(--line-2)}
.ulr li{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:18px;align-items:start;padding:26px 14px;border-bottom:1px solid var(--line-2);border-radius:var(--r-s);transition:background-color .25s,transform .25s}
.ulr li:hover{background:#fff;box-shadow:var(--sh-1);transform:translateX(6px)}
.ulr .n{font:var(--wd) 26px/1 var(--f-d);color:var(--br-tx);letter-spacing:var(--ls)}
.ulr h3{font-size:clamp(20px,1.9vw,24px)}
.ulr p{color:var(--ink-3);font-size:16px;margin-top:6px}
.ulr .ia{width:48px;height:48px;border-radius:var(--r-ic);background:var(--soft);display:inline-flex;align-items:center;justify-content:center;transition:background-color .25s,color .25s}
.ulr .ia svg{width:22px;height:22px}
.ulr li:hover .ia{background:var(--br);color:var(--on-br)}
@media (max-width:900px){.ul2{grid-template-columns:minmax(0,1fr)}.ul2 .head{position:static}.ulr li{grid-template-columns:44px minmax(0,1fr);padding:20px 6px}.ulr .ia{display:none}}
/* kroki: oś */
.os{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(var(--stk,4),minmax(0,1fr));gap:20px;position:relative}
.os::before{content:"";position:absolute;left:0;right:0;top:27px;height:2px;background:linear-gradient(90deg,var(--br),var(--line-2))}
.os li{position:relative;display:grid;gap:10px;align-content:start}
.os .dot{width:56px;height:56px;border-radius:var(--r-ic);background:#fff;border:2px solid var(--br);display:flex;align-items:center;justify-content:center;font:var(--wd) 22px/1 var(--f-d);box-shadow:0 10px 22px -12px rgb(var(--br-rgb)/.7);margin-bottom:8px;transition:transform .3s,background-color .3s,color .3s}
.os li:hover .dot{transform:translateY(-4px);background:var(--br);color:var(--on-br)}
.os p{color:var(--ink-3);font-size:15.5px}
@media (max-width:900px){.os{grid-template-columns:minmax(0,1fr);gap:26px;padding-left:76px}.os::before{left:27px;right:auto;top:0;bottom:0;width:2px;height:auto;background:linear-gradient(180deg,var(--br),var(--line-2))}.os .dot{position:absolute;left:-76px;top:0}}
/* kroki: pion */
.pion{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:clamp(28px,5vw,80px);align-items:start}
.pion .head{position:sticky;top:110px;margin:0}.pion .head .b{justify-self:start}
.pion ol{list-style:none;margin:0;padding:0;display:grid;gap:14px}
.pion li{display:grid;grid-template-columns:auto minmax(0,1fr);gap:22px;padding:26px;border-radius:var(--r-m);background:#fff;border:1px solid var(--line);box-shadow:0 1px 2px rgb(16 16 28/.04),0 18px 40px -28px rgb(16 16 28/.22);transition:transform .3s,box-shadow .3s}
.pion li:hover{transform:translateY(-4px);box-shadow:var(--sh-2)}
.pion li b{font:var(--wd) clamp(40px,4vw,56px)/.9 var(--f-d);letter-spacing:var(--ls);color:var(--br-tx)}
.pion li p{color:var(--ink-3);margin-top:6px}
@media (max-width:900px){.pion{grid-template-columns:minmax(0,1fr)}.pion .head{position:static}}
/* o nas: cytat */
.cyt{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);gap:0;border-radius:var(--r-l);overflow:hidden;background:var(--dk);color:#fff;box-shadow:var(--sh-2)}
.cyt-t{padding:clamp(28px,5vw,64px);display:grid;gap:18px;align-content:center}
.cyt-t h2{color:#fff}.cyt-t .lab{background:rgb(255 255 255/.1);border-color:rgb(255 255 255/.2);color:#fff;box-shadow:none}
.cyt blockquote{margin:0;font:500 clamp(20px,2vw,26px)/1.45 var(--f-d);letter-spacing:-.01em;color:#fff;padding-left:20px;border-left:3px solid var(--br)}
.cyt-t>p{color:rgb(255 255 255/.72)}
.cyt>.ph{min-height:420px}
.cyt .pp{background:rgb(255 255 255/.06);border-color:rgb(255 255 255/.14);box-shadow:none}.cyt .pp span{color:rgb(255 255 255/.65)}.cyt .pp a{color:var(--br-on-dk)}
@media (max-width:900px){.cyt{grid-template-columns:minmax(0,1fr)}.cyt>.ph{min-height:0;aspect-ratio:4/3;order:-1}}
.fl-c{max-width:860px;margin:0 auto}
.bandw{padding:0}
/* kontakt: ciemny */
.kd{background:var(--dk);color:#fff;border-radius:var(--r-l);margin:0 12px;padding:var(--sec) 0}
.kd .head h2{color:#fff}.kd .head p{color:rgb(255 255 255/.7)}.kd .head .lab{background:rgb(255 255 255/.1);border-color:rgb(255 255 255/.2);color:#fff;box-shadow:none}
.kd .kt-l .card{background:rgb(255 255 255/.06);border-color:rgb(255 255 255/.12);box-shadow:none;color:#fff}.kd .kt-l .card p,.kd .kt-l a{color:rgb(255 255 255/.75)}
.kd .ic{background:rgb(255 255 255/.1);color:#fff}
.kd .tel{background:var(--br);color:var(--on-br)}.kd .tel span{color:inherit;opacity:.8}
.kd .fcard{color:var(--ink)}
@media (max-width:920px){.kd{margin:0 8px;border-radius:24px}}
.hs:not(.hs-d) .hs-t h1,.hmz .ht h1,.hpa-c .ht h1{color:var(--ink)}
.hs:not(.hs-d) .hs-t h1 .hl,.hmz .ht h1 .hl,.hpa-c .ht h1 .hl{color:var(--br-tx)}
.hs:not(.hs-d) .hs-t .lab,.hmz .ht .lab,.hpa-c .ht .lab{background:#fff;border-color:var(--line);color:var(--ink-2);box-shadow:var(--sh-1);-webkit-backdrop-filter:none;backdrop-filter:none}
.hs:not(.hs-d) .hs-t p,.hmz .ht p,.hpa-c .ht p{color:var(--ink-3)}
"""

JS = """<script>
(function(){var m=document.getElementById('mnav'),o=document.querySelector('.top .burger');
function s(on){m.classList.toggle('on',on);o.setAttribute('aria-expanded',on);document.body.style.overflow=on?'hidden':''}
if(m&&o){o.addEventListener('click',function(){s(true)});m.querySelector('.x').addEventListener('click',function(){s(false)});
m.addEventListener('click',function(e){if(e.target.closest('nav a'))s(false)});document.addEventListener('keydown',function(e){if(e.key==='Escape')s(false)})}
document.querySelectorAll('img[data-fb]').forEach(function(i){function f(){var b=document.createElement('b');b.className='logo-n';b.textContent=i.dataset.fb;i.replaceWith(b)}if(i.complete&&!i.naturalWidth)f();else i.addEventListener('error',f)});
var tb=document.querySelectorAll('.tabs button');tb.forEach(function(b){b.addEventListener('click',function(){tb.forEach(function(x){x.setAttribute('aria-pressed',x===b)});var k=b.dataset.k;
document.querySelectorAll('.ofs [data-k]').forEach(function(c,i){c.hidden=!(k==='*'||c.dataset.k===k)})})});var qk=new URLSearchParams(location.search).get('k');if(qk)tb.forEach(function(b){if(b.dataset.k===qk)b.click()});document.querySelectorAll('.ofp-w').forEach(function(w){var t=w.querySelector('.ofp');w.querySelector('.pv').addEventListener('click',function(){t.scrollBy({left:-t.clientWidth*.8,behavior:'smooth'})});w.querySelector('.nx').addEventListener('click',function(){t.scrollBy({left:t.clientWidth*.8,behavior:'smooth'})})});
var r=document.querySelectorAll('.rv');if(!('IntersectionObserver' in window)){r.forEach(function(e){e.classList.add('in')});return}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});r.forEach(function(e){io.observe(e)})})();
</script>"""


def odm(n, a, b, c):
    """1 oferta / 2 oferty / 5 ofert"""
    if n == 1:
        return a
    if n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14):
        return b
    return c


def akapity(h, maks=8):
    """Opis oferty z HTML starej strony -> lista zwykłych akapitów (bez tagów, krótki myślnik)."""
    h = re.sub(r"(?i)<br\s*/?>|</p>|</li>|</h\d>|</div>", "\n", h or "")
    t = html.unescape(re.sub(r"<[^>]+>", " ", h)).replace("\u2013", "-").replace("\u2014", "-").replace("\xa0", " ")
    out = [re.sub(r"\s+", " ", x).strip(" -") for x in t.split("\n")]
    out = [x for x in out if len(x) > 2 and "www." not in x and "http" not in x]
    return out[:maks]


def zbuduj(C):
    """C: key (nazwa pliku demo), slug, name, tel, tel_h, mail, adres (lista linii), logo (src albo None), logo_bg (hex tła logo = tło menu),
    logo_h (px), br (kolor marki), br_dk, fd/fb (pliki czcionek), wd (grubość nagłówków), ls (odstęp liter),
    hero: {img, alt, lab, h1 (HTML z <span class=hl>), p, foto: True/False, pogladowe: bool}, stats [(liczba, opis)],
    oferty [{id, title, place, price, note, tag, k (filtr), specs [(k,v)], zdjecia [...], desc [...], pogladowe}],
    oferty_h, oferty_p, tabs [(k, etykieta)] albo None, zalety [(ikona, tytuł, opis, liczba|None, podpis)],
    uslugi_h, uslugi_p, uslugi [(ikona, tytuł, opis)], uslugi_img, uslugi_pg, kroki [(tytuł, opis)], kroki_h,
    about {h, ps, img, pg, ppl [(imię, rola, tel, tel_h)]}, faq [(q,a)], band {h, p, img}, lead_opts [...],
    admin (do RODO), stopka (opis), legal, nav [(kotwica, etykieta)]."""
    key, SLUG = C["key"], C["slug"]
    B = f"/demo/{key}.html"
    SUB = DEMO / key
    SUB.mkdir(parents=True, exist_ok=True)
    br = C["br"]
    rgb = " ".join(str(x) for x in hexrgb(br))
    on_br = "#111" if jasny(br) else "#fff"
    nav_bg = C.get("logo_bg", "#ffffff")
    ciemne = not jasny(nav_bg)
    nav_vars = (f"--nav:{nav_bg};--nav-tx:{'#fff' if ciemne else '#0d0e12'};--nav-tx2:{'rgb(255 255 255/.74)' if ciemne else '#4a4c56'};"
                f"--nav-hov:{'rgb(255 255 255/.08)' if ciemne else '#f3f3f6'};--nav-line:{'rgb(255 255 255/.12)' if ciemne else '#e8e8ed'};")
    br_tx = C.get("br_tx", br if not jasny(br) else C.get("br_dk", br))
    vars_ = (f":root{{--br:{br};--br-dk:{C.get('br_dk', br)};--br-rgb:{rgb};--on-br:{on_br};--br-tx:{br_tx};--br-on-dk:{C.get('br_on_dk', br)};"
             f"--br-soft:{C.get('br_soft', '#f4f4f6')};--wd:{C.get('wd', 700)};--ls:{C.get('ls', '-.035em')};--logo-h:{C.get('logo_h', 40)}px;{nav_vars}}}")
    UK = C.get("uklad") or {}
    KSZ = {"kwadrat": ("14px", "12px", "16px", "14px"), "ostry": ("6px", "6px", "8px", "8px"), "pigulka": ("999px", "999px", "50%", "50%"),
           "miekki": ("18px", "999px", "20px", "50%")}[UK.get("ksztalt", "kwadrat")]
    RAD = {"ostry": "--r-s:8px;--r-m:12px;--r-l:16px;", "okragly": "--r-s:16px;--r-m:28px;--r-l:40px;"}.get(UK.get("rogi"), "")
    vars_ += f":root{{--dk:{nav_bg if ciemne else C.get('dk', '#14151a')};--r-b:{KSZ[0]};--r-b2:{KSZ[1]};--r-ic:{KSZ[2]};--r-go:{KSZ[3]};{RAD}}}"
    css = fonts(C["fd"], C["fb"]) + CSS + CSS_V + vars_
    NAV = C.get("nav") or [("oferty", "Oferty"), ("uslugi", "Usługi"), ("o-nas", "O nas"), ("pytania", "Pytania"), ("kontakt", "Kontakt")]
    NAV = [(f"{B}#{a}", t) for a, t in NAV]
    nm = esc(C["name"])
    LOGO = (f'<img src="{C["logo"]}" alt="{nm}" width="{C.get("logo_w", 120)}" height="{C.get("logo_h", 40)}" data-fb="{nm}"'
            f'{(" style=" + chr(34) + C["logo_css"] + chr(34)) if C.get("logo_css") else ""}>') if C.get("logo") else f'<b class="logo-n">{esc(C.get("logo_txt", C["name"]))}</b>'
    TEL, TEL_H = C.get("tel"), C.get("tel_h")

    def dz(cls, txt=None, krot=False):
        """Przycisk telefonu; firma bez telefonu na stronie -> przycisk do formularza (bez zmyślania numeru)."""
        if TEL:
            return f'<a class="b {cls}" href="tel:{TEL}">{I["phone"]}{"Zadzwoń" if krot else (txt or "Zadzwoń: " + TEL_H)}</a>'
        return f'<a class="b {cls}" href="#formularz">{I["chat"]}Zostaw numer</a>'

    def head(title, desc, path):
        return (f'<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
                f'<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><meta name="theme-color" content="{nav_bg}">'
                f'<link rel="canonical" href="https://flyilo.com/demo/{path}">'
                f'<link rel="preload" href="/demo/fonts/{C["fd"]}-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>'
                f'<style>{css}</style></head><body class="{UK.get("tlo", "")}"><a class="skip" href="#top">Przejdź do treści</a>')

    def top():
        links = "".join(f'<a href="{h}">{t}</a>' for h, t in NAV)
        return (f'<header class="top{" glass" if not ciemne else ""}{" fl" if UK.get("menu") == "plywajace" else ""}"><div class="w"><a class="logo" href="{B}" aria-label="{nm}, strona główna">{LOGO}</a>'
                f'<nav class="nav" aria-label="Menu">{links}</nav>'
                + dz("b-k", krot=True) +
                f'<button class="burger" type="button" aria-label="Otwórz menu" aria-expanded="false" aria-controls="mnav">{I["menu"]}</button></div></header>'
                f'<div class="drawer" id="mnav" role="dialog" aria-label="Menu"><div class="dt"><span class="logo">{LOGO}</span>'
                f'<button class="burger x" type="button" aria-label="Zamknij menu">{I["x"]}</button></div>'
                f'<nav>{links}</nav>' + dz("b-k", f"Zadzwoń {TEL_H}") + '</div>')

    def form(src, msg=""):
        opts = C.get("lead_opts") or ["Chcę sprzedać nieruchomość", "Chcę kupić nieruchomość", "Pytam o ofertę", "Wynajem", "Inna sprawa"]
        lst = ([msg] if msg and msg not in opts else []) + opts
        o = "".join(f'<option{" selected" if x == msg else ""}>{esc(x)}</option>' for x in lst)
        return (f'<form class="f" action="/api/lead" method="post"><input type="hidden" name="slug" value="{SLUG}"><input type="hidden" name="back" value="/s/{SLUG}">'
                f'<input type="hidden" name="source" value="{esc(src)}"><input class="hp" tabindex="-1" autocomplete="off" name="website" aria-hidden="true">'
                f'<label class="fld"><span>W jakiej sprawie</span><select name="message">{o}</select></label>'
                f'<div class="row2"><label class="fld"><span>Imię</span><input name="name" autocomplete="given-name" maxlength="120" placeholder="Anna"></label>'
                f'<label class="fld"><span>Telefon</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="40" placeholder="600 100 200"></label></div>'
                f'<button class="b b-k" type="submit">Proszę o telefon {I["arrow"]}</button></form>'
                f'<p class="rodo">Wysyłając formularz, zgadzasz się na kontakt w sprawie zapytania. Administratorem danych jest {esc(C.get("admin", C["name"]))}, '
                f'szczegóły w <a href="/s/{SLUG}/polityka-prywatnosci">polityce prywatności</a>.</p>')

    def kontakt(src, msg=""):
        biura = C.get("biura") or [(C.get("miasto", "Biuro"), "<br>".join(esc(x) for x in C.get("adres", [])))]
        kb = "".join(f'<div class="card"><span class="ic">{I["pin"]}</span><h3>{esc(n)}</h3><p>{t}</p></div>' for n, t in biura)
        if C.get("mail"):
            kb += f'<div class="card"><span class="ic">{I["mail"]}</span><h3>E-mail</h3><p><a href="mailto:{C["mail"]}">{esc(C["mail"])}</a><br>Odpowiadamy w dni robocze.</p></div>'
        ciem_k = UK.get("kontakt") == "ciemny"
        return ((f'<section class="kd" id="kontakt"><div class="w">' if ciem_k else f'<section class="sec soft" id="kontakt"><div class="w">') + f'<div class="head rv"><span class="lab">Kontakt</span><h2>{C.get("kontakt_h", "Porozmawiajmy o Twojej nieruchomości")}</h2>'
                f'<p>{esc(C.get("kontakt_p", "Zadzwoń albo zostaw numer, oddzwonimy."))}</p></div><div class="kt">'
                f'<div class="kt-l rv">' + (f'<a class="tel" href="tel:{TEL}"><span>{esc(C.get("tel_lab", "Telefon do biura"))}</span><b>{TEL_H}</b></a>' if TEL else "") + f'<div class="of2">{kb}</div></div>'
                f'<div class="fcard rv" id="formularz"><h3>Oddzwonimy</h3><p>Zostaw numer, a powiemy, jak możemy pomóc.</p>{form(src, msg)}</div></div></div></section>')

    def foot():
        kontakty = (f'<li><a href="tel:{TEL}">{TEL_H}</a></li>' if TEL else "") + (f'<li><a href="mailto:{C["mail"]}">{esc(C["mail"])}</a></li>' if C.get("mail") else "")
        return (f'<footer class="foot"><div class="w"><div><span class="fb">{nm}</span><p>{esc(C.get("stopka", ""))}</p></div>'
                f'<div><h4>Strona</h4><ul>{"".join(f"<li><a href=\"{h}\">{t}</a></li>" for h, t in NAV)}</ul></div>'
                f'<div><h4>Kontakt</h4><ul>{kontakty}<li><a href="/s/{SLUG}/polityka-prywatnosci">Polityka prywatności</a></li></ul></div>'
                f'<p class="legal">{esc(C.get("legal", C["name"]))}</p></div></footer>')

    def strona(path, title, desc, body):
        s = head(title, desc, path) + top() + f'<main id="top">{body}</main>' + foot() + JS + "\n</body></html>\n"
        (DEMO / path).write_text(s, encoding="utf-8")
        return s

    def img(src, alt, pri=False, w=800, h=600, lg=False, pg=False):
        return (f'<div class="ph{" lg" if lg else ""}"><img src="{src}" alt="{esc(alt)}" width="{w}" height="{h}"'
                f'{" fetchpriority=" + chr(34) + "high" + chr(34) if pri else " loading=" + chr(34) + "lazy" + chr(34)} decoding="async">'
                f'{"<small class=" + chr(34) + "pg" + chr(34) + ">Zdjęcie poglądowe</small>" if pg else ""}</div>')

    OF = C.get("oferty") or []
    url = lambda o: f"/demo/{key}/oferta-{o['id']}.html"

    def specs(o):
        return '<div class="spec">' + "".join(f'<div><small>{esc(a)}</small><b>{esc(b)}</b></div>' for a, b in (o.get("specs") or [])[:2]) + '</div>'

    def karta(o, lead=False, hid=False):
        ph = img(o["zdjecia"][0], f'{o["title"]}, {o["place"]}', lg=o.get("lg"), pg=o.get("pogladowe")) if o.get("zdjecia") else '<div class="ph"></div>'
        return (f'<a class="oc rv{" lead" if lead else ""}" href="{url(o)}" data-k="{esc(o.get("k", ""))}"{" hidden" if hid else ""}>'
                f'<div style="position:relative">{"<span class=" + chr(34) + "tag" + chr(34) + ">" + esc(o["tag"]) + "</span>" if o.get("tag") else ""}{ph}</div>'
                f'<div class="ob"><h3>{esc(o["title"])}</h3><p class="pl">{I["pin"]}{esc(o["place"])}</p>{specs(o)}'
                f'<div class="of"><p class="pr">{esc(o["price"])}<small>{esc(o.get("note", ""))}</small></p><span class="go">{I["arrow"]}</span></div></div></a>')

    H = C["hero"]
    U = {"hero": "foto" if H.get("foto", True) else "jasny", "oferty": "siatka", "uslugi": "akordeon", "kroki": "karty", "onas": "split",
         "faq": "boczne", "kontakt": "karty", "kolejnosc": ["oferty", "zalety", "uslugi", "kroki", "onas", "faq", "pas"]}
    U.update(C.get("uklad") or {})
    stats = C.get("stats") or []
    o0 = OF[H.get("karta", 0)] if OF else None
    PG = '<small class="pg pgh">Zdjęcie poglądowe</small>'
    cta2 = lambda cls: f'<a class="b {cls}" href="{H.get("cta2_href", "#oferty" if OF else "#kontakt")}">{esc(H.get("cta2", "Zobacz oferty" if OF else "Zostaw numer"))} {I["arrow"]}</a>'
    hst = lambda cls: (f'<div class="{cls}">' + "".join(f'<div><b>{esc(a)}</b><span>{esc(b)}</span></div>' for a, b in stats[:3]) + '</div>') if stats else ""
    himg = lambda w=1600, h=1000: f'<img src="{H["img"]}" alt="{esc(H["alt"])}" width="{w}" height="{h}" fetchpriority="high" decoding="async">'

    def hcard():
        if o0 and o0.get("zdjecia"):
            return (f'<a class="hcard" href="{url(o0)}"><div class="ph"><img src="{o0["zdjecia"][0]}" alt="" width="220" height="220" loading="lazy" decoding="async"></div>'
                    f'<div><b>{esc(o0["title"])}</b><span>{esc(o0["price"])}, {esc(o0["place"])}</span><em>Zobacz ofertę {I["arrow"]}</em></div></a>')
        if H.get("karta_txt"):
            return f'<a class="hcard" href="#kontakt"><div style="padding:8px 4px"><b>{esc(H["karta_txt"][0])}</b><span>{esc(H["karta_txt"][1])}</span><em>Zadzwoń {I["arrow"]}</em></div></a>'
        return ""

    tekst = lambda: f'<span class="lab">{esc(H["lab"])}</span><h1>{H["h1"]}</h1><p>{esc(H["p"])}</p>'
    hv = U["hero"]
    if hv == "foto":
        hero = (f'<section class="hero"><div class="hf">{himg()}' + (PG if H.get("pogladowe") else "")
                + f'<div class="w"><div class="ht">{tekst()}<div class="cta">' + dz("b-k") + cta2("b-g") + '</div>' + hst("hst") + f'</div>{hcard()}</div></div></section>')
    elif hv in ("split", "split-jasny"):
        ciem = hv == "split"
        hero = (f'<section class="hs{" hs-d" if ciem else ""}"><div class="hs-g"><div class="hs-t ht">{tekst()}<div class="cta">' + dz("b-k") + cta2("b-g" if ciem else "b-o") + '</div>'
                + hst("stats") + f'</div><div class="hs-ph ph">{himg(1000, 1200)}' + (PG if H.get("pogladowe") else "") + f'{hcard()}</div></div></section>')
    elif hv in ("centrum", "szukaj"):
        sz = ""
        if hv == "szukaj" and C.get("tabs"):
            opt = "".join(f'<option value="{esc(k)}">{esc(t)}</option>' for k, t in C["tabs"])
            sz = (f'<form class="szuk" action="/demo/{key}/oferty.html" method="get" role="search"><label class="fld"><span>Czego szukasz?</span><select name="k">{opt}</select></label>'
                  f'<button class="b b-k" type="submit">{I["search"]}Pokaż oferty</button></form>')
        chips = ""
        if hv == "centrum" and C.get("tabs") and len(OF) > C.get("oferty_max", 12):
            chips = '<div class="chips">' + "".join(f'<a href="/demo/{key}/oferty.html?k={esc(k)}">{esc(t)}</a>' for k, t in C["tabs"][1:9]) + '</div>'
        hero = (f'<section class="hero hc"><div class="hf">{himg()}' + (PG if H.get("pogladowe") else "")
                + f'<div class="w"><div class="ht">{tekst()}' + (sz or ('<div class="cta">' + dz("b-k") + cta2("b-g") + '</div>')) + chips + hst("hst") + '</div></div></div></section>')
    elif hv == "plakat":
        hero = (f'<section class="hpl"><div class="w"><span class="lab">{esc(H["lab"])}</span><h1>{H["h1"]}</h1><div class="hpl-r"><div class="ht"><p>{esc(H["p"])}</p>'
                f'<div class="cta">' + dz("b-k") + cta2("b-o") + '</div></div>' + hst("stats") + '</div>'
                f'<div class="hpl-ph ph">{himg(1600, 640)}' + (PG if H.get("pogladowe") else "") + f'{hcard()}</div></div></section>')
    elif hv == "mozaika":
        fot = [(H["img"], H.get("pogladowe"))] + [(o["zdjecia"][0], o.get("pogladowe")) for o in OF[:2] if o.get("zdjecia")]
        moz = "".join(f'<div class="ph m{i}"><img src="{p}" alt="" width="{900 if i == 0 else 600}" height="{1100 if i == 0 else 500}"'
                      + (' fetchpriority="high"' if i == 0 else ' loading="lazy"') + f' decoding="async">' + ('<small class="pg">Zdjęcie poglądowe</small>' if pg else "") + '</div>'
                      for i, (p, pg) in enumerate(fot))
        hero = (f'<section class="hmz"><div class="w"><div class="ht">{tekst()}<div class="cta">' + dz("b-k") + cta2("b-o") + '</div>' + hst("stats") + '</div>'
                f'<div class="moz n{len(fot)}">{moz}</div></div></section>')
    elif hv == "pasek":
        hero = (f'<section class="hpa"><div class="hpa-ph ph">{himg(1600, 800)}' + (PG if H.get("pogladowe") else "") + '</div>'
                f'<div class="w"><div class="hpa-c"><div class="ht">{tekst()}<div class="cta">' + dz("b-k") + cta2("b-o") + '</div></div>' + hst("hpa-s") + '</div></div></section>')
    else:  # jasny: bez dobrego zdjęcia, karta oferty obok
        pk = ""
        if o0:
            pk = (f'<a class="peek" href="{url(o0)}"><div class="ph"><span class="tag">{esc(H.get("peek_tag", "Najnowsza oferta"))}</span>'
                  f'<img src="{H.get("img") or o0["zdjecia"][0]}" alt="{esc(o0["title"])}" width="900" height="740" fetchpriority="high" decoding="async"></div>'
                  f'<div class="pb"><h3>{esc(o0["title"])}</h3><div class="row"><div><p class="pr">{esc(o0["price"])}</p>'
                  f'<p style="color:var(--ink-3);font-size:15px;margin-top:6px">{esc(o0["place"])}</p></div><span class="go">{I["arrow"]}</span></div></div></a>')
        hero = (f'<section class="hero2"><div class="w"><div class="ht">{tekst()}<div class="cta">' + dz("b-k") + f'<a class="b b-o" href="#oferty">Zobacz oferty {I["arrow"]}</a></div>'
                + hst("stats") + f'</div><div>{pk}</div></div></section>')

    def k_rzad(o):
        ph = img(o["zdjecia"][0], f'{o["title"]}, {o["place"]}', lg=o.get("lg"), pg=o.get("pogladowe")) if o.get("zdjecia") else '<div class="ph"></div>'
        sp = "".join(f'<span><small>{esc(a)}</small>{esc(b)}</span>' for a, b in (o.get("specs") or [])[:3])
        return (f'<a class="or rv" href="{url(o)}" data-k="{esc(o.get("k", ""))}">{ph}<div class="or-t">'
                + (f'<span class="otag">{esc(o["tag"])}</span>' if o.get("tag") else "") + f'<h3>{esc(o["title"])}</h3><p class="pl">{I["pin"]}{esc(o["place"])}</p><div class="or-s">{sp}</div></div>'
                f'<div class="or-p"><p class="pr">{esc(o["price"])}<small>{esc(o.get("note", ""))}</small></p><span class="go">{I["arrow"]}</span></div></a>')

    def k_duza(o):
        ph = img(o["zdjecia"][0], f'{o["title"]}, {o["place"]}', w=900, h=700, lg=o.get("lg"), pg=o.get("pogladowe")) if o.get("zdjecia") else '<div class="ph"></div>'
        sp = " · ".join(esc(b) for a, b in (o.get("specs") or [])[:2])
        return (f'<a class="od2 rv" href="{url(o)}" data-k="{esc(o.get("k", ""))}">{ph}' + (f'<span class="tag">{esc(o["tag"])}</span>' if o.get("tag") else "")
                + f'<div class="od2-t"><div><h3>{esc(o["title"])}</h3><p>{esc(o["place"])}{(" · " + sp) if sp else ""}</p></div><p class="pr">{esc(o["price"])}</p></div></a>')

    def lista_ofert(lst, wariant, home=True):
        if wariant == "rzedy":
            return '<div class="ofs ofr">' + "".join(k_rzad(o) for o in lst) + '</div>'
        if wariant == "duze":
            return '<div class="ofs ofd">' + "".join(k_duza(o) for o in lst) + '</div>'
        if wariant == "przewijane" and home:
            return ('<div class="ofp-w"><div class="ofs ofp">' + "".join(karta(o) for o in lst) + '</div>'
                    f'<div class="ofp-n"><button type="button" class="pv" aria-label="Poprzednie oferty">{I["arrow"]}</button><button type="button" class="nx" aria-label="Następne oferty">{I["arrow"]}</button></div></div>')
        return None

    S = {}
    if OF:
        pokaz = C.get("oferty_max", 12)
        n = len(OF)
        lead = C.get("lead", True)
        tabs = ""
        if C.get("tabs") and C.get("tabs_home"):
            tabs = '<div class="tabs rv" role="group" aria-label="Filtr ofert">' + "".join(
                f'<button type="button" data-k="{esc(k)}" aria-pressed="{"true" if i == 0 else "false"}">{esc(t)}</button>' for i, (k, t) in enumerate(C["tabs"])) + '</div>'
        kol = C.get("oferty_kol", 4 if n >= 4 else (2 if n == 1 else 3))
        more = (f'<div class="more"><a class="b b-o" href="/demo/{key}/oferty.html">Wszystkie oferty ({n}) {I["arrow"]}</a></div>' if n > pokaz else "")
        siatka = lista_ofert(OF[:pokaz], U["oferty"]) or f'<div class="ofs" style="--ofk:{kol}">{"".join(karta(o, lead and i == 0 and not tabs) for i, o in enumerate(OF[:pokaz]))}</div>'
        S["oferty"] = lambda sf: (f'<section class="sec{sf}" id="oferty"><div class="w"><div class="oh"><div class="head rv"><span class="lab">{esc(odm(n, f"{n} oferta", f"{n} oferty", f"{n} ofert"))}</span>'
                                  f'<h2>{esc(C.get("oferty_h", "Aktualne oferty"))}</h2><p>{esc(C.get("oferty_p", "Zadzwoń, aby umówić oglądanie albo zapytać o szczegóły."))}</p></div>'
                                  + dz("b-o rv", "Zapytaj o ofertę") + f'</div>{tabs}{siatka}{more}</div></section>')
    if C.get("zalety"):
        z = C["zalety"]
        S["zalety"] = lambda sf: (f'<section class="sec{sf}" id="zalety"><div class="w"><div class="head c rv"><span class="lab">{esc(C.get("zalety_lab", "Dlaczego my"))}</span><h2>{esc(C.get("zalety_h", "Dlaczego warto z nami"))}</h2>'
                                  + (f'<p>{esc(C["zalety_p"])}</p>' if C.get("zalety_p") else "") + f'</div><div class="g{4 if len(z) >= 4 else 3}">'
                                  + "".join(f'<article class="card rv{" wyr" if j == 0 and UK.get("wyroznij") else ""}"' + (f' data-wyr="{esc(UK["wyroznij"])}"' if j == 0 and UK.get("wyroznij") else "")
                                            + f'><span class="ic">{I[ic]}</span><h3>{esc(t)}</h3><p>{esc(d)}</p>'
                                            + (f'<b class="num">{esc(num)}</b><small>{esc(pod)}</small>' if num else "") + '</article>' for j, (ic, t, d, num, pod) in enumerate(z))
                                  + '</div></div></section>')
    if C.get("uslugi"):
        us = C["uslugi"]
        uh = lambda: f'<span class="lab">Usługi</span><h2>{esc(C.get("uslugi_h", "W czym pomagamy"))}</h2>' + (f'<p>{esc(C["uslugi_p"])}</p>' if C.get("uslugi_p") else "")
        if U["uslugi"] == "kafle":
            S["uslugi"] = lambda sf: (f'<section class="sec{sf}" id="uslugi"><div class="w"><div class="bento">'
                                      f'<div class="bt-a rv">{uh()}<div class="cta">' + dz("b-w") + '</div></div>'
                                      + "".join(f'<article class="card rv"><span class="ic">{I[ic]}</span><h3>{esc(t)}</h3><p>{esc(d)}</p></article>' for ic, t, d in us)
                                      + (f'<div class="bt-ph rv">{img(C["uslugi_img"], C.get("uslugi_alt", "Nieruchomość"), w=900, h=700, pg=C.get("uslugi_pg"))}</div>' if C.get("uslugi_img") else "")
                                      + '</div></div></section>')
        elif U["uslugi"] == "lista":
            S["uslugi"] = lambda sf: (f'<section class="sec{sf}" id="uslugi"><div class="w ul2"><div class="head rv">{uh()}'
                                      + (f'{img(C["uslugi_img"], C.get("uslugi_alt", "Nieruchomość"), w=900, h=700, pg=C.get("uslugi_pg"))}' if C.get("uslugi_img") else "")
                                      + '</div><ol class="ulr">' + "".join(f'<li class="rv"><span class="n">{i + 1:02d}</span><div><h3>{esc(t)}</h3><p>{esc(d)}</p></div><span class="ia">{I[ic]}</span></li>' for i, (ic, t, d) in enumerate(us))
                                      + '</ol></div></section>')
        else:
            S["uslugi"] = lambda sf: (f'<section class="sec{sf}" id="uslugi"><div class="w split">{img(C["uslugi_img"], C.get("uslugi_alt", "Nieruchomość"), w=900, h=1100, pg=C.get("uslugi_pg"))}'
                                      f'<div class="rt rv"><span class="lab">Usługi</span><h2>{esc(C.get("uslugi_h", "W czym pomagamy"))}</h2><p style="color:var(--ink-3);font-size:18px">{esc(C.get("uslugi_p", ""))}</p><div class="acc">'
                                      + "".join(f'<details{" open" if i == 0 else ""}><summary><span class="si">{I[ic]}</span>{esc(t)}<i aria-hidden="true">{I["plus"]}</i></summary><p>{esc(d)}</p></details>'
                                                for i, (ic, t, d) in enumerate(us))
                                      + '</div></div></div></section>')
    if C.get("kroki"):
        k = C["kroki"]
        kh = lambda: f'<span class="lab">Jak pracujemy</span><h2>{esc(C.get("kroki_h", "Od pierwszej rozmowy do aktu notarialnego"))}</h2>'
        if U["kroki"] == "os":
            S["kroki"] = lambda sf: (f'<section class="sec{sf}"><div class="w"><div class="head c rv">{kh()}</div><ol class="os" style="--stk:{min(len(k), 4)}">'
                                     + "".join(f'<li class="rv"><span class="dot">{i + 1}</span><h3>{esc(t)}</h3><p>{esc(d)}</p></li>' for i, (t, d) in enumerate(k)) + '</ol></div></section>')
        elif U["kroki"] == "pion":
            S["kroki"] = lambda sf: (f'<section class="sec{sf}"><div class="w pion"><div class="head rv">{kh()}' + dz("b-k") + '</div><ol>'
                                     + "".join(f'<li class="rv"><b>{i + 1:02d}</b><div><h3>{esc(t)}</h3><p>{esc(d)}</p></div></li>' for i, (t, d) in enumerate(k)) + '</ol></div></section>')
        else:
            S["kroki"] = lambda sf: (f'<section class="sec{sf}"><div class="w"><div class="head rv">{kh()}</div>'
                                     f'<div class="steps" style="--stk:{min(len(k), 4)}">' + "".join(f'<div class="step rv"><b>{i + 1:02d}</b><h3>{esc(t)}</h3><p>{esc(d)}</p></div>' for i, (t, d) in enumerate(k))
                                     + '</div></div></section>')
    A = C.get("about")
    if A:
        ppl = ""
        if A.get("ppl"):
            ppl = '<div class="ppl">' + "".join(f'<div class="pp"><b>{esc(n)}</b><span>{esc(r)}</span>' + (f'<a href="tel:{t}">{I["phone"]}{esc(th)}</a>' if t else "") + '</div>' for n, r, t, th in A["ppl"]) + '</div>'
        if U["onas"] == "cytat":
            S["onas"] = lambda sf: (f'<section class="sec{sf}" id="o-nas"><div class="w"><div class="cyt rv"><div class="cyt-t"><span class="lab">O nas</span><h2>{esc(A["h"])}</h2>'
                                    f'<blockquote>{esc(A["ps"][0])}</blockquote>' + "".join(f'<p>{esc(p)}</p>' for p in A["ps"][1:]) + ppl + '</div>'
                                    f'{img(A["img"], A.get("alt", "Biuro"), w=900, h=1035, pg=A.get("pg"))}</div></div></section>')
        else:
            S["onas"] = lambda sf: (f'<section class="sec{sf}" id="o-nas"><div class="w about">{img(A["img"], A.get("alt", "Biuro"), w=900, h=1035, pg=A.get("pg"))}'
                                    f'<div class="rt rv"><span class="lab">O nas</span><h2>{esc(A["h"])}</h2>' + "".join(f'<p>{esc(p)}</p>' for p in A["ps"]) + ppl + '</div></div></section>')
    if C.get("faq"):
        fq = "".join(f'<details{" open" if i == 0 else ""}><summary>{esc(q)}<i aria-hidden="true">{I["plus"]}</i></summary><p>{esc(a)}</p></details>' for i, (q, a) in enumerate(C["faq"]))
        fp = f'<p>Nie ma tu Twojego pytania? {"Zadzwoń, odpowiemy od razu." if TEL else "Zostaw numer, oddzwonimy."}</p>'
        if U["faq"] == "srodek":
            S["faq"] = lambda sf: (f'<section class="sec{sf}" id="pytania"><div class="w"><div class="head c rv"><span class="lab">Pytania</span><h2>{esc(C.get("faq_h", "Częste pytania"))}</h2>{fp}</div>'
                                   f'<div class="fl fl-c rv">{fq}</div></div></section>')
        else:
            S["faq"] = lambda sf: (f'<section class="sec{sf}" id="pytania"><div class="w faq"><div class="head rv"><span class="lab">Pytania</span><h2>{esc(C.get("faq_h", "Częste pytania"))}</h2>'
                                   + fp + dz("b-k", krot=True) + f'</div><div class="fl rv">{fq}</div></div></section>')
    if C.get("band"):
        bd = C["band"]
        S["pas"] = lambda sf: (f'<div class="bandw"><section class="band rv" id="skup"><img src="{bd["img"]}" alt="" width="1600" height="800" loading="lazy" decoding="async"><div class="w"><div><h2>{esc(bd["h"])}</h2><p>{esc(bd["p"])}</p></div>'
                               f'<div class="cta">' + (f'<a class="b b-w" href="tel:{TEL}">{I["phone"]}{TEL_H}</a>' if TEL else "") + f'<a class="b {"b-g" if TEL else "b-w"}" href="#formularz">Zostaw numer {I["arrow"]}</a></div></div>'
                               + ('<small class="pg pgh" style="top:auto;bottom:14px">Zdjęcie poglądowe</small>' if bd.get("pg") else "") + '</section></div>')
    body = hero
    i = 0
    for nazwa in U["kolejnosc"]:
        if nazwa in S:
            if nazwa == "pas":
                body += S["pas"]("")
                continue
            body += S[nazwa](" soft" if i % 2 == 0 else "")
            i += 1
    body += kontakt(f"demo-{key}")
    s = strona(f"{key}.html", C["title"], C["desc"], body)
    plik = [DEMO / f"{key}.html"]

    # lista wszystkich ofert
    if OF and len(OF) > C.get("oferty_max", 12):
        tabs = ""
        if C.get("tabs"):
            tabs = '<div class="tabs" role="group" aria-label="Filtr ofert">' + "".join(
                f'<button type="button" data-k="{esc(k)}" aria-pressed="{"true" if i == 0 else "false"}">{esc(t)}</button>' for i, (k, t) in enumerate(C["tabs"])) + '</div>'
        lst = (f'<div class="w"><nav class="crumbs" aria-label="Ścieżka"><a href="{B}">Strona główna</a><span>/</span><span>Oferty</span></nav>'
               f'<div class="head"><h1 style="font-size:clamp(36px,4.6vw,60px)">Wszystkie oferty</h1><p>{esc(odm(len(OF), "1 oferta", f"{len(OF)} oferty", f"{len(OF)} ofert"))} w naszym biurze.</p></div>{tabs}'
               + ((lista_ofert(OF, U["oferty"], home=False) or "").replace(" rv", "") or f'<div class="ofs" style="--ofk:4">{"".join(karta(o).replace(" rv", "") for o in OF)}</div>')
               + '<div style="height:var(--sec)"></div></div>' + kontakt(f"demo-{key}-oferty"))
        strona(f"{key}/oferty.html", f"Oferty - {C['name']}", f"Wszystkie oferty biura {C['name']}.", lst)
        plik.append(SUB / "oferty.html")

    for o in OF:
        z = o.get("zdjecia") or []
        gal = '<div class="gal">' + "".join(img(p, f'{o["title"]}, zdjęcie {i + 1}', pri=(i == 0), w=1200, h=800, lg=o.get("lg"), pg=o.get("pogladowe")) for i, p in enumerate(z[:9])) + '</div>'
        dl = [("Rodzaj", o["tag"])] if o.get("tag") else []
        dl += [("Miejsce", o["place"])] + list(o.get("dl") or o.get("specs") or [])
        opis = o.get("desc") or [f'{o["title"]}, {o["place"]}. Pełny opis i wszystkie zdjęcia przekażemy telefonicznie. Chętnie pokażemy nieruchomość na miejscu.']
        pod = (f'<div class="w"><nav class="crumbs" aria-label="Ścieżka"><a href="{B}">Strona główna</a><span>/</span><a href="{B}#oferty">Oferty</a><span>/</span><span>{esc(o["title"])}</span></nav>'
               f'<div class="oferta"><div>{gal}<div class="otx"><h1>{esc(o["title"])}</h1><p class="pl">{I["pin"]}{esc(o["place"])}</p>'
               + "".join(f'<p>{esc(p)}</p>' for p in opis)
               + (f'<p class="lic">{esc(C["lic"])}</p>' if C.get("lic") else "") + '</div></div>'
               f'<aside class="fx"><div class="fcard"><p class="pr">{esc(o["price"])}<small>{esc(o.get("note", ""))}</small></p>'
               f'<dl>{"".join(f"<dt>{esc(a)}</dt><dd>{esc(b)}</dd>" for a, b in dl)}</dl>'
               + dz("b-k") + '<a class="b b-o" href="#formularz">Poproś o telefon</a></div></aside></div></div>'
               + kontakt(f'demo-{key}-oferta-{o["id"]}', f'Oferta: {o["title"]}'))
        strona(f'{key}/oferta-{o["id"]}.html', f'{o["title"]} - {o["price"]} - {C["name"]}', f'{o["title"]}, {o["place"]}. {C["name"]}' + (f', tel. {TEL_H}.' if TEL else "."), pod)
        plik.append(SUB / f'oferta-{o["id"]}.html')

    for f in plik:
        t = f.read_text()
        zew = re.findall(r'<a [^>]*href="(https?://[^"]+)"', t)
        assert not zew, f"linki zewnętrzne {f}: {zew[:3]}"
        assert "—" not in t and "–" not in t, f"długi myślnik {f}"
    print(key, "ok", len(s), "podstron:", len(plik) - 1)
    runpy.run_path(str(WSP / "lcp.py"))
    runpy.run_path(str(WSP / "zamow.py"))

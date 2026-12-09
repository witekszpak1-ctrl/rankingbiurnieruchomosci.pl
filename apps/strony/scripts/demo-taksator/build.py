#!/usr/bin/env python3
"""Demo TAKSATOR Tarnobrzeg (styl 9, zrobiony skillem Hallmark na polecenie Witka 9.12.2026).

Hallmark: motyw Grid (szwajcarski plakat), wybór ręczny (skrypty Hallmark są w chmurze zablokowane).
Paleta: Gesso (papier) / Petrol (pole) z palet Witka + czerwień z logo TAKSATOR (znacznik, jedno czerwone pole).
Kształt: Index-First (strona słów i faktów: biuro wycen nie ma dobrych zdjęć poza ofertami).
Podpis strony: nagłówek przechodzący na pole petrol z rokiem 1995 (overprint).

Źródła treści: strona agencja-taksator.pl (oferty.php, realizacje, kontakt) i analiza flyilo.
Zdjęcia ofert: kopie na naszym serwerze (akcja flyilo-stan kopiuj, nazwa = sha1 adresu), w kolorze.

Wynik: public/demo/taksator.html + public/demo/taksator/oferta-<id>.html
"""
import hashlib, html, json, pathlib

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
KOP = {}
try:
    KOP = json.loads((ROOT / "zdjecia.json").read_text(encoding="utf-8"))
except FileNotFoundError:
    pass


def esc(s):
    return html.escape(str(s), quote=True)


def foto(url):
    """Ścieżka kopii na naszym serwerze (lib/zdjecia.ts copyOne: sha1 adresu, rozszerzenie z typu pliku)."""
    if url in KOP:
        return KOP[url]
    h = hashlib.sha1(url.encode()).hexdigest()[:20]
    return f"/api/zdjecia/{SLUG}/{h}.jpg"


for o in OF:
    o["zdjecia"] = [p for p in (KOP.get(u, foto(u)) if KOP else foto(u) for u in o["zdjecia_src"]) if p]

FONTS = "/demo/fonts/"
LAT = ("U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD")
LATX = ("U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF")


def ff(name, file):
    return "".join(
        f'@font-face{{font-family:"{name}";src:url({FONTS}{file}-{sub}-wght-normal.woff2) format("woff2");font-weight:100 900;font-display:swap;unicode-range:{rng}}}'
        for sub, rng in (("latin-ext", LATX), ("latin", LAT)))


CSS = """/* Hallmark v2.0.0 | theme: grid (deal: manual, skrypty zablokowane) | genre: editorial | shape: index-first | job: hire (zadzwoń, zamów wycenę) | hero: overprint sheet, nagłówek przechodzi na pole petrol | nav: edge-aligned, znak firmy i jedno działanie | footer: mast | signature: rok 1995 na polu petrol, nagłówek zmienia kolor na krawędzi pola | palette: Gesso / Petrol (Witek) + czerwień z logo TAKSATOR jako znacznik */
/* critique: strona słów i faktów, bo stara strona ma tylko miniatury; oferty to prawdziwy indeks z cenami; jedno czerwone pole niesie wybór celu wyceny; zero wymyślonych liczb */
/* waive: belka i panel flyilo (gradient granat-fiolet) to element platformy dokładany przez zamow.py, nie część strony biura */
/* waive: zdjęcia ofert w kolorze (motyw chce duotonu) - to prawdziwe zdjęcia nieruchomości klienta, kupujący musi widzieć kolor */
""" + ff("RCB", "radio-canada-big") + ff("RC", "radio-canada") + """
:root{
  --color-paper:#f5f2eb;--color-paper-2:#ebe6db;--color-paper-3:#ded8cb;
  --color-ink:#132229;--color-ink-2:#2a3b43;--color-muted:#56656c;--color-rule:#d5cfc2;
  --color-field:#0d4e5b;--color-field-2:#0a3f4a;--color-field-ink:#f5f2eb;--color-field-muted:#a9c4c9;
  --color-mark:#c8161d;--color-mark-2:#a91118;--color-mark-ink:#f5f2eb;
  --color-focus:#0d4e5b;
  --font-display:"RCB",ui-sans-serif,system-ui,sans-serif;--font-body:"RC",ui-sans-serif,system-ui,sans-serif;
  --container:1440px;--gutter:64px;--gap:32px;
  --text-poster:clamp(3rem,9.2vw,9.25rem);--text-display:clamp(2.6rem,5.4vw,5.25rem);--text-section:clamp(2.1rem,3.7vw,3.3rem);
  --text-title:clamp(1.25rem,1.7vw,1.6rem);--text-lead:clamp(1.12rem,1.45vw,1.32rem);--text-md:1.0625rem;--text-sm:.9375rem;
  --s-sm:8px;--s-md:16px;--s-lg:24px;--s-xl:40px;--s-2xl:64px;--gap-s:112px;--gap-m:144px;
  --dur:.18s;--ease:cubic-bezier(.2,.7,.2,1);
}
*,*::before,*::after{box-sizing:border-box}
html,body{overflow-x:clip}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--color-paper);color:var(--color-ink);font:400 var(--text-md)/1.55 var(--font-body);-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%;height:auto}
a{color:inherit}
h1,h2,h3{font-family:var(--font-display);font-weight:700;letter-spacing:-.035em;line-height:1;margin:0;text-align:start;overflow-wrap:break-word;min-width:0}
h2{font-size:var(--text-section)}
h3{font-size:var(--text-title);letter-spacing:-.02em;line-height:1.15}
p{margin:0}
::selection{background:var(--color-mark);color:var(--color-mark-ink)}
:focus-visible{outline:2px solid var(--color-focus);outline-offset:3px}
.skip{position:absolute;left:-9999px}.skip:focus-visible{left:16px;top:12px;z-index:99;background:var(--color-ink);color:var(--color-paper);padding:10px 14px}
.c{width:100%;max-width:var(--container);margin-inline:auto;padding-inline:var(--gutter)}
.g12{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gap)}
.lead{font-size:var(--text-lead);line-height:1.45;color:var(--color-ink-2)}
.muted{color:var(--color-muted)}
small,.lbl{font-size:var(--text-sm);font-weight:500;color:var(--color-muted)}
/* przyciski: blok tuszu, tekst z podkreśleniem */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:0 24px;border:0;border-radius:0;background:var(--color-ink);color:var(--color-paper);font:500 1rem/1 var(--font-body);text-decoration:none;cursor:pointer;transition:background-color var(--dur) var(--ease)}
.btn:hover{background:var(--color-ink-2)}
.btn:active{background:var(--color-ink)}
.btn svg{width:18px;height:18px;flex:none}
.tl{color:currentColor;font-weight:500;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.32em;transition:color var(--dur) var(--ease)}
.tl:hover{color:var(--color-mark)}
.field{background:var(--color-field);color:var(--color-field-ink);--color-focus:var(--color-field-ink)}
.field .muted,.field small,.field .lbl{color:var(--color-field-muted)}
.field--mark{background:var(--color-mark);color:var(--color-mark-ink);--color-focus:var(--color-ink)}
.field--mark .tl:hover{color:var(--color-ink)}
/* znak firmy: nazwa w dwóch wierszach obok czerwonego kwadratu (jak dach w ich logo) */
.wm{display:inline-grid;grid-template-columns:auto auto;column-gap:10px;align-items:center;font:700 1.12rem/.95 var(--font-display);letter-spacing:-.02em;text-decoration:none;color:var(--color-ink)}
.wm::before{content:"";grid-row:span 2;width:2.05em;aspect-ratio:1;background:var(--color-mark)}
.wm span:last-child{font-weight:400;font-size:.82em;letter-spacing:0}
/* nawigacja */
.nav{position:sticky;top:0;z-index:40;background:var(--color-paper)}
.nav .c{display:flex;align-items:center;justify-content:space-between;gap:24px;min-height:76px}
.nav ul{display:flex;gap:28px;list-style:none;margin:0 0 0 auto;padding:0}
.nav ul a{font-weight:500;text-decoration:none;color:var(--color-ink-2);transition:color var(--dur) var(--ease)}
.nav ul a:hover{color:var(--color-mark)}
.nav .btn{min-height:44px;padding:0 18px}
.burger{display:none;width:48px;height:48px;border:0;background:var(--color-paper-2);color:var(--color-ink);cursor:pointer;align-items:center;justify-content:center}
.burger svg{width:22px;height:22px}
.drawer{position:fixed;inset:0;z-index:60;background:var(--color-paper);display:flex;flex-direction:column;padding:16px 24px 32px;visibility:hidden;opacity:0;transition:opacity var(--dur) var(--ease),visibility 0s linear var(--dur)}
.drawer.on{visibility:visible;opacity:1;transition:opacity var(--dur) var(--ease)}
.drawer .top{display:flex;justify-content:space-between;align-items:center;min-height:60px}
.drawer nav{display:flex;flex-direction:column;margin-top:32px}
.drawer nav a{font:700 2.1rem/1.15 var(--font-display);letter-spacing:-.03em;text-decoration:none;padding:10px 0}
.drawer nav a:hover{color:var(--color-mark)}
.drawer .btn{margin-top:auto;width:100%}
/* nagłówek strony: nagłówek przechodzi na pole petrol */
.hero{position:relative;overflow:clip}
.hero .c{position:relative;min-height:calc(100svh - 160px);max-height:900px;display:grid;grid-template-rows:1fr auto;padding-top:72px;padding-bottom:64px}
.hero-f{position:absolute;top:0;bottom:0;left:calc(var(--gutter) + 6 * (100% - 2 * var(--gutter) + var(--gap)) / 12);right:-2000px;background:var(--color-field)}
.ht{position:relative;align-self:center}
.ht h1{font-size:var(--text-poster);letter-spacing:-.045em;line-height:.9;position:relative}
.ht h1 .ov{position:absolute;inset:0;color:var(--color-field-ink);clip-path:inset(-.2em -.1em -.3em calc(6 * (100% + var(--gap)) / 12));pointer-events:none}
.hb{position:relative;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gap);align-items:end}
.hb .txt{grid-column:1/6}
.hb .txt .lead{max-width:30ch}
.acts{display:flex;flex-wrap:wrap;align-items:center;gap:16px 28px;margin-top:28px}
.hb .fig{grid-column:7/13;color:var(--color-field-ink);padding-left:var(--gap)}
.fig b{display:block;font:700 clamp(4.5rem,9vw,8.5rem)/.85 var(--font-display);letter-spacing:-.05em}
.fig span{display:block;margin-top:14px;font-weight:500;color:var(--color-field-muted);max-width:28ch}
/* sekcje */
.sec{padding-block:var(--gap-m)}
.sec-s{padding-block:var(--gap-s)}
.band{background:var(--color-paper-2)}
.hd{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gap);align-items:end;margin-bottom:var(--s-2xl)}
.hd h2{grid-column:1/7}
.hd p{grid-column:8/13}
/* indeks ofert */
.ix{list-style:none;margin:0;padding:0}
.ix li+li{border-top:1px solid var(--color-rule)}
.ix a{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gap);align-items:center;padding:22px 0;text-decoration:none;color:var(--color-ink)}
.ix .ph{grid-column:1/3;aspect-ratio:4/3;background:var(--color-paper-3);overflow:hidden;position:relative}
.ix .ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform var(--dur) var(--ease)}
.ix .t{grid-column:3/8}
.ix .t h3{transition:color var(--dur) var(--ease)}
.ix .t p{margin-top:6px;color:var(--color-muted)}
.ix .k{grid-column:8/10;color:var(--color-ink-2)}
.ix .k small{display:block}
.ix .p{grid-column:10/13;justify-self:end;text-align:right;font:700 var(--text-title)/1.1 var(--font-display);letter-spacing:-.02em}
.ix .p small{display:block;font-family:var(--font-body);letter-spacing:0;margin-top:4px}
.ix .ph-logo{background:var(--color-paper)}
.ix .ph-logo img{object-fit:contain;padding:10%}
.ix a:hover h3{color:var(--color-mark)}
.ix a:hover .ph img{transform:scale(1.03)}
.ix li.lead-row a{padding:28px 0 32px}
.ix li.lead-row .ph{grid-column:1/6;aspect-ratio:3/2}
.ix li.lead-row .t{grid-column:6/13;align-self:start}
.ix li.lead-row .t h3{font-size:var(--text-section);letter-spacing:-.035em;line-height:1}
.ix li.lead-row .k{grid-column:6/9;align-self:end;grid-row:2;display:flex;gap:40px}
.ix li.lead-row .p{grid-column:10/13;grid-row:2;align-self:end;font-size:clamp(1.8rem,2.6vw,2.4rem)}
.ix li.lead-row .tag{margin-bottom:14px}
.tag{display:inline-block;font-size:var(--text-sm);font-weight:500;color:var(--color-mark);margin-bottom:8px}
/* pole z wyborem: po co wycena */
.wy .c{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gap);row-gap:48px}
.wy h2{grid-column:1/6}
.wy .intro{grid-column:1/6;margin-top:18px;max-width:34ch}
.cel{grid-column:1/13;display:flex;flex-wrap:wrap;gap:6px 22px}
.cel button{border:0;background:none;padding:6px 0;color:var(--color-mark-ink);font:700 clamp(1.5rem,2.6vw,2.4rem)/1.05 var(--font-display);letter-spacing:-.03em;cursor:pointer;opacity:.62;transition:opacity var(--dur) var(--ease),color var(--dur) var(--ease)}
.cel button:hover{opacity:1}
.cel button[aria-pressed=true]{opacity:1;color:var(--color-ink)}
.wyn{grid-column:1/13;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gap);align-items:end}
.wyn b{grid-column:1/9;font:700 clamp(3rem,8vw,7.5rem)/.9 var(--font-display);letter-spacing:-.05em}
.wyn div{grid-column:9/13}
.wyn p{font-size:var(--text-lead);line-height:1.4}
.wyn .btn{margin-top:24px}
/* usługi: wiersze */
.us .c{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gap)}
.us .hb2{grid-column:1/5}
.us .hb2 p{margin-top:20px}
.rows{grid-column:6/13;list-style:none;margin:0;padding:0}
.rows li{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:var(--gap);padding:26px 0}
.rows li+li{border-top:1px solid var(--color-rule)}
.rows p{color:var(--color-ink-2)}
/* zdanie */
.st .c{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gap)}
.st blockquote{grid-column:4/13;margin:0;font:700 var(--text-display)/1 var(--font-display);letter-spacing:-.04em}
.st blockquote em{font-style:normal;color:var(--color-mark)}
.kl{grid-column:4/13;margin-top:40px;display:flex;flex-wrap:wrap;gap:10px 28px;list-style:none;padding:0}
.kl li{font-weight:500;color:var(--color-ink-2)}
.st .note{grid-column:4/11;margin-top:28px;color:var(--color-muted)}
/* pytania */
.fq .c{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gap)}
.fq h2{grid-column:1/5}
.fq .list{grid-column:6/13}
details+details{border-top:1px solid var(--color-rule)}
summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;gap:24px;padding:24px 0;font:700 var(--text-title)/1.2 var(--font-display);letter-spacing:-.02em;transition:color var(--dur) var(--ease)}
summary::-webkit-details-marker{display:none}
summary:hover{color:var(--color-mark)}
summary svg{width:22px;height:22px;flex:none;margin-top:4px;transition:transform var(--dur) var(--ease)}
details[open] summary svg{transform:rotate(45deg)}
details p{padding:0 48px 26px 0;color:var(--color-ink-2);max-width:62ch}
/* kontakt na polu petrol */
.kt .c{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gap);row-gap:56px}
.kt h2{grid-column:1/7}
.kt .bigtel{grid-column:1/7;font:700 clamp(2.4rem,4.4vw,4.2rem)/1 var(--font-display);letter-spacing:-.04em;text-decoration:none;color:var(--color-field-ink)}
.kt .bigtel:hover{color:var(--color-field-muted)}
.biura{grid-column:1/7;display:grid;grid-template-columns:1fr 1fr;gap:var(--gap)}
.biura h3{margin-bottom:12px}
.biura p{color:var(--color-field-muted)}
.biura a{color:var(--color-field-ink);font-weight:500}
.form{grid-column:8/13;grid-row:1/4;align-self:start}
.form h3{font-size:var(--text-section);letter-spacing:-.035em;margin-bottom:12px}
.fl{display:block;margin-top:26px}
.fl span{display:block;font-size:var(--text-sm);font-weight:500;color:var(--color-field-muted)}
.fl input,.fl select,.fl textarea{width:100%;border:0;border-bottom:1px solid color-mix(in srgb,var(--color-field-ink) 60%,transparent);border-radius:0;background:none;color:var(--color-field-ink);font:400 1.25rem/1.4 var(--font-body);padding:10px 0;min-height:52px}
.fl select option{color:var(--color-ink)}
.fl textarea{min-height:96px;resize:vertical}
.fl input:focus-visible,.fl select:focus-visible,.fl textarea:focus-visible{outline:none;border-bottom:2px solid var(--color-field-ink)}
.fl input::placeholder,.fl textarea::placeholder{color:color-mix(in srgb,var(--color-field-ink) 45%,transparent)}
.form .btn{margin-top:32px;width:100%;background:var(--color-paper);color:var(--color-ink)}
.form .btn:hover{background:var(--color-paper-2)}
.form small{display:block;margin-top:14px}
.hp{position:absolute;left:-9999px}
/* stopka: duży znak nad linkami */
.foot{padding:96px 0 48px}
.foot .big{font:700 clamp(3.4rem,11vw,10rem)/.85 var(--font-display);letter-spacing:-.055em;display:flex;align-items:flex-start;gap:.12em}
.foot .big::before{content:"";width:.62em;aspect-ratio:1;background:var(--color-mark);flex:none;margin-top:.08em}
.foot .row{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gap);margin-top:56px;row-gap:28px}
.foot .row div{grid-column:span 3}
.foot .row a{display:block;text-decoration:none;color:var(--color-ink-2);padding:4px 0;font-weight:500}
.foot .row a:hover{color:var(--color-mark)}
.foot .legal{margin-top:56px;color:var(--color-muted);font-size:var(--text-sm)}
/* podstrona oferty */
.crumbs{padding-top:28px;font-size:var(--text-sm);color:var(--color-muted)}
.crumbs a{color:var(--color-muted);text-decoration:underline;text-underline-offset:.25em}
.crumbs a:hover{color:var(--color-mark)}
.oferta .c{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gap);row-gap:40px}
.oferta h1{grid-column:1/10;font-size:var(--text-display);letter-spacing:-.045em;margin-top:12px}
.oferta .pl{grid-column:1/10;font-size:var(--text-lead);color:var(--color-ink-2)}
.gal{grid-column:1/13;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--gap);row-gap:var(--gap)}
.gal figure{margin:0;background:var(--color-paper-3);overflow:hidden;position:relative;min-height:0}
.gal figure:first-child{grid-column:1/9;grid-row:span 2;aspect-ratio:auto;min-height:100%}
.gal figure:nth-child(2),.gal figure:nth-child(3){grid-column:9/13;aspect-ratio:4/3}
.gal figure:nth-child(n+4){grid-column:span 3;aspect-ratio:4/3}
.gal img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.gal.one figure:first-child{grid-column:1/13;grid-row:auto;aspect-ratio:16/9}
.ofd{grid-column:1/8}
.ofd p+p{margin-top:16px}
.ofd p{font-size:var(--text-lead);line-height:1.5;color:var(--color-ink-2)}
.fx{grid-column:9/13;align-self:start}
.fx .pr{font:700 clamp(2.2rem,3.6vw,3.2rem)/1 var(--font-display);letter-spacing:-.04em}
.fx .pr small{display:block;font:500 var(--text-sm)/1.4 var(--font-body);letter-spacing:0;margin-top:8px}
.fx dl{margin:28px 0 0;display:grid;grid-template-columns:auto 1fr;gap:0}
.fx dd{padding-left:16px}
.fx dt,.fx dd{padding:12px 0;border-top:1px solid var(--color-rule);margin:0}
.fx dt{color:var(--color-muted);font-size:var(--text-sm);font-weight:500;align-self:center}
.fx dd{font-weight:500;text-align:right}
.fx .btn{width:100%;margin-top:28px}
.fx .tl{display:inline-block;margin-top:16px}
.lic{grid-column:1/13;color:var(--color-muted);font-size:var(--text-sm)}
@media (max-width:1100px){
  .nav ul{display:none}
  .burger{display:inline-flex}
}
@media (max-width:960px){
  :root{--gutter:22px;--gap:18px;--gap-s:80px;--gap-m:96px}
  .nav .c{min-height:64px}
  .nav .btn{display:none}
  .hero .c{min-height:0;max-height:none;padding-top:40px;padding-bottom:0;grid-template-rows:auto}
  .hero-f{display:none}
  .ht h1 .ov{display:none}
  .ht h1{font-size:clamp(2.6rem,12.4vw,5rem)}
  .hb{display:block;margin-top:24px}
  .hb .fig{margin:44px calc(-1 * var(--gutter)) 0;padding:36px var(--gutter) 40px;background:var(--color-field)}
  .ht h1 br{display:none}
  .acts .btn{width:100%}
  .hd{display:block}
  .hd p{margin-top:16px}
  .ix a{grid-template-columns:96px minmax(0,1fr);column-gap:16px;row-gap:4px;padding:18px 0}
  .ix .ph{grid-column:1;grid-row:1/4}
  .ix .t,.ix .k,.ix .p{grid-column:2}
  .ix .p{justify-self:start;text-align:left;font-size:1.15rem}
  .ix .k{display:flex;flex-wrap:wrap;gap:4px 18px}
  .ix .k small{display:inline;margin-left:5px}
  .ix li.lead-row a{display:block;padding:20px 0 26px}
  .ix li.lead-row .ph{margin-bottom:18px}
  .ix li.lead-row .t h3{font-size:2rem}
  .ix li.lead-row .k{margin-top:10px}
  .ix li.lead-row .p{text-align:left;margin-top:10px;font-size:1.7rem}
  .wy h2,.wy .intro,.wyn b,.wyn div{grid-column:1/13}
  .wyn{row-gap:20px}
  .us .hb2,.rows,.fq h2,.fq .list,.st blockquote,.kl,.st .note{grid-column:1/13}
  .rows{margin-top:36px}
  .rows li{grid-template-columns:1fr;gap:8px}
  .fq .list{margin-top:28px}
  .kt h2,.kt .bigtel,.biura,.form{grid-column:1/13;grid-row:auto}
  .biura{grid-template-columns:1fr}
  .foot .row div{grid-column:span 6}
  .oferta h1,.oferta .pl,.ofd,.fx{grid-column:1/13}
  .gal figure:first-child,.gal figure:nth-child(2),.gal figure:nth-child(3){grid-column:1/13;grid-row:auto}
  .gal figure:nth-child(n+4){grid-column:span 6}
  .oferta .c>div:first-child{order:1}.oferta .pl{order:2}.fx{order:3}.gal{order:4}.ofd{order:5}.lic{order:6}
  details p{padding-right:0}
}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important}}
"""

SVG_TEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>'
SVG_PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
SVG_MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>'
SVG_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'

WM = '<span>Taksator</span><span>Nieruchomości i wyceny</span>'


def head(title, desc, canon, pre=""):
    return (f'<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            f'<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><meta name="theme-color" content="#f5f2eb">'
            f'<link rel="canonical" href="https://flyilo.com/demo/{canon}">{pre}'
            f'<link rel="preload" href="{FONTS}radio-canada-big-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>'
            f'<style>{CSS}</style></head><body><a class="skip" href="#top">Przejdź do treści</a>')


def nav(base):
    links = [("Oferty", f"{base}#oferty"), ("Wycena", f"{base}#wycena"), ("Usługi", f"{base}#uslugi"), ("Pytania", f"{base}#pytania"), ("Kontakt", f"{base}#kontakt")]
    li = "".join(f'<li><a href="{h}">{t}</a></li>' for t, h in links)
    ml = "".join(f'<a href="{h}">{t}</a>' for t, h in links)
    return (f'<header class="nav"><div class="c"><a class="wm" href="{base}" aria-label="TAKSATOR, strona główna">{WM}</a>'
            f'<ul>{li}</ul><a class="btn" href="tel:{TEL}">{SVG_TEL}Zadzwoń</a>'
            f'<button class="burger" type="button" aria-label="Otwórz menu" aria-expanded="false" aria-controls="mnav">{SVG_MENU}</button></div></header>'
            f'<div class="drawer" id="mnav" role="dialog" aria-label="Menu"><div class="top"><span class="wm">{WM}</span>'
            f'<button class="burger x" type="button" data-close aria-label="Zamknij menu" style="display:inline-flex">{SVG_X}</button></div>'
            f'<nav>{ml}</nav><a class="btn" href="tel:{TEL}">{SVG_TEL}Zadzwoń: {TEL_H}</a></div>')


def form(src, msg_default=""):
    opts = ["Chcę zamówić wycenę", "Chcę sprzedać nieruchomość", "Pytam o ofertę", "Wynajem", "Wycena firmy lub maszyn"]
    o = "".join(f'<option{" selected" if x == msg_default else ""}>{esc(x)}</option>' for x in ([msg_default] if msg_default and msg_default not in opts else []) + opts)
    return (f'<form class="form" action="/api/lead" method="post" id="formularz"><h3>Oddzwonimy</h3><p class="muted">Zostaw numer, a powiemy, jak możemy pomóc.</p>'
            f'<input type="hidden" name="slug" value="{SLUG}"><input type="hidden" name="back" value="/s/{SLUG}">'
            f'<input type="hidden" name="source" value="{esc(src)}"><input class="hp" tabindex="-1" autocomplete="off" name="website" aria-hidden="true">'
            f'<label class="fl"><span>W jakiej sprawie</span><select name="message" id="sprawa">{o}</select></label>'
            f'<label class="fl"><span>Imię</span><input name="name" autocomplete="given-name" required></label>'
            f'<label class="fl"><span>Telefon</span><input name="phone" type="tel" autocomplete="tel" inputmode="tel" required></label>'
            f'<button class="btn" type="submit">Proszę o telefon</button><small>Dane służą tylko do kontaktu w tej sprawie.</small></form>')


def kontakt(src, msg=""):
    return (f'<section class="sec field kt" id="kontakt" aria-labelledby="kt-h"><div class="c">'
            f'<h2 id="kt-h">Zadzwoń albo wpadnij do biura</h2>'
            f'<a class="bigtel" href="tel:{TEL}">{TEL_H}</a>'
            f'<div class="biura"><div><h3>Tarnobrzeg</h3><p>Al. Warszawska 77<br>39-400 Tarnobrzeg<br>tel. <a href="tel:{STAC}">{STAC_H}</a><br>'
            f'pn-pt 8:00-16:00, soboty 8:00-12:00 po umówieniu</p></div>'
            f'<div><h3>Sandomierz</h3><p>ul. Mickiewicza 17A, 2 piętro, pok. 203<br>27-600 Sandomierz<br>tel. <a href="tel:{TEL2}">{TEL2_H}</a><br>'
            f'<a href="mailto:{MAIL}">{MAIL}</a></p></div></div>'
            f'{form(src, msg)}</div></section>')


def foot(base):
    return (f'<footer class="foot"><div class="c"><div class="big" aria-hidden="true">Taksator</div>'
            f'<div class="row"><div><a href="{base}#oferty">Oferty</a><a href="{base}#wycena">Wycena</a><a href="{base}#uslugi">Usługi</a></div>'
            f'<div><a href="{base}#pytania">Pytania</a><a href="{base}#kontakt">Kontakt</a></div>'
            f'<div><a href="tel:{TEL}">{TEL_H}</a><a href="tel:{TEL2}">{TEL2_H}</a><a href="mailto:{MAIL}">{MAIL}</a></div>'
            f'<div><span class="muted">Al. Warszawska 77, Tarnobrzeg<br>ul. Mickiewicza 17A, Sandomierz</span></div></div>'
            f'<p class="legal">Agencja Obrotu Nieruchomościami i Wyceny TAKSATOR, od 1995 roku. Licencja pośrednika nr 1054.</p></div></footer>')


JS = """<script>(function(){var m=document.getElementById('mnav'),o=document.querySelector('.nav .burger');
function s(v){m.classList.toggle('on',v);o.setAttribute('aria-expanded',v);document.body.style.overflow=v?'hidden':'';if(v)m.querySelector('[data-close]').focus();else o.focus()}
o.addEventListener('click',function(){s(true)});m.querySelector('[data-close]').addEventListener('click',function(){s(false)});
m.addEventListener('click',function(e){if(e.target.closest('nav a'))s(false)});document.addEventListener('keydown',function(e){if(e.key==='Escape'&&m.classList.contains('on'))s(false)});
var c=document.querySelectorAll('.cel button'),w=document.getElementById('wyn-b'),t=document.getElementById('wyn-t'),f=document.getElementById('sprawa'),z=document.getElementById('wyn-a');
c.forEach(function(b){b.addEventListener('click',function(){c.forEach(function(x){x.setAttribute('aria-pressed',x===b)});w.textContent=b.dataset.n;t.textContent=b.dataset.t;z.dataset.m='Wycena: '+b.dataset.n.toLowerCase()})});
if(z)z.addEventListener('click',function(){if(!f)return;var v=z.dataset.m||'Chcę zamówić wycenę',h=[].some.call(f.options,function(x){return x.text===v});if(!h){var op=document.createElement('option');op.text=v;f.add(op,0)}f.value=v});
})();</script>"""

CELE = [
    ("Kredyt", "Operat dla banku. Współpracujemy z bankami, więc nieruchomość, wycenę i kredyt załatwisz w jednym miejscu."),
    ("Spadek", "Wycena do sprawy spadkowej: domu, mieszkania, działki albo gospodarstwa."),
    ("Podział majątku", "Wartość nieruchomości przy podziale majątku, liczona przez rzeczoznawcę."),
    ("Aport do spółki", "Wyceniamy aporty, udziały i całe spółki, także maszyny i linie technologiczne."),
    ("Urząd i sąd", "Wykonujemy wyceny dla urzędów, syndyków i likwidatorów."),
]
SEL = ("true", "false")

# ---------- strona główna ----------
rows = []
for i, o in enumerate(OF):
    ph = o["zdjecia"][0] if o["zdjecia"] else ""
    k = []
    if o.get("area"):
        k.append(f'{o["area"]}<small>powierzchnia</small>')
    if o.get("plot"):
        k.append(f'{o["plot"]}<small>działka</small>')
    kk = '<div class="k">' + "".join(f'<div>{x}</div>' for x in k[:2]) + '</div>'
    img = (f'<div class="ph{" ph-logo" if o.get("logo_zdjecie") else ""}"><img src="{ph}" alt="{esc(o["title"])}, {esc(o["place"])}" width="800" height="600"'
           f'{" fetchpriority=\"high\"" if False else " loading=\"lazy\""} decoding="async"></div>') if ph else '<div class="ph"></div>'
    rows.append(f'<li{" class=\"lead-row\"" if i == 0 else ""}><a href="/demo/taksator/oferta-{o["id"]}.html">{img}'
                f'<div class="t"><h3>{esc(o["title"])}</h3><p>{esc(o["tag"])}, {esc(o["place"])}</p></div>{kk}'
                f'<div class="p">{esc(o["price"])}<small>do negocjacji</small></div></a></li>')

cel_btn = "".join(f'<button type="button" aria-pressed="{SEL[0] if i == 0 else SEL[1]}" data-n="{esc(n)}" data-t="{esc(t)}">{esc(n)}</button>' for i, (n, t) in enumerate(CELE))

USL = [
    ("Sprzedaż", "Domy, działki, mieszkania, lokale, garaże, dworki, gospodarstwa i rezydencje. Pomagamy też znaleźć nieruchomość do kupienia."),
    ("Wynajem", "Nieruchomości mieszkalne i użytkowe w Tarnobrzegu i okolicy."),
    ("Nieruchomości komercyjne", "Powierzchnie biurowe, handlowe i magazynowe oraz grunty inwestycyjne."),
    ("Wycena nieruchomości", "Grunty budowlane, rolne i leśne, budynki, lokale. Operaty szacunkowe do różnych celów."),
    ("Wycena firm i majątku", "Spółki, aporty i udziały, maszyny, linie technologiczne, znaki i licencje. Inwentaryzacje budowlane."),
    ("Kredyt", "Współpracujemy z bankami: nieruchomość, wycena i kredyt w jednym biurze."),
]
FAQ = [
    ("Ile kosztuje pośrednictwo w sprzedaży?", "Wynagrodzenie zależy od rodzaju nieruchomości i zakresu pracy. Konkretne warunki podamy w rozmowie."),
    ("Do czego potrzebna jest wycena nieruchomości?", "Operat szacunkowy przydaje się przy kredycie, sprawie spadkowej, podziale majątku, aporcie do spółki czy w sprawach urzędowych. Powiedz nam, w jakim celu go potrzebujesz."),
    ("Ile trwa przygotowanie wyceny?", "Czas zależy od rodzaju nieruchomości i dostępności dokumentów. Termin ustalimy w rozmowie."),
    ("Czy wyceniacie także firmy i maszyny?", "Tak. Wyceniamy spółki, udziały, aporty, maszyny, urządzenia, linie technologiczne oraz wartości niematerialne, na przykład znaki i licencje."),
    ("Czy można przyjść w sobotę?", "Tak, po wcześniejszym umówieniu przyjmujemy w soboty od 8:00 do 12:00. W tygodniu biuro jest czynne od 8:00 do 16:00."),
]
KLIENCI = ["Huta Stalowa Wola", "Huta Częstochowa", "Huta Ostrowiec", "Chemar w Kielcach", "Organika-Sarzyna", "Fabryka Pomp Białogon", "Fabryka Firanek Wisan", "Polmos Stalowa Wola", "Federal-Mogul w Gorzycach"]

H1 = "Wyceniamy <br>i sprzedajemy"
main = (
    head("TAKSATOR Tarnobrzeg - wycena i sprzedaż nieruchomości od 1995 roku",
         "Agencja obrotu nieruchomościami i wyceny TAKSATOR w Tarnobrzegu i Sandomierzu. Pośrednictwo, operaty szacunkowe, wyceny firm i maszyn. Zadzwoń: 502 688 927.",
         "taksator.html")
    + nav("/demo/taksator.html")
    + f'<main id="top"><section class="hero" aria-labelledby="h1"><div class="c"><div class="hero-f" aria-hidden="true"></div>'
    + f'<div class="ht"><h1 id="h1">{H1}<span class="ov" aria-hidden="true">{H1}</span></h1></div>'
    + f'<div class="hb"><div class="txt"><p class="lead">Nieruchomości w Tarnobrzegu i Sandomierzu: pośrednik i rzeczoznawca majątkowy w jednym biurze.</p>'
    + f'<div class="acts"><a class="btn" href="tel:{TEL}">{SVG_TEL}Zadzwoń: {TEL_H}</a><a class="tl" href="#oferty">Zobacz {len(OF)} ofert</a></div></div>'
    + f'<div class="fig"><b>1995</b><span>rok założenia biura. Licencja pośrednika nr 1054.</span></div></div></div></section>'
    # oferty
    + f'<section class="sec" id="oferty" aria-labelledby="of-h"><div class="c"><div class="hd"><h2 id="of-h">Oferty na sprzedaż</h2>'
    + f'<p class="lead">Domy, działki i budynki z Tarnobrzega i okolic. Każda cena do negocjacji.</p></div>'
    + f'<ol class="ix" reversed>{"".join(rows)}</ol></div></section>'
    # wycena: jedno czerwone pole
    + f'<section class="sec field--mark wy" id="wycena" aria-labelledby="wy-h"><div class="c"><div style="grid-column:1/13">'
    + f'<h2 id="wy-h">Po co Ci wycena?</h2><p class="intro">Wybierz cel, a powiemy, czego potrzebujesz.</p></div>'
    + f'<div class="cel" role="group" aria-label="Cel wyceny">{cel_btn}</div>'
    + f'<div class="wyn"><b id="wyn-b" aria-live="polite">{esc(CELE[0][0])}</b><div><p id="wyn-t">{esc(CELE[0][1])}</p>'
    + f'<a class="btn" id="wyn-a" href="#kontakt" data-m="Wycena: {esc(CELE[0][0].lower())}">Zamów wycenę</a></div></div></div></section>'
    # usługi
    + f'<section class="sec us" id="uslugi" aria-labelledby="us-h"><div class="c"><div class="hb2"><h2 id="us-h">Pośrednictwo i rzeczoznawstwo</h2>'
    + f'<p class="lead">Dwa zawody w jednym biurze, z pełną obsługą transakcji.</p></div>'
    + '<ul class="rows">' + "".join(f'<li><h3>{esc(t)}</h3><p>{esc(x)}</p></li>' for t, x in USL) + '</ul></div></section>'
    # zdanie
    + f'<section class="sec band st" aria-label="Największe wyceny"><div class="c">'
    + f'<blockquote>Wyceniamy majątek hut, fabryk i kopalń w całej Polsce.</blockquote>'
    + '<ul class="kl">' + "".join(f'<li>{esc(k)}</li>' for k in KLIENCI) + '</ul>'
    + f'<p class="note">A także hotele, ośrodki wypoczynkowe i stacje benzynowe. Wyceny zlecają nam urzędy, syndycy, likwidatorzy, firmy i osoby prywatne.</p></div></section>'
    # pytania
    + f'<section class="sec fq" id="pytania" aria-labelledby="fq-h"><div class="c"><h2 id="fq-h">Pytania</h2><div class="list">'
    + "".join(f'<details><summary>{esc(q)}{SVG_PLUS}</summary><p>{esc(a)}</p></details>' for q, a in FAQ)
    + '</div></div></section>'
    + kontakt("demo-taksator")
    + '</main>' + foot("/demo/taksator.html") + JS + '</body></html>'
)
OUT = DEMO / "taksator.html"
OUT.write_text(main, encoding="utf-8")

# ---------- podstrony ofert ----------
for o in OF:
    fots = o["zdjecia"][:9]
    gal = ""
    if fots:
        gal = f'<div class="gal{" one" if len(fots) < 3 else ""}">' + "".join(
            f'<figure><img src="{p}" alt="{esc(o["title"])}, zdjęcie {i + 1}" width="1200" height="900"'
            f'{" fetchpriority=\"high\"" if i == 0 else " loading=\"lazy\""} decoding="async"></figure>' for i, p in enumerate(fots[:1] if len(fots) < 3 else fots)) + '</div>'
    dl = [("Rodzaj", o["tag"]), ("Miejsce", o["place"])]
    if o.get("area"):
        dl.append(("Powierzchnia", o["area"]))
    if o.get("plot"):
        dl.append(("Działka", o["plot"]))
    if o.get("year"):
        dl.append(("Rok budowy", o["year"]))
    dl.append(("Dodano", o["added"]))
    page = (
        head(f'{o["title"]} - {o["price"]} - TAKSATOR Tarnobrzeg', f'{o["title"]}, {o["place"]}. Cena {o["price"]} do negocjacji. TAKSATOR, tel. {TEL_H}.',
             f'taksator/oferta-{o["id"]}.html')
        + nav("/demo/taksator.html")
        + f'<main id="top"><div class="c crumbs"><a href="/demo/taksator.html">Strona główna</a> / <a href="/demo/taksator.html#oferty">Oferty</a> / {esc(o["title"])}</div>'
        + f'<section class="sec-s oferta" style="padding-top:32px" aria-labelledby="h1"><div class="c">'
        + f'<div style="grid-column:1/13"><h1 id="h1">{esc(o["title"])}</h1></div>'
        + f'<p class="pl">{esc(o["place"])}</p>{gal}'
        + '<div class="ofd">' + "".join(f'<p>{esc(p)}</p>' for p in o["desc"]) + '</div>'
        + f'<aside class="fx" aria-label="Najważniejsze dane"><div class="pr">{esc(o["price"])}<small>do negocjacji</small></div>'
        + '<dl>' + "".join(f'<dt>{esc(a)}</dt><dd>{esc(b)}</dd>' for a, b in dl) + '</dl>'
        + f'<a class="btn" href="tel:{TEL}">{SVG_TEL}Zadzwoń: {TEL_H}</a><br><a class="tl" href="#kontakt">Poproś o telefon</a></aside>'
        + '<p class="lic">Ogłoszenie nie jest ofertą handlową w rozumieniu Kodeksu cywilnego. Licencja pośrednika nr 1054.</p></div></section>'
        + kontakt(f'demo-taksator-oferta-{o["id"]}', f'Oferta: {o["title"]}')
        + '</main>' + foot("/demo/taksator.html") + JS + '</body></html>'
    )
    (SUB / f'oferta-{o["id"]}.html').write_text(page, encoding="utf-8")

print(OUT, len(main), "podstron:", len(list(SUB.glob("*.html"))))

import runpy as _r; _r.run_path(str(ROOT.parent / "demo-wspolne/lcp.py"))
import runpy as _r; _r.run_path(str(ROOT.parent / "demo-wspolne/zamow.py"))

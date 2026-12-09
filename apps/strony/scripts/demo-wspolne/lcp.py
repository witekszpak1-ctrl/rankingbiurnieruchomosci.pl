#!/usr/bin/env python3
"""Szybkość dem na telefonie (Witek 9.12: nowa strona ma mieć 100 w Google).

Zdjęcia z /api/zdjecia/<slug>/<plik> dostają srcset z pomniejszonymi wersjami (?w=480|720|960|1280,
app/api/zdjecia - webp robione raz na serwerze). Zdjęcie nagłówka (fetchpriority="high") ma sizes=100vw,
a jego <link rel="preload"> dostaje imagesrcset, żeby telefon pobrał małą wersję od razu.

Na telefonie tekst nagłówka (.hero) pokazuje się od razu, bez wjazdu i przenikania: animacja zaczynająca od
niewidocznego tekstu przesuwa w Google moment "największy element widoczny" (LCP) o jej czas.

Wywołanie: python3 lcp.py  (każdy build.py dema woła go na końcu, przed zamow.py; idempotentny).
"""
import pathlib, re

DEMO = pathlib.Path(__file__).resolve().parents[2] / "public/demo"
SZER = (240, 360, 480, 720, 840, 1080, 1280)  # 840: telefon 412 px x 1,75 (pomiar Google)
ZDJ = r'/api/zdjecia/[a-z0-9-]+/[0-9a-f]{20}\.(?:jpg|png|webp|avif)'


def srcset(src: str) -> str:
    return ", ".join(f"{src}?w={w} {w}w" for w in SZER)


def img(m: re.Match) -> str:
    tag = m.group(0)
    src = re.search(r'src="(' + ZDJ + ')"', tag)
    if not src:
        if re.search(r'src="https?://', tag) and "loading=" not in tag and "fetchpriority=" not in tag:
            # obce logo w nagłówku: nie zabiera łącza zdjęciu nagłówka
            return tag[:-1].rstrip("/").rstrip() + ' fetchpriority="low" decoding="async">'
        return tag
    tag = re.sub(r'\s(?:srcset|sizes)="[^"]*"', "", tag)
    if "data-fb=" in tag:  # logo: małe, bez srcset (Witek 9.12: strony ładowały się wolno)
        return tag
    hero = 'fetchpriority="high"' in tag
    w = int((re.search(r'\swidth="(\d+)"', tag) or [0, "800"])[1])
    if hero and w >= 1400:
        sizes = "100vw"
    elif w <= 300:
        sizes = f"{w}px"
    elif w <= 820:
        sizes = "(max-width: 760px) 92vw, 380px"
    elif w <= 1000:
        sizes = "(max-width: 760px) 92vw, 560px"
    else:
        sizes = "(max-width: 760px) 100vw, 820px"
    return tag[:-1].rstrip("/").rstrip() + f' srcset="{srcset(src.group(1))}" sizes="{sizes}">'


def preload(m: re.Match) -> str:
    tag = m.group(0)
    src = re.search(r'href="(' + ZDJ + ')"', tag)
    if not src:
        return tag
    tag = re.sub(r'\s(?:imagesrcset|imagesizes)="[^"]*"', "", tag)
    return tag[:-1].rstrip("/").rstrip() + f' imagesrcset="{srcset(src.group(1))}" imagesizes="100vw">'


STYL = ('<style id="lcp">@media (max-width:760px){.hero .ln>span,.hero .fade,.hero .rv,.hero .eb'
        '{animation:none!important;transform:none!important;opacity:1!important}'
        '.hero-ph img{animation:none!important;transform:none!important}}</style>')

n = 0
for f in DEMO.rglob("*.html"):
    s = f.read_text(encoding="utf-8")
    t = re.sub(r"<img\b[^>]*>", img, s)
    t = re.sub(r'<link rel="preload" as="image"[^>]*>', preload, t)
    if 'class="hero' in t:
        t = re.sub(r'<style id="lcp">.*?</style>', "", t)
        t = t.replace("</head>", STYL + "</head>", 1)
    if t != s:
        f.write_text(t, encoding="utf-8")
        n += 1
print("lcp.py: srcset w", n, "plikach")

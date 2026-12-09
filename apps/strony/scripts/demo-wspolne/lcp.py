#!/usr/bin/env python3
"""Szybkość dem na telefonie (Witek 9.12: nowa strona ma mieć 100 w Google).

Zdjęcia z /api/zdjecia/<slug>/<plik> dostają srcset z pomniejszonymi wersjami (?w=480|720|960|1280,
app/api/zdjecia - webp robione raz na serwerze). Zdjęcie nagłówka (fetchpriority="high") ma sizes=100vw,
a jego <link rel="preload"> dostaje imagesrcset, żeby telefon pobrał małą wersję od razu.

Wywołanie: python3 lcp.py  (każdy build.py dema woła go na końcu, przed zamow.py; idempotentny).
"""
import pathlib, re

DEMO = pathlib.Path(__file__).resolve().parents[2] / "public/demo"
SZER = (480, 720, 960, 1280)
ZDJ = r'/api/zdjecia/[a-z0-9-]+/[0-9a-f]{20}\.(?:jpg|png|webp|avif)'


def srcset(src: str) -> str:
    return ", ".join(f"{src}?w={w} {w}w" for w in SZER)


def img(m: re.Match) -> str:
    tag = m.group(0)
    if "srcset=" in tag:
        return tag
    src = re.search(r'src="(' + ZDJ + ')"', tag)
    if not src:
        return tag
    hero = 'fetchpriority="high"' in tag
    sizes = "100vw" if hero else "(max-width: 760px) 100vw, 560px"
    return tag[:-1].rstrip("/").rstrip() + f' srcset="{srcset(src.group(1))}" sizes="{sizes}">'


def preload(m: re.Match) -> str:
    tag = m.group(0)
    if "imagesrcset=" in tag:
        return tag
    src = re.search(r'href="(' + ZDJ + ')"', tag)
    if not src:
        return tag
    return tag[:-1].rstrip("/").rstrip() + f' imagesrcset="{srcset(src.group(1))}" imagesizes="100vw">'


n = 0
for f in DEMO.rglob("*.html"):
    s = f.read_text(encoding="utf-8")
    t = re.sub(r"<img\b[^>]*>", img, s)
    t = re.sub(r'<link rel="preload" as="image"[^>]*>', preload, t)
    if t != s:
        f.write_text(t, encoding="utf-8")
        n += 1
print("lcp.py: srcset w", n, "plikach")

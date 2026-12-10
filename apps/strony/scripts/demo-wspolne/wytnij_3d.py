#!/usr/bin/env python3
"""Wycinanie zdjęć do stylu "3D pizza" (demo-wspolne/styl3d_pizza.py): zdjęcie na jednolitym NIEBIESKIM tle
-> przezroczysty plik WebP. Niebieskie tło (około #004BF6) jest po to, żeby dało się je odjąć także spod cieni,
a czarne oliwki i biały ser zostały. Zdjęcia robimy w generatorze obrazów albo dostajemy od klienta i przerabiamy na takie tło.

  python3 wytnij_3d.py pizza     zdjecie.jpg  nazwa  katalog   # p-nazwa.webp (1100 px, na górę strony) i t-nazwa.webp (360 px, do karty)
  python3 wytnij_3d.py pizza     zdjecie.jpg  nazwa  katalog --tylko-mala   # sama miniatura do karty
  python3 wytnij_3d.py kula      zdjecie.jpg  katalog          # dough.webp (kula ciasta)
  python3 wytnij_3d.py skladniki zdjecie.jpg  katalog          # i00.webp, i01.webp ... (każdy składnik osobno, od lewej do prawej, rzędami)

Wymaga: pip install numpy opencv-python-headless scipy pillow
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

EL = lambda k: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))  # noqa: E731


def maska(sciezka):
    """Klucz niebieskiego tła: przezroczystość z tego, o ile piksel jest bardziej niebieski niż czerwony i zielony."""
    img = np.asarray(Image.open(sciezka).convert("RGB")).astype(np.float32)
    R, G, B = img[..., 0], img[..., 1], img[..., 2]
    key = cv2.GaussianBlur(B - np.maximum(R, G), (0, 0), 0.6)
    # "niebieskość" liczona odcieniem: ciemne cienie rzucone na tło też znikają
    blue = np.clip((key / (B + 1) - 0.38) / 0.22, 0, 1) * np.clip((B - 45) / 40.0, 0, 1)
    a = 1 - blue
    M = cv2.morphologyEx((a > 0.5).astype(np.uint8), cv2.MORPH_OPEN, EL(3)).astype(bool)
    solid = cv2.erode(ndi.binary_fill_holes(M).astype(np.uint8), EL(7)).astype(np.float32) * (blue < 0.5)
    a = np.maximum(a * cv2.dilate(M.astype(np.uint8), EL(5)), solid)
    a = cv2.GaussianBlur(a, (0, 0), 0.7)
    # kolor tła = mediana brzegu kadru; odejmujemy go z miękkich krawędzi i gasimy niebieską poświatę przy brzegu
    bg = np.median(np.concatenate([img[:8].reshape(-1, 3), img[-8:].reshape(-1, 3)]), axis=0)
    a3 = np.clip(a, 1e-3, 1)[..., None]
    F = np.where((a[..., None] > 0.05) & (a[..., None] < 0.999), (img - (1 - a3) * bg) / a3, img)
    F = np.clip(F, 0, 255)
    edge = cv2.dilate((a < 0.98).astype(np.uint8), EL(9)).astype(bool)
    mx = np.maximum(F[..., 0], F[..., 1])
    F[..., 2] = np.where(edge & (F[..., 2] > mx), mx, F[..., 2])
    return F, a


def zapisz(F, a, ramka, sciezka, bok, jakosc=86):
    x0, y0, x1, y1 = ramka
    rgba = np.dstack([F[y0:y1, x0:x1], a[y0:y1, x0:x1] * 255]).astype(np.uint8)
    im = Image.fromarray(rgba, "RGBA")
    if max(im.size) > bok:
        s = bok / max(im.size)
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(sciezka, "WEBP", quality=jakosc, method=6, alpha_quality=92)
    print(f"{sciezka}  {im.size[0]}x{im.size[1]}  {os.path.getsize(sciezka) // 1024} KB")


def najwiekszy(a):
    """Zostawia tylko największy obiekt na zdjęciu (pizza, kula) i zwraca jego skrajne punkty."""
    lab, n = ndi.label(a > 0.5)
    big = 1 + np.argmax(ndi.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1)))
    a = a * cv2.dilate((lab == big).astype(np.uint8), EL(9))
    ys, xs = np.where(a > 0.02)
    return a, xs, ys


def pizza(zdjecie, nazwa, katalog, tylko_mala=False):
    F, a = maska(zdjecie)
    a, xs, ys = najwiekszy(a)
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    half = int(max(xs.max() - xs.min(), ys.max() - ys.min()) / 2) + 6
    H, W = a.shape
    pad = max(0, half - int(min(cx, cy, W - cx, H - cy)) + 2)  # kwadratowy kadr nie może wyjść poza zdjęcie
    if pad:
        F, a = np.pad(F, ((pad, pad), (pad, pad), (0, 0))), np.pad(a, pad)
        cx, cy = cx + pad, cy + pad
    ramka = (int(cx - half), int(cy - half), int(cx + half), int(cy + half))
    if not tylko_mala:
        zapisz(F, a, ramka, os.path.join(katalog, f"p-{nazwa}.webp"), 1100, 84)
    zapisz(F, a, ramka, os.path.join(katalog, f"t-{nazwa}.webp"), 360, 82)


def kula(zdjecie, katalog):
    F, a = maska(zdjecie)
    a, xs, ys = najwiekszy(a)
    zapisz(F, a, (max(xs.min() - 6, 0), max(ys.min() - 6, 0), xs.max() + 6, ys.max() + 6), os.path.join(katalog, "dough.webp"), 1100, 88)


def skladniki(zdjecie, katalog):
    F, a = maska(zdjecie)
    lab, n = ndi.label(a > 0.5)
    pola = ndi.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1))
    obiekty = []
    for i in np.argsort(-pola):
        if pola[i] < 3000:
            continue
        m = cv2.dilate((lab == i + 1).astype(np.uint8), EL(9)).astype(bool)
        ys, xs = np.where(m)
        obiekty.append(((max(xs.min() - 3, 0), max(ys.min() - 3, 0), xs.max() + 4, ys.max() + 4), m))
    obiekty.sort(key=lambda o: (o[0][1] // 500, o[0][0]))
    for k, (ramka, m) in enumerate(obiekty):
        zapisz(F, a * m, ramka, os.path.join(katalog, f"i{k:02d}.webp"), 700)


if __name__ == "__main__":
    arg = [x for x in sys.argv[1:] if not x.startswith("--")]
    if len(arg) == 4 and arg[0] == "pizza":
        pizza(arg[1], arg[2], arg[3], "--tylko-mala" in sys.argv)
    elif len(arg) == 3 and arg[0] == "kula":
        kula(arg[1], arg[2])
    elif len(arg) == 3 and arg[0] == "skladniki":
        skladniki(arg[1], arg[2])
    else:
        sys.exit(__doc__)

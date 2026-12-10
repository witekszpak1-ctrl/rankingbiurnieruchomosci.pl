#!/usr/bin/env python3
"""Styl "3D pizza" (Witek 10.12.2026): strona restauracji opowiadana przewijaniem, bez filmu.
Wycięte zdjęcia (pizza z góry, składniki, kula ciasta) poruszają się warstwami: pizza obraca się i zmienia,
składniki krążą, piec się nagrzewa, ciasto zjeżdża na blachę. Opis stylu: apps/strony/docs/styl-3d-pizza.md.

Szablon: styl3d-pizza.html (obok). Treść każdej strony: scripts/demo-<nazwa>/tresc.json.
Użycie w build.py strony:  import styl3d_pizza;  styl3d_pizza.zbuduj(tresc, plik_wyjsciowy)

W tekstach z tresc.json:  *gwiazdki* = kursywa w kolorze akcentu,  nowa linia (\\n) = złamanie wiersza.
"""
import html
import json
import pathlib
import re

SZABLON = pathlib.Path(__file__).resolve().parent / "styl3d-pizza.html"
STRZALKA = '<svg width="22" height="10" viewBox="0 0 22 10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1 5h20M17 1l4 4-4 4"/></svg>'


def t(tekst) -> str:
    """Tekst z tresc.json -> bezpieczny HTML: *kursywa* i złamania wierszy."""
    s = html.escape(str(tekst), quote=False)
    s = re.sub(r"\*([^*\n]+)\*", r"<em>\1</em>", s)
    return s.replace("\n", "<br>")


def a(tekst) -> str:
    """Tekst do atrybutu HTML."""
    return html.escape(str(tekst), quote=True)


def _zmiany(ile: int) -> list:
    """Momenty przewijania, w których pizza na górze zmienia się w następną (dla 4 pizz: .19, .41, .63)."""
    if ile < 2:
        return []
    if ile == 2:
        return [0.41]
    return [round(0.19 + k * 0.44 / (ile - 2), 3) for k in range(ile - 1)]


def zbuduj(tresc: dict, wyjscie) -> str:
    z = a(tresc.get("zasoby", ""))
    gora, karta, kontakt, koniec = tresc["gora"], tresc["karta"], tresc["kontakt"], tresc["koniec"]
    pizze = gora["pizze"]
    if not 1 <= len(pizze) <= 6:
        raise ValueError("gora.pizze: od 1 do 6 pizz")
    if len(gora["wielkie_napisy"]) != 3 or len(gora["rozdzialy"]) != 3 or len(tresc["sekwencja"]["kadry"]) != 4:
        raise ValueError("styl ma 3 wielkie napisy, 3 rozdziały i 4 kadry sekwencji")

    nazwy = ", ".join(p["nazwa"].lower() for p in pizze)
    pizze_gora = "".join(
        f'<img src="{z}{a(p["zdjecie"])}" alt="{a("Pizza widziana z góry. Przy przewijaniu zmienia się: " + nazwy) if k == 0 else ""}" width="1100" height="1100"{" fetchpriority=" + chr(34) + "high" + chr(34) if k == 0 else ""}>'
        for k, p in enumerate(pizze)
    )
    waluta = t(karta.get("waluta", "zł"))
    pozycje = "\n".join(
        f'<li><span class="no mono">{k:02d}</span><img class="thumb" src="{z}{a(p["zdjecie"])}" alt="" width="360" height="360" loading="lazy">'
        f'<div><h3>{t(p["nazwa"])}</h3><p class="mono">{t(p["sklad"])}</p></div><b class="price">{t(p["cena"])}<small> {waluta}</small></b></li>'
        for k, p in enumerate(karta["pozycje"], 1)
    )
    tabela = "\n".join(f"<div><dt>{t(k)}</dt><dd>{t(v)}</dd></div>" for k, v in tresc["manifest"]["tabela"])
    przyciski = []
    for k, p in enumerate(kontakt["przyciski"]):
        klasa = "btn solid" if k == 0 else "btn line"
        if p.get("link"):
            przyciski.append(f'<a class="{klasa}" href="{a(p["link"])}">{t(p["tekst"])} {STRZALKA}</a>')
        else:  # strona pokazowa: przycisk tylko mówi, co zrobi na prawdziwej stronie
            przyciski.append(f'<button type="button" class="{klasa}" data-demo="{a(p.get("pokaz", "ten link"))}">{t(p["tekst"])} {STRZALKA}</button>')
    godziny = "".join(f"<div><dt>{t(d)}</dt><dd>{t(g)}</dd></div>" for d, g in kontakt["godziny"])
    od, do = int(gora["piec"]["od"]), int(gora["piec"]["do"])

    pola = {
        "tytul": t(tresc["tytul"]),
        "opis": a(tresc["opis"]),
        "robots": "" if tresc.get("indeksowanie") else '<meta name="robots" content="noindex, nofollow">\n',
        "zasoby": z,
        "nazwa": t(tresc["nazwa"]),
        "napis1": t(gora["wielkie_napisy"][0]),
        "napis2": t(gora["wielkie_napisy"][1]),
        "napis3": t(gora["wielkie_napisy"][2]),
        "pizze_gora": pizze_gora,
        "pizza1_nazwa": t(pizze[0]["nazwa"]),
        "pizza1_zdjecie": a(pizze[0]["zdjecie"]),
        "gora_naglowek": t(gora["naglowek"]),
        "gora_podpis": t(gora["podpis"]),
        "temp_od": str(od),
        "temp_do": str(do),
        "temp_roznica": str(do - od),
        "pytanie_naglowek": t(tresc["pytanie"]["naglowek"]),
        "pytanie_podpis": t(tresc["pytanie"]["podpis"]),
        "karta_tytul": t(karta["tytul"]),
        "karta_podpis": t(karta["podpis"]),
        "karta_pozycje": pozycje,
        "karta_uwaga": t(karta["uwaga"]),
        "manifest_naglowek": t(tresc["manifest"]["naglowek"]),
        "manifest_tekst": t(tresc["manifest"]["tekst"]),
        "manifest_tabela": tabela,
        "ciasto_liczba": t(tresc["ciasto"]["liczba"]),
        "ciasto_jednostka": t(tresc["ciasto"]["jednostka"]),
        "ciasto_haslo": t(tresc["ciasto"]["haslo"]),
        "ciasto_bok": t("\n".join(tresc["ciasto"]["bok"])),
        "sekwencja_naglowek": t(tresc["sekwencja"]["naglowek"]),
        "kontakt_naglowek": t(kontakt["naglowek"]),
        "kontakt_przyciski": "\n".join(przyciski),
        "kontakt_godziny": godziny,
        "kontakt_adres": t("\n".join(kontakt["adres"])),
        "kontakt_uwaga": t(kontakt["uwaga"]),
        "koniec_haslo": t(koniec["haslo"]),
        "koniec_pizza": a(koniec["pizza"]),
        "koniec_dopisek": t(koniec["dopisek"]),
        "js_nazwy": json.dumps([p["nazwa"] for p in pizze], ensure_ascii=False).replace("</", "<\\/"),
        "js_zmiany": json.dumps(_zmiany(len(pizze))),
    }
    for k, r in enumerate(gora["rozdzialy"], 1):
        pola[f"r{k}_naglowek"], pola[f"r{k}_podpis"] = t(r["naglowek"]), t(r["podpis"])
    for k, kadr in enumerate(tresc["sekwencja"]["kadry"], 1):
        pola[f"k{k}_etykieta"], pola[f"k{k}_opis"] = t(kadr["etykieta"]), t(kadr["opis"])

    szablon = SZABLON.read_text(encoding="utf-8")
    brak = set(re.findall(r"\{\{([a-z0-9_]+)\}\}", szablon)) - set(pola)
    if brak:
        raise KeyError(f"szablon ma pola bez treści: {sorted(brak)}")
    strona = re.sub(r"\{\{([a-z0-9_]+)\}\}", lambda m: pola[m.group(1)], szablon)
    pathlib.Path(wyjscie).write_text(strona, encoding="utf-8")
    return strona

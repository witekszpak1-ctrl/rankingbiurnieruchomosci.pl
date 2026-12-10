#!/usr/bin/env python3
"""Demo pizzerii w stylu "3D pizza" (demo-wspolne/styl3d_pizza.py, Witek 10.12.2026).
Treść: tresc.json (obok). Wynik: public/demo/pizzeria.html, adres flyilo.com/demo/pizzeria.
Zdjęcia: public/demo/pizzeria/ (wycinane narzędziem demo-wspolne/wytnij_3d.py).

Uruchomienie z dowolnego katalogu:  python3 apps/strony/scripts/demo-pizzeria/build.py
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / "demo-wspolne"))
import styl3d_pizza  # noqa: E402

tresc = json.loads((ROOT / "tresc.json").read_text(encoding="utf-8"))
DEMO = ROOT.parent.parent / "public" / "demo"
wyjscie = DEMO / tresc["plik"]
styl3d_pizza.zbuduj(tresc, wyjscie)

# każde zdjęcie wymienione w treści musi leżeć w katalogu zdjęć
zdjecia = [p["zdjecie"] for p in tresc["gora"]["pizze"]] + [p["zdjecie"] for p in tresc["karta"]["pozycje"]] + [tresc["koniec"]["pizza"]]
brak = [z for z in zdjecia if not (DEMO / tresc["zasoby"] / z).is_file()]
if brak:
    sys.exit(f"Brakuje zdjęć w {DEMO / tresc['zasoby']}: {', '.join(brak)}")
print(f"Zapisano {wyjscie} ({wyjscie.stat().st_size // 1024} KB)")

"""Liczby wyszukiwań dla fraz flyilo z zakładki "Pytania na bloga" (apps/geo/lib/dane/pytania-flyilo.json).

Zgoda właściciela w wątku 31.12.2026, koszt ok. 0,4 USD, twardy limit BUDGET_USD. Uruchamiane w kontenerze robota
(tam są dane DataForSEO), wynik (JSON) na wyjściu, postęp na stderr:

    docker cp flyilo_wolumeny.py <robot>:/tmp/ i docker cp pytania-flyilo.json <robot>:/tmp/
    docker exec <robot> python3 /tmp/flyilo_wolumeny.py /tmp/pytania-flyilo.json > wolumeny.json

Płatne: DataForSEO Labs keyword_overview, do 700 fraz na zapytanie. Hasła nigdy nie są wypisywane.
Wynik wczytuje apps/geo/scripts/flyilo-wolumeny-import.py.
"""

from __future__ import annotations

import json
import os
import sys
from datetime import datetime, timezone

from katalog_worker.dataforseo import LANGUAGE, LOCATION_POLAND, DataForSeoClient, DataForSeoError, load_credentials

BUDGET_USD = 0.7
BATCH = 700


def log(*parts) -> None:
    print(*parts, file=sys.stderr, flush=True)


def phrases(data: dict) -> list[str]:
    """Frazy bez liczby, w granicach DataForSEO (80 znaków, 10 słów), bez znaków, których Google Ads nie przyjmuje."""
    out = dict.fromkeys(p["k"] for t in data["topics"] for p in t["phrases"] if p.get("v") is None)
    return [k for k in out if len(k) <= 80 and len(k.split()) <= 10 and not set(k) & set(",!@%^()={}~`<>?\\|―‐")]


def row(item: dict) -> dict | None:
    info, props = item.get("keyword_info") or {}, item.get("keyword_properties") or {}
    volume, diff = info.get("search_volume"), props.get("keyword_difficulty")
    if not item.get("keyword") or not isinstance(volume, (int, float)):
        return None
    months = [int(m.get("search_volume") or 0) for m in info.get("monthly_searches") or [] if isinstance(m, dict)][:12]
    return {"k": str(item["keyword"]).lower(), "v": int(volume), "d": int(diff) if isinstance(diff, (int, float)) else None, "m": months}


def main() -> int:
    with open(sys.argv[1], encoding="utf-8") as fh:
        todo = phrases(json.load(fh))
    creds = load_credentials()
    if creds is None:
        log("brak danych DataForSEO")
        return 2
    repo = None
    if os.environ.get("DATABASE_URL"):
        from katalog_worker.db import connect
        from katalog_worker.repo import Repo

        repo = Repo(connect())
    dfs = DataForSeoClient(creds)
    rows: list[dict] = []
    notes: list[str] = []
    try:
        for i in range(0, len(todo), BATCH):
            if dfs.cost_usd + 0.1 > BUDGET_USD:
                notes.append("limit kosztu, reszta pominięta")
                break
            result = dfs.labs("/dataforseo_labs/google/keyword_overview/live",
                              {"keywords": todo[i:i + BATCH], "location_code": LOCATION_POLAND, "language_code": LANGUAGE})
            rows += [r for r in map(row, result.get("items") or []) if r]
            log(f"{min(i + BATCH, len(todo))}/{len(todo)}: {len(rows)} z liczbą, koszt {dfs.cost_usd:.3f} USD")
    except DataForSeoError as exc:
        notes.append(str(exc)[:200])
    finally:
        if repo and dfs.usage():
            repo.api_usage_add(dfs.usage())
    print(json.dumps({"checked_at": datetime.now(timezone.utc).isoformat(timespec="seconds"), "asked": len(todo),
                      "cost_usd": round(dfs.cost_usd, 4), "notes": notes, "rows": rows}, ensure_ascii=False))
    return 0 if rows else 1


if __name__ == "__main__":
    sys.exit(main())

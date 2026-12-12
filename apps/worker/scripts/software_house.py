"""Jednorazowe badanie fraz dla firmy robiącej aplikacje webowe, CRM-y, oprogramowanie na zamówienie i strony (flyilo).

Prośba właściciela z 12.12.2026: zakładka w AI Stats (/admin/seo/software-house) z frazami, konkurencją i wzrostem
miesiąc po miesiącu za ostatni rok. Uruchamiane w kontenerze robota (tam są dane DataForSEO i klucz LiteScrape):

    docker exec -i <robot> python3 - < apps/worker/scripts/software_house.py > software-house.json

albo bez serwera i bez Maca: GitHub Actions "software-house-badanie" (klucze z sekretów DATAFORSEO_LOGIN,
DATAFORSEO_PASSWORD, LITESCRAPE_API_KEY), które od razu wczytuje wynik do zakładki i wdraża.

Płatne: DataForSEO Labs (keyword_suggestions dla każdego słowa, serp_competitors raz) i LiteScrape (wyniki Google dla
najpopularniejszych fraz). Twardy limit kosztu DataForSEO: BUDGET_USD. Zużycie trafia do liczników /admin/koszty.
Wynik (JSON) na standardowe wyjście, postęp na stderr. Hasła i klucze nigdy nie są wypisywane.
"""

from __future__ import annotations

import json
import re
import sys
from datetime import datetime, timezone
from urllib.parse import urlparse

from katalog_worker.dataforseo import (LANGUAGE, LOCATION_POLAND, DataForSeoClient, DataForSeoError,
                                       DataForSeoUnavailable, load_credentials)
import os

BUDGET_USD = 2.0
SUGGEST_LIMIT = 300
SERP_TOP = 25  # ile najpopularniejszych fraz sprawdzić w Google przez LiteScrape

# Grupa -> słowa, od których DataForSEO podpowiada frazy (frazy zawierające to słowo).
GROUPS: dict[str, list[str]] = {
    "Software house": ["software house", "firma programistyczna", "firma it"],
    "Aplikacje webowe": ["aplikacja webowa", "aplikacje webowe", "aplikacja internetowa"],
    "CRM": ["system crm", "program crm", "crm dla firm", "crm"],
    "Oprogramowanie na zamówienie": ["oprogramowanie na zamówienie", "aplikacja na zamówienie",
                                     "dedykowane oprogramowanie", "system dla firmy"],
    "Strony internetowe": ["strony internetowe", "strona internetowa", "tworzenie stron internetowych",
                           "projektowanie stron internetowych"],
}
# Nie szuka firmy: praca, nauka, pobieranie gotowców, definicje.
NOT_A_CLIENT = re.compile(
    r"\b(praca|pracy|oferty pracy|zarobki|wynagrodzenie|kurs|kursy|szkolenie|studia|egzamin|staz|staż|"
    r"darmowy|darmowa|za darmo|free|download|pobierz|chomikuj|wikipedia|co to|co to jest|definicja|"
    r"wordpress theme|szablon|szablony|praca dyplomowa|licencjacka|magisterska)\b")
# Tylko te znaczenia "crm" i "firma it", które dotyczą programów.
CRM_NOISE = re.compile(r"\b(crm\s*(?:kalisz|krosno|grudziądz)|centrum rozwoju|cmr)\b")


def log(*parts) -> None:
    print(*parts, file=sys.stderr, flush=True)


def norm(text: str) -> str:
    return " ".join(str(text or "").lower().split())[:200]


def months_of(info: dict) -> list[dict]:
    rows = [m for m in info.get("monthly_searches") or [] if isinstance(m, dict) and m.get("year")]
    rows.sort(key=lambda m: (m["year"], m.get("month") or 0))
    return [{"m": f"{m['year']}-{int(m.get('month') or 0):02d}", "v": int(m.get("search_volume") or 0)} for m in rows][-12:]


def parse(item: dict, group: str) -> dict | None:
    keyword = norm(item.get("keyword"))
    if not keyword or NOT_A_CLIENT.search(keyword) or CRM_NOISE.search(keyword):
        return None
    info = item.get("keyword_info") or {}
    props = item.get("keyword_properties") or {}
    volume = info.get("search_volume")
    if not isinstance(volume, (int, float)) or volume <= 0:
        return None
    diff, cpc = props.get("keyword_difficulty"), info.get("cpc")
    return {
        "keyword": keyword,
        "group": group,
        "volume": int(volume),
        "difficulty": max(0, min(100, int(diff))) if isinstance(diff, (int, float)) else None,
        "cpc_usd": round(float(cpc), 2) if isinstance(cpc, (int, float)) else None,
        "competition": info.get("competition_level"),
        "intent": ((item.get("search_intent_info") or {}).get("main_intent") or None),
        "months": months_of(info),
    }


def domain_of(url: str) -> str:
    host = urlparse(url if "//" in url else f"https://{url}").netloc.lower()
    return host[4:] if host.startswith("www.") else host


def main() -> int:
    creds = load_credentials()
    if creds is None:
        log("brak danych DataForSEO")
        return 2
    # Na serwerze (DATABASE_URL) liczniki kosztów idą do bazy, w GitHub Actions (same klucze z sekretów) bez bazy.
    repo = None
    if os.environ.get("DATABASE_URL"):
        from katalog_worker.db import connect
        from katalog_worker.repo import Repo

        repo = Repo(connect())
    used, limit = repo.api_usage_status("dataforseo") if repo else (0, None)
    dfs = DataForSeoClient(creds, budget=None if limit is None else max(0, limit - used))
    notes: list[str] = []
    rows: dict[str, dict] = {}

    def labs(path: str, body: dict) -> dict | None:
        if dfs.cost_usd + 0.05 > BUDGET_USD:
            notes.append(f"limit {BUDGET_USD} USD, reszta pominięta")
            return None
        try:
            return dfs.labs(path, {**body, "location_code": LOCATION_POLAND, "language_code": LANGUAGE})
        except DataForSeoUnavailable:
            raise
        except DataForSeoError as exc:
            notes.append(str(exc)[:200])
            return None

    try:
        for group, seeds in GROUPS.items():
            for seed in seeds:
                result = labs("/dataforseo_labs/google/keyword_suggestions/live",
                              {"keyword": seed, "limit": SUGGEST_LIMIT, "include_seed_keyword": True,
                               "order_by": ["keyword_info.search_volume,desc"]})
                got = 0
                for item in (result or {}).get("items") or []:
                    row = parse(item, group)
                    if row and row["keyword"] not in rows:
                        rows[row["keyword"]] = row
                        got += 1
                log(f"{seed}: {got} fraz, koszt {dfs.cost_usd:.3f} USD")

        top = sorted(rows.values(), key=lambda r: -r["volume"])
        competitors: list[dict] = []
        result = labs("/dataforseo_labs/google/serp_competitors/live",
                      {"keywords": [r["keyword"] for r in top[:200]], "limit": 60, "item_types": ["organic"]})
        for item in (result or {}).get("items") or []:
            domain = domain_of(str(item.get("domain") or ""))
            if not domain:
                continue
            competitors.append({
                "domain": domain,
                "avg_position": round(float(item.get("avg_position") or 0), 1),
                "keywords": int(item.get("keywords_count") or 0),
                "etv": round(float(item.get("etv") or 0)),
                "visibility": round(float(item.get("visibility") or 0), 3),
            })
        log(f"konkurencja: {len(competitors)} domen, koszt {dfs.cost_usd:.3f} USD")
    except DataForSeoUnavailable as exc:
        notes.append(str(exc)[:200])
        top, competitors = sorted(rows.values(), key=lambda r: -r["volume"]), []
    finally:
        if dfs.usage() and repo:
            repo.api_usage_add(dfs.usage())

    # Kto jest dziś w Google na najpopularniejsze frazy (LiteScrape).
    serp: list[dict] = []
    try:
        from katalog_worker.litescrape import LiteScrapeClient, LiteScrapeError, open_client

        if repo:
            client, _config = open_client(repo)
        else:
            key = os.environ.get("LITESCRAPE_API_KEY", "").strip()
            client = LiteScrapeClient(key, budget=SERP_TOP * 2) if key else None
        if client is None:
            notes.append("brak klucza LiteScrape, wyniki Google pominięte")
        else:
            try:
                for r in top[:SERP_TOP]:
                    try:
                        data = client.search(r["keyword"])
                    except LiteScrapeError as exc:
                        notes.append(f"LiteScrape {r['keyword']}: {str(exc)[:120]}")
                        continue
                    results = []
                    for pos, o in enumerate(data.get("organic_results") or [], start=1):
                        link = str(o.get("displayed_link") or o.get("link") or "")
                        domain = domain_of(link.split(" ")[0].split("›")[0].strip())
                        if domain and "google." not in domain:
                            results.append({"pos": pos, "domain": domain, "title": str(o.get("title") or "")[:120]})
                    serp.append({"keyword": r["keyword"], "results": results[:10]})
                    log(f"Google: {r['keyword']} ({len(results)})")
            finally:
                if client.usage() and repo:
                    repo.api_usage_add(client.usage())
    except Exception as exc:  # noqa: BLE001 - wyniki Google są dodatkiem, nie blokują badania
        notes.append(f"LiteScrape: {str(exc)[:160]}")

    out = {
        "checked_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source": "DataForSEO Labs (Google Polska, język polski) i LiteScrape (wyniki Google)",
        "cost_usd": round(dfs.cost_usd, 4),
        "groups": list(GROUPS),
        "keywords": top,
        "competitors": competitors,
        "serp": serp,
        "notes": notes,
    }
    print(json.dumps(out, ensure_ascii=False))
    log(f"gotowe: {len(top)} fraz, {len(competitors)} konkurentów, {len(serp)} wyników Google, {dfs.cost_usd:.3f} USD")
    return 0


if __name__ == "__main__":
    sys.exit(main())

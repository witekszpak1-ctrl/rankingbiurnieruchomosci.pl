"""Badanie fraz w Google dla wszystkich portali (życzenie właściciela z 1.12.2026), przez DataForSEO Labs.

Dwa rodzaje płatnych zapytań: keyword_suggestions (frazy zawierające nasze słowa, np. "biuro nieruchomości ...") i
keyword_overview (nasze frazy z miastami, w których mamy firmy). Przy każdej frazie zapisujemy liczbę wyszukiwań,
trudność, intencję i adres naszej strony, która na nią odpowiada (null = nie mamy). Twardy limit kosztu na przebieg:
przed każdym zapytaniem liczymy najgorszy możliwy koszt i gdy się nie mieści, kończymy.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from pathlib import Path

from .dataforseo import LANGUAGE, LOCATION_POLAND, DataForSeoError, DataForSeoUnavailable
from .geo_measure import GeoStore, fold
from .geo_ranking import locatives, ranking_configs

TASK_USD = 0.012  # cennik DataForSEO Labs z 1.12.2026
ITEM_USD = 0.00012
SUGGEST_LIMIT = 500
OVERVIEW_BATCH = 700
DEFAULT_BUDGET_USD = 3.0  # limit właściciela na pierwszą rundę
SUGGEST_PATH = "/dataforseo_labs/google/keyword_suggestions/live"
OVERVIEW_PATH = "/dataforseo_labs/google/keyword_overview/live"
# Szukający pracy albo kursu nie szuka firmy z rankingu.
_NOT_FOR_RANKING = re.compile(r"\b(praca|pracy|prace|kurs|kursy|egzamin|staz|wynagrodzenie|zarobki|studia)\b")
# Nasze strony o Tajlandii (db/geo/0017, panel: apps/geo/lib/own-sites.ts). Frazy zbiera i filtruje Claude Code
# jednorazowo; tu są tylko wczytywane. Wyjątek: own_research (Magnolia po angielsku, na końcu pliku).
OWN_SITES = ("witek", "magnolia", "prime-us", "prime-th")


def worst_cost(items: int) -> float:
    return TASK_USD + items * ITEM_USD


@dataclass
class Portal:
    slug: str
    seeds: list[str]
    general: list[str]  # frazy ogólne z panelu (liczbę wyszukiwań chcemy znać zawsze)
    cities: list[dict] = field(default_factory=list)  # {"name", "slug"}
    core: str = ""


def core_phrase(ranking_phrase: str) -> str:
    """"najlepsze biuro nieruchomości" -> "biuro nieruchomości"."""
    return re.sub(r"^najlepsz\w*\s+", "", ranking_phrase.strip(), flags=re.I)


def seeds_for(core: str, synonyms: list[str], general: list[str]) -> list[str]:
    """Rdzeń branży, jej liczba mnoga (z fraz ogólnych panelu) i jeden synonim."""
    plural = next((g for g in general if not fold(g).startswith(("ranking", "najlep"))), None)
    synonym = next((s for s in synonyms if fold(s) != fold(core)), None)
    return list(dict.fromkeys(s for s in (core, plural, synonym) if s))


def load_portals(conn, only: str | None = None) -> list[Portal]:
    phrases = GeoStore(conn).ranking_phrases() or []
    portals = []
    for config in ranking_configs(only):
        core = core_phrase(config.geo_ranking.phrase)
        general = [p["template"] for p in phrases if p["industry"] == config.slug and p["kind"] == "ogolna"]
        rows = conn.execute(
            """select c.name, c.slug, count(*) as listings
                 from listings l join cities c on c.id = l.city_id join verticals v on v.id = l.vertical_id
                where l.status = 'published' and v.slug = %s
                group by c.name, c.slug order by listings desc, c.name""",
            (config.slug,)).fetchall()
        conn.commit()
        portals.append(Portal(config.slug, seeds_for(core, config.search.synonyms, general), general,
                              [{"name": r["name"], "slug": r["slug"]} for r in rows], core))
    return portals


class PageMatcher:
    """Która nasza strona odpowiada na frazę: strona miasta, strona główna (frazy ogólne) albo żadna."""

    def __init__(self, portal: Portal) -> None:
        odmiana = locatives()
        forms: dict[str, tuple[str, str]] = {}
        for city in portal.cities:
            names = {city["name"], re.sub(r"^(w|we|na)\s+", "", odmiana.get(city["name"], city["name"]))}
            for name in names:
                folded = " ".join(re.findall(r"[a-z0-9]+", fold(name)))
                if len(folded) >= 3:
                    forms.setdefault(folded, (city["name"], city["slug"]))
        # dłuższe nazwy najpierw ("zielona gora" przed "gora")
        self._cities = sorted(forms.items(), key=lambda kv: -len(kv[0]))
        self._general = {self._norm(x) for x in [*portal.general, *portal.seeds, portal.core]}
        self._stems = {t[:5] for t in self._norm(portal.core).split() if len(t) >= 4}

    @staticmethod
    def _norm(text: str) -> str:
        return " ".join(re.findall(r"[a-z0-9]+", fold(text)))

    def match(self, keyword: str) -> tuple[str | None, str | None]:
        """(nazwa miasta albo None, ścieżka naszej strony albo None)."""
        norm = self._norm(keyword)
        city = next(((name, slug) for form, (name, slug) in self._cities if f" {form} " in f" {norm} "), None)
        if _NOT_FOR_RANKING.search(norm):
            return (city[0] if city else None), None
        if city:
            return city[0], f"/{city[1]}"
        words = set(norm.split())
        ranking_like = norm.startswith(("ranking", "najlep")) and any(w.startswith(st) for st in self._stems for w in words)
        return None, "/" if norm in self._general or ranking_like else None


def parse_item(item: dict) -> dict | None:
    keyword = " ".join(str(item.get("keyword") or "").lower().split())[:200]
    if not keyword:
        return None
    info = item.get("keyword_info") or {}
    props = item.get("keyword_properties") or {}
    months = sorted((m for m in info.get("monthly_searches") or [] if isinstance(m, dict) and m.get("year")),
                    key=lambda m: (m["year"], m.get("month") or 0))
    volume, difficulty, cpc = info.get("search_volume"), props.get("keyword_difficulty"), info.get("cpc")
    return {
        "keyword": keyword,
        "core_keyword": (str(props.get("core_keyword") or "")[:200] or None),
        "search_volume": int(volume) if isinstance(volume, (int, float)) else None,
        "difficulty": max(0, min(100, int(difficulty))) if isinstance(difficulty, (int, float)) else None,
        "cpc_usd": round(float(cpc), 2) if isinstance(cpc, (int, float)) and cpc < 100_000 else None,
        "intent": (str((item.get("search_intent_info") or {}).get("main_intent") or "")[:40] or None),
        "trend": [int(m.get("search_volume") or 0) for m in months][-12:],
    }


def save(conn, portal: Portal, matcher: PageMatcher, items: list[dict], source: str) -> int:
    """Zapisuje frazy, które ktoś faktycznie wpisuje. Zwraca liczbę zapisanych."""
    saved = 0
    with conn.transaction():
        for raw in items:
            row = parse_item(raw)
            if row is None or not row["search_volume"]:
                continue
            city, path = matcher.match(row["keyword"])
            conn.execute(
                """insert into geo.keywords (industry, keyword, core_keyword, search_volume, difficulty, cpc_usd, intent,
                       trend, city, page_path, source)
                   values (%(industry)s, %(keyword)s, %(core_keyword)s, %(search_volume)s, %(difficulty)s, %(cpc_usd)s,
                       %(intent)s, %(trend)s, %(city)s, %(page_path)s, %(source)s)
                   on conflict (industry, keyword) do update set core_keyword = excluded.core_keyword,
                       search_volume = excluded.search_volume, difficulty = excluded.difficulty,
                       cpc_usd = excluded.cpc_usd, intent = excluded.intent, trend = excluded.trend,
                       city = excluded.city, page_path = excluded.page_path, checked_at = now()""",
                {**row, "industry": portal.slug, "city": city, "page_path": path, "source": source})
            saved += 1
    conn.commit()
    return saved


def _file_row(raw: dict) -> dict | None:
    keyword = " ".join(str(raw.get("keyword") or "").lower().split())[:200]
    volume, difficulty, cpc = raw.get("search_volume"), raw.get("difficulty"), raw.get("cpc_usd")
    if not keyword or not isinstance(volume, int) or volume <= 0:
        return None
    path = str(raw.get("page_path") or "")
    return {
        "keyword": keyword,
        "core_keyword": str(raw.get("core_keyword") or "")[:200] or None,
        "search_volume": volume,
        "difficulty": max(0, min(100, int(difficulty))) if isinstance(difficulty, (int, float)) else None,
        "cpc_usd": round(float(cpc), 2) if isinstance(cpc, (int, float)) and cpc < 100_000 else None,
        "intent": str(raw.get("intent") or "")[:40] or None,
        "trend": [int(v or 0) for v in raw.get("trend") or []][-12:],
        "page_path": path[:200] if path.startswith("/") else None,
    }


def load_file(conn, path: str) -> dict:
    """Wczytuje frazy naszych stron z pliku {strona: [wiersze]}. Zastępuje poprzednie frazy tej strony."""
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    unknown = sorted(set(data) - set(OWN_SITES))
    if unknown:
        raise ValueError(f"nieznana strona: {', '.join(unknown)}")
    saved = {}
    with conn.transaction():
        for site, raws in data.items():
            rows = {r["keyword"]: {**r, "industry": site} for r in map(_file_row, raws) if r}
            conn.execute("delete from geo.keywords where industry = %s", (site,))
            with conn.cursor() as cur:
                cur.executemany(
                    """insert into geo.keywords (industry, keyword, core_keyword, search_volume, difficulty, cpc_usd, intent,
                           trend, page_path, source)
                       values (%(industry)s, %(keyword)s, %(core_keyword)s, %(search_volume)s, %(difficulty)s, %(cpc_usd)s,
                           %(intent)s, %(trend)s, %(page_path)s, 'podpowiedzi')""",
                    list(rows.values()))
            saved[site] = len(rows)
    conn.commit()
    return saved


def city_keywords(portal: Portal, known: set[str]) -> list[str]:
    """"biuro nieruchomości gdynia" dla każdego miasta z firmami, bez tych, które już przyszły w podpowiedziach."""
    words = (" ".join(f"{portal.core} {c['name']}".lower().split()) for c in portal.cities)
    own = [" ".join(g.lower().split()) for g in portal.general]
    return [k for k in dict.fromkeys([*own, *words]) if k not in known]


def plan(portals: list[Portal]) -> dict:
    suggest = sum(len(p.seeds) for p in portals)
    cities = sum(len(city_keywords(p, set())) for p in portals)
    batches = sum(-(-len(city_keywords(p, set())) // OVERVIEW_BATCH) for p in portals)
    return {
        "portale": {p.slug: {"slowa": p.seeds, "frazy_z_miastami": len(city_keywords(p, set()))} for p in portals},
        "najwyzszy_koszt_usd": round(suggest * worst_cost(SUGGEST_LIMIT) + batches * TASK_USD + cities * ITEM_USD, 2),
    }


def run(conn, client, *, only: str | None = None, budget_usd: float = DEFAULT_BUDGET_USD, dry_run: bool = False) -> dict:
    portals = load_portals(conn, only)
    report: dict = {**plan(portals), "limit_usd": budget_usd, "dry_run": dry_run}
    if dry_run:
        return report

    spent_before = client.cost_usd
    notes: list[str] = []
    saved: dict[str, int] = {p.slug: 0 for p in portals}
    known: dict[str, set[str]] = {p.slug: set() for p in portals}
    matchers = {p.slug: PageMatcher(p) for p in portals}
    estimated = 0.0  # najgorszy koszt wysłanych zapytań, gdyby dostawca nie podał ceny

    def spent() -> float:
        return max(client.cost_usd - spent_before, 0.0)

    def allowed(items: int) -> bool:
        return max(spent(), estimated) + worst_cost(items) <= budget_usd

    def ask(path: str, body: dict, items: int) -> list[dict] | None:
        nonlocal estimated
        if not allowed(items):
            notes.append(f"limit {budget_usd} USD: reszta zapytań pominięta")
            raise StopIteration
        before = client.cost_usd
        try:
            result = client.labs(path, {**body, "location_code": LOCATION_POLAND, "language_code": LANGUAGE})
        except DataForSeoUnavailable:
            raise
        except DataForSeoError as exc:
            notes.append(str(exc)[:200])
            return None
        got = result.get("items") or []
        estimated += (client.cost_usd - before) or worst_cost(len(got))
        return got

    try:
        for portal in portals:
            for seed in portal.seeds:
                items = ask(SUGGEST_PATH, {"keyword": seed, "limit": SUGGEST_LIMIT, "include_seed_keyword": True,
                                           "order_by": ["keyword_info.search_volume,desc"]}, SUGGEST_LIMIT)
                if items is None:
                    continue
                # keyword_overview i suggestions oddają frazę w tym samym układzie
                known[portal.slug].update(" ".join(str(i.get("keyword") or "").lower().split()) for i in items)
                saved[portal.slug] += save(conn, portal, matchers[portal.slug], items, "podpowiedzi")
        for portal in portals:
            words = city_keywords(portal, known[portal.slug])
            for start in range(0, len(words), OVERVIEW_BATCH):
                chunk = words[start:start + OVERVIEW_BATCH]
                items = ask(OVERVIEW_PATH, {"keywords": chunk}, len(chunk))
                if items is not None:
                    saved[portal.slug] += save(conn, portal, matchers[portal.slug], items, "miasta")
    except StopIteration:
        pass
    except DataForSeoUnavailable as exc:
        notes.append(str(exc)[:200])

    report.update(zapisane=saved, koszt_usd=round(spent(), 4), uwagi=notes)
    return report


# Badanie fraz po angielsku dla naszych stron (życzenie Witka z 1.12.2026: Magnolia po angielsku). Te same podpowiedzi
# DataForSEO Labs co dla portali, ale w kilku krajach po angielsku; frazy z krajów sumujemy. Wynik idzie tylko do pliku
# w formacie --import (bez zapisu w bazie), żeby Claude Code mógł go przejrzeć przed wczytaniem.
LANGUAGE_EN = "en"
MARKETS_EN = {"USA": 2840, "Wielka Brytania": 2826, "Australia": 2036, "Tajlandia": 2764}
OWN_SEEDS_EN = {
    # Magnolia Villas: wille z basenem do wynajęcia w Ban Tai, południe Koh Samui, także na długie pobyty.
    "magnolia": ["koh samui", "koh samui villa", "koh samui villa rental", "koh samui long term rental",
                 "living in koh samui", "ban tai koh samui"],
}


def own_plan(site: str, markets: dict[str, int] | None = None) -> dict:
    seeds = OWN_SEEDS_EN.get(site)
    if not seeds:
        raise ValueError(f"brak słów po angielsku dla strony: {site} (są: {', '.join(OWN_SEEDS_EN)})")
    markets = markets or MARKETS_EN
    tasks = len(seeds) * len(markets)
    return {"strona": site, "jezyk": LANGUAGE_EN, "kraje": list(markets), "slowa": seeds, "zapytan": tasks,
            "najwyzszy_koszt_usd": round(tasks * worst_cost(SUGGEST_LIMIT), 2)}


def merge_markets(found: list[dict]) -> list[dict]:
    """Ta sama fraza z kilku krajów: wyszukiwania i trend sumujemy, trudność i CPC bierzemy najwyższe."""
    out: dict[str, dict] = {}
    for row in found:
        have = out.get(row["keyword"])
        if have is None:
            out[row["keyword"]] = {**row, "trend": list(row["trend"]), "_top": row["search_volume"]}
            continue
        if row["search_volume"] > have["_top"]:
            have.update(core_keyword=row["core_keyword"] or have["core_keyword"], intent=row["intent"] or have["intent"],
                        _top=row["search_volume"])
        have["search_volume"] += row["search_volume"]
        for field_name in ("difficulty", "cpc_usd"):
            values = [v for v in (have[field_name], row[field_name]) if v is not None]
            have[field_name] = max(values) if values else None
        a, b = have["trend"], row["trend"]
        n = max(len(a), len(b))
        a, b = [0] * (n - len(a)) + a, [0] * (n - len(b)) + b
        have["trend"] = [x + y for x, y in zip(a, b)]
    rows = [{k: v for k, v in r.items() if k != "_top"} for r in out.values()]
    return sorted(rows, key=lambda r: (-r["search_volume"], r["keyword"]))


def own_research(client, site: str, out_path: str, *, budget_usd: float = DEFAULT_BUDGET_USD,
                 markets: dict[str, int] | None = None) -> dict:
    """Płatne podpowiedzi po angielsku dla naszej strony. Zapisuje plik {strona: [frazy]} dla --import."""
    report = {**own_plan(site, markets), "limit_usd": budget_usd}
    markets = markets or MARKETS_EN
    spent_before, estimated, notes, found = client.cost_usd, 0.0, [], []
    per_market: dict[str, int] = {}
    jobs = [(country, location, seed) for country, location in markets.items() for seed in report["slowa"]]
    for country, location, seed in jobs:
        if max(client.cost_usd - spent_before, estimated) + worst_cost(SUGGEST_LIMIT) > budget_usd:
            notes.append(f"limit {budget_usd} USD: reszta zapytań pominięta")
            break
        before = client.cost_usd
        try:
            result = client.labs(SUGGEST_PATH, {"keyword": seed, "limit": SUGGEST_LIMIT, "include_seed_keyword": True,
                                                "order_by": ["keyword_info.search_volume,desc"],
                                                "location_code": location, "language_code": LANGUAGE_EN})
        except DataForSeoUnavailable as exc:
            notes.append(str(exc)[:200])
            break
        except DataForSeoError as exc:
            notes.append(str(exc)[:200])
            continue
        items = result.get("items") or []
        estimated += (client.cost_usd - before) or worst_cost(len(items))
        rows = [r for r in map(parse_item, items) if r and r["search_volume"]]
        per_market[country] = per_market.get(country, 0) + len(rows)
        found.extend(rows)
    rows = merge_markets(found)
    Path(out_path).write_text(json.dumps({site: rows}, ensure_ascii=False), encoding="utf-8")
    report.update(frazy=len(rows), z_krajow=per_market, plik=out_path,
                  koszt_usd=round(max(client.cost_usd - spent_before, 0.0), 4), uwagi=notes)
    return report

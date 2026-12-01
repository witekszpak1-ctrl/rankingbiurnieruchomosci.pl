"""Cykliczny pomiar widoczności w AI dla wszystkich portali, co tydzień (życzenie właściciela z 1.12.2026).

Pytania: "<fraza> w <mieście>" (bez odmiany: "<fraza> <miasto>") dla każdego miasta, w którym portal ma firmę, i
"<fraza> w województwie ..." dla 16 województw. Przy każdej odpowiedzi zapisujemy, które z NASZYCH portali się w niej
pokazują (link w źródłach z numerem kolejnym albo domena w tekście) i które firmy z katalogu, w jakiej kolejności,
także z wizytówek ChatGPT.

Silniki: Gemini, Google AI Mode, AI Overview i Bing AI Mode przez LiteScrape, ChatGPT przez DataForSEO (dataforseo.py),
Claude przez API Anthropic (claude_measure.py). Silnik bez danych dostępu jest pomijany. Gemini nie podaje źródeł.
Zapytania sieciowe idą równolegle w wątkach, a z bazy korzysta tylko wątek główny. Zadanie można uruchamiać częściej:
pyta tylko o to, co nie ma udanego pomiaru z ostatnich `every_days` dni kalendarzowych (czas polski).
"""

from __future__ import annotations

import re
import time
from collections import Counter, deque
from concurrent.futures import FIRST_COMPLETED, ThreadPoolExecutor, wait
from dataclasses import dataclass
from collections.abc import Callable

from .claude_measure import ClaudeError, ClaudeUnavailable
from .dataforseo import COST_STANDARD_USD, PENDING_CODES, DataForSeoError, DataForSeoUnavailable, MAX_TASKS_PER_POST, chatgpt_task
from .geo_measure import (
    PLATFORMS, GeoStore, PlanItem, add_card_mentions, city_places, extract_mentions, fold, measure_item, parse_chatgpt,
    parse_claude, platform_cache_key,
)
from .litescrape import LiteScrapeError, LiteScrapeUnavailable
from .verticals import load_vertical, repo_root, verticals_dir

SERVICE = "ranking"
CHATGPT = "chatgpt"
LITESCRAPE_PLATFORMS = ("gemini", "google_ai_mode", "google_ai_overview", "bing_ai_mode")
CLAUDE = "claude"
ALL_ENGINES = (*LITESCRAPE_PLATFORMS, CHATGPT, CLAUDE)
LITESCRAPE_COST_USD = 0.00015
CLAUDE_COST_ESTIMATE_USD = 0.0115  # Haiku 5.5: jedno wyszukiwanie i tokeny
BREAKER_THRESHOLD = 40  # przy wielu wątkach pięć błędów z rzędu to za mało, żeby uznać awarię
CLAUDE_WORKERS = 3  # limit zapytań konta Anthropic jest niższy niż LiteScrape
BREAK_AFTER = 15  # tyle kolejnych awarii jednego silnika kończy pytania do niego w tym przebiegu

# województwo -> miejscownik ("w województwie mazowieckim")
VOIVODESHIPS = {
    "dolnośląskie": "dolnośląskim", "kujawsko-pomorskie": "kujawsko-pomorskim", "lubelskie": "lubelskim",
    "lubuskie": "lubuskim", "łódzkie": "łódzkim", "małopolskie": "małopolskim", "mazowieckie": "mazowieckim",
    "opolskie": "opolskim", "podkarpackie": "podkarpackim", "podlaskie": "podlaskim", "pomorskie": "pomorskim",
    "śląskie": "śląskim", "świętokrzyskie": "świętokrzyskim", "warmińsko-mazurskie": "warmińsko-mazurskim",
    "wielkopolskie": "wielkopolskim", "zachodniopomorskie": "zachodniopomorskim",
}


def ranking_configs(only: str | None = None) -> list:
    """Portale z frazą pomiaru (geo_ranking w vertical.yaml)."""
    slugs = [only] if only else sorted(p.parent.name for p in verticals_dir().glob("*/vertical.yaml"))
    # Nieruchomości pierwsze: gdy przebieg przerwie limit czasu, główny portal ma komplet.
    slugs.sort(key=lambda s: (s != "nieruchomosci", s))
    return [v for v in (load_vertical(s) for s in slugs) if v.geo_ranking]


def locatives() -> dict[str, str]:
    """Miasto -> "w Katowicach" ze słownika portali (apps/web/lib/cities.ts), jedno źródło dla stron i pomiaru."""
    try:
        source = (repo_root() / "apps" / "web" / "lib" / "cities.ts").read_text(encoding="utf-8")
        body = source[source.index("const LOCATIVE"):source.index("export function inCity")]
    except (OSError, ValueError):
        return {}
    return dict(re.findall(r'"([^"\n]+)":\s*"((?:we|w|na) [^"\n]+)"', body))


def own_domains_in_text(answer: str, domains) -> list[str]:
    """Które z naszych domen padają w treści odpowiedzi. Same słowa "ranking biur nieruchomości" nie wystarczą."""
    folded = fold(answer or "")
    return sorted(d for d in domains if d.split(".")[0] in folded)


def _item(text: str, city: str, city_id: str | None, region: str | None, industry: str, platform: str,
          every_days: int) -> PlanItem:
    return PlanItem(city, city_id, text, "recommendation", industry, platform, platform_cache_key(text, platform),
                    every_days=every_days, region=region, service=SERVICE)


def default_phrases(config) -> list[dict]:
    """Frazy bez ustawień w panelu: miasta i województwa co tydzień (fraza z vertical.yaml)."""
    base = config.geo_ranking.phrase
    return [{"industry": config.slug, "kind": "wojewodztwo", "template": base + " {województwo}", "every_days": 7},
            {"industry": config.slug, "kind": "miasto", "template": base + " {miasto}", "every_days": 7}]


def portal_items(config, cities: list[dict], platforms: list[str], phrases: list[dict] | None = None) -> list[PlanItem]:
    """Pytania jednego portalu: najpierw frazy ogólne, potem województwa i miasta od największej liczby firm."""
    odmiana = locatives()
    phrases = default_phrases(config) if phrases is None else phrases
    mine = [p for p in phrases if p["industry"] == config.slug and p.get("active", True)]
    prompts = []
    for kind in ("ogolna", "wojewodztwo", "miasto"):
        for p in (x for x in mine if x["kind"] == kind):
            days = int(p["every_days"])
            if kind == "ogolna":
                prompts.append((p["template"], "", None, None, days))
            elif kind == "wojewodztwo":
                prompts += [(p["template"].replace("{województwo}", f"w województwie {loc}"), "", None, name, days)
                            for name, loc in VOIVODESHIPS.items()]
            else:
                prompts += [(p["template"].replace("{miasto}", odmiana.get(c["name"], c["name"])), c["name"], c["id"],
                             None, days) for c in cities]
    return [_item(text, city, city_id, region, config.slug, platform, days)
            for text, city, city_id, region, days in prompts for platform in platforms]


def interleave(groups: list[list[PlanItem]]) -> list[PlanItem]:
    """Po jednym pytaniu z każdego portalu na zmianę, żeby przerwany przebieg nie pominął całych portali."""
    longest = max((len(g) for g in groups), default=0)
    return [g[i] for i in range(longest) for g in groups if i < len(g)]


class Saver:
    """Zapis wyników w wątku głównym, z listą firm trzymaną w pamięci na czas przebiegu."""

    def __init__(self, conn, configs) -> None:
        self.stores = {c.slug: GeoStore(conn, c.slug) for c in configs}
        self.own = frozenset(c.geo_ranking.domain for c in ranking_configs())  # wszystkie nasze, też przy --only
        self._brands: dict[tuple[str, str | None], list] = {}
        self.common = GeoStore(conn).common_words()
        self.stats: dict[str, Counter] = {}

    def brands(self, item: PlanItem) -> list:
        key = (item.industry, item.city_id)
        if key not in self._brands:
            store = self.stores[item.industry]
            self._brands[key] = store.known_brands(item.city_id) if item.city_id else store.all_brands()
        return self._brands[key]

    def _count(self, item: PlanItem) -> Counter:
        return self.stats.setdefault(f"{item.industry}:{item.platform}", Counter())

    def done(self, item: PlanItem, parsed) -> None:
        places = city_places(item.city, item.industry) if item.city else [item.region or ""]
        mentions = extract_mentions(parsed.answer_text, parsed.highlighted, self.brands(item), parsed.citations, places,
                                    self.common)
        mentions = add_card_mentions(mentions, parsed.cards, self.brands(item), places, self.common)
        card_sites = " ".join(c.get("domain") or "" for c in parsed.cards)
        in_text = own_domains_in_text(f"{parsed.answer_text} {card_sites}", self.own)
        provider = PLATFORMS[item.platform].provider
        if parsed.cost_usd is None and provider == "litescrape":
            parsed.cost_usd = LITESCRAPE_COST_USD
        if not parsed.cost_usd and provider == "dataforseo":  # przy odbiorze zadania koszt bywa 0, płaci się przy wysłaniu
            parsed.cost_usd = COST_STANDARD_USD
        self.stores[item.industry].save_measurement(
            item, parsed, mentions, status="done", error=None, own_domains=self.own, own_in_text=in_text)
        count = self._count(item)
        count["udane"] += 1
        count["z_nami"] += int(bool(in_text) or any(c[1] in self.own for c in parsed.citations))
        count["z_firma_z_katalogu"] += int(any(m.brand_id for m in mentions))

    def failed(self, item: PlanItem, error: str) -> None:
        self.stores[item.industry].save_measurement(item, None, [], status="failed", error=error[:500])
        self._count(item)["nieudane"] += 1


@dataclass
class Lane:
    """Jeden dostawca z własnym limitem wątków; pasy pytają równolegle, więc wolny nie blokuje reszty."""

    name: str
    items: list[PlanItem]
    call: Callable  # call(item) -> sparsowana odpowiedź (działa w wątku, bez bazy)
    workers: int
    stop_errors: tuple
    sent: int = 0
    stopped: str | None = None


def lite_lane(client, items: list[PlanItem], workers: int) -> Lane:
    return Lane("LiteScrape", items, lambda item: measure_item(client, item)[0], workers, (LiteScrapeUnavailable,))


def claude_lane(claude, items: list[PlanItem]) -> Lane:
    return Lane("Claude", items, lambda item: parse_claude(claude.ask(item.text, item.city or None)), CLAUDE_WORKERS,
                (ClaudeUnavailable,))


def _no_answer(exc: Exception) -> bool:
    """Google nie pokazał odpowiedzi AI na to pytanie: zwykły wynik, nie awaria."""
    return isinstance(exc, LiteScrapeError) and exc.status == 422


def _retryable(exc: Exception) -> bool:
    """Błąd przejściowy, który warto powtórzyć jeden raz."""
    if isinstance(exc, LiteScrapeError):
        return exc.status is None or exc.status == 429 or exc.status >= 500
    if isinstance(exc, ClaudeError):
        return any(part in str(exc) for part in ("limit zapytań", "błąd połączenia", "HTTP 5"))
    return False


def run_lanes(lanes: list[Lane], saver: Saver, *, deadline: float, clock=time.monotonic) -> dict[str, str]:
    """Pyta wszystkich dostawców naraz, zapisuje w wątku głównym od razu po każdej odpowiedzi. Silnik z BREAK_AFTER
    awariami z rzędu odpada do końca przebiegu (pozostałych jego pytań nie zapisuje, wrócą następnym razem).
    Zwraca takie silniki: platforma -> ostatni błąd."""
    broken: dict[str, str] = {}
    streak: Counter = Counter()
    queues = {lane.name: deque(lane.items) for lane in lanes}
    retried: set[str] = set()
    if not lanes:
        return broken
    with ThreadPoolExecutor(max_workers=sum(max(1, lane.workers) for lane in lanes)) as pool:
        running: dict = {}  # future -> (pas, pytanie)

        def submit() -> None:
            for lane in lanes:
                queue = queues[lane.name]
                busy = sum(1 for other, _ in running.values() if other is lane)
                while lane.stopped is None and busy < max(1, lane.workers) and queue:
                    if clock() >= deadline:
                        lane.stopped = "limit czasu"
                        return
                    item = queue.popleft()
                    if item.platform in broken:
                        continue
                    running[pool.submit(lane.call, item)] = (lane, item)
                    lane.sent += 1
                    busy += 1

        submit()
        while running:
            ready, _ = wait(running, return_when=FIRST_COMPLETED)
            for future in ready:
                lane, item = running.pop(future)
                try:
                    parsed = future.result()
                except lane.stop_errors as exc:
                    lane.stopped = str(exc)[:200]
                except Exception as exc:  # noqa: BLE001 - jedna zła odpowiedź nie kończy przebiegu
                    message = str(exc) if isinstance(exc, (LiteScrapeError, ClaudeError)) else type(exc).__name__
                    if not _no_answer(exc):
                        streak[item.platform] += 1
                        if streak[item.platform] >= BREAK_AFTER:
                            broken.setdefault(item.platform, message[:200])
                    if _retryable(exc) and item.cache_key not in retried and item.platform not in broken:
                        retried.add(item.cache_key)
                        queues[lane.name].append(item)
                    else:
                        saver.failed(item, message)
                else:
                    streak[item.platform] = 0
                    if parsed.answer_text or parsed.cards:
                        saver.done(item, parsed)
                    else:
                        saver.failed(item, "pusta odpowiedź")
            submit()
    return broken


def chatgpt_post(chat, items: list[PlanItem], saver: Saver) -> tuple[dict[str, PlanItem], str | None]:
    """Wysyła zadania do kolejki DataForSEO (po 100). Zwraca (id zadania -> pytanie, powód przerwania)."""
    pending: dict[str, PlanItem] = {}
    for start in range(0, len(items), MAX_TASKS_PER_POST):
        chunk = items[start:start + MAX_TASKS_PER_POST]
        try:
            posted = chat.post_tasks([chatgpt_task(i.text, tag=i.cache_key[:64]) for i in chunk], "chatgpt")
        except DataForSeoUnavailable as exc:
            return pending, str(exc)[:300]
        except DataForSeoError as exc:
            for item in chunk:
                saver.failed(item, str(exc))
            continue
        for item, task in zip(chunk, posted):
            code = task.get("status_code")
            if isinstance(task.get("id"), str) and (code == 20000 or code in PENDING_CODES):
                pending[task["id"]] = item
            else:
                saver.failed(item, f"DataForSEO: {code} {str(task.get('status_message') or '')[:160]}")
    return pending, None


def chatgpt_collect(chat, pending: dict[str, PlanItem], saver: Saver, *, deadline: float, poll_seconds: float = 120.0,
                    sleep=time.sleep, clock=time.monotonic) -> int:
    """Odbiera gotowe odpowiedzi i od razu je zapisuje. Zwraca liczbę zadań, które nie zdążyły przed limitem."""
    while pending:
        for task_id in list(pending):
            try:
                task = chat.get_task(task_id, "chatgpt")
            except DataForSeoUnavailable:
                return len(pending)
            except DataForSeoError as exc:
                saver.failed(pending.pop(task_id), f"{exc} (zadanie {task_id})")
                continue
            if task is None:
                continue
            item = pending.pop(task_id)
            parsed = parse_chatgpt(task)
            parsed.task_id = parsed.task_id or task_id
            if parsed.answer_text or parsed.cards:
                saver.done(item, parsed)
            else:
                saver.failed(item, f"DataForSEO: pusta odpowiedź (zadanie {task_id})")
        if not pending or clock() >= deadline:
            break
        sleep(poll_seconds)
    return len(pending)


def build(conn, platforms: list[str], *, only: str | None = None, every_days: int | None = None):
    """Plan na dziś bez zapytań: (portale, pytania do zadania, ile pominięto jako świeżo zmierzone). every_days
    nadpisuje częstotliwości z panelu (do testów i ręcznych przebiegów)."""
    unknown = [p for p in platforms if p not in PLATFORMS]
    if unknown:
        raise ValueError(f"Nieznana platforma: {', '.join(unknown)} (dozwolone: {', '.join(ALL_ENGINES)})")
    configs = ranking_configs(only)
    if not configs:
        raise ValueError("Żaden portal nie ma geo_ranking w vertical.yaml.")
    phrases = GeoStore(conn).ranking_phrases()
    groups = []
    for config in configs:
        cities = GeoStore(conn, config.slug).top_cities(100_000)
        groups.append(portal_items(config, cities, platforms, phrases))
    items = list({i.cache_key: i for i in interleave(groups)}.values())  # miejscowości o tej samej nazwie: jedno pytanie
    since = GeoStore(conn).days_since_measured()
    todo = [i for i in items if i.cache_key not in since or since[i.cache_key] >= (every_days or i.every_days)]
    return configs, todo, len(items) - len(todo)


def run(conn, client, chat, claude=None, *, platforms: list[str] | None = None, only: str | None = None,
        workers: int = 10, max_calls: int = 6000, max_chatgpt: int = 1500, max_claude: int = 1500,
        max_minutes: int = 330, min_balance: int = 10_000, every_days: int | None = None, dry_run: bool = False,
        clock=time.monotonic, sleep=time.sleep) -> dict:
    platforms = list(platforms or ALL_ENGINES)
    configs, todo, skipped = build(conn, platforms, only=only, every_days=every_days)
    lite = [i for i in todo if PLATFORMS[i.platform].provider == "litescrape"][:max(0, max_calls)]
    gpt = [i for i in todo if i.platform == CHATGPT][:max(0, max_chatgpt)]
    cla = [i for i in todo if i.platform == CLAUDE][:max(0, max_claude)]
    report: dict = {
        "portale": [c.slug for c in configs], "do_zapytania": dict(Counter(i.platform for i in lite + gpt + cla)),
        "pominiete_swieze": skipped, "ponad_limit": len(todo) - len(lite) - len(gpt) - len(cla),
        "szacunek_usd": round(len(lite) * LITESCRAPE_COST_USD + len(gpt) * COST_STANDARD_USD
                              + len(cla) * CLAUDE_COST_ESTIMATE_USD, 3),
        "dry_run": dry_run,
    }
    if dry_run:
        return report

    saver = Saver(conn, configs)
    deadline = clock() + max_minutes * 60
    notes: list[str] = []

    pending: dict[str, PlanItem] = {}
    if gpt and chat is None:
        notes.append("ChatGPT pominięty: brak danych DataForSEO (/data/dataforseo.env)")
    elif gpt:
        pending, error = chatgpt_post(chat, gpt, saver)  # wysyłka na początku, odbiór po reszcie
        if error:
            notes.append(f"ChatGPT: {error}")

    if lite and client is None:
        notes.append("LiteScrape pominięty: brak klucza w panelu")
        lite = []
    if lite and min_balance > 0:
        try:
            remaining = int(client.key_status().get("remaining_calls") or 0)
        except LiteScrapeError as exc:
            notes.append(f"Nie udało się sprawdzić salda LiteScrape: {str(exc)[:150]}")
        else:
            report["saldo_przed"] = remaining
            if remaining < min_balance:
                notes.append(f"LiteScrape pominięty: saldo {remaining} poniżej progu {min_balance}, zostaje dla robota")
                lite = []
    lanes = [lite_lane(client, lite, workers)] if lite else []
    if cla and claude is None:
        notes.append("Claude pominięty: brak klucza Anthropic (/data/anthropic.env)")
    elif cla:
        lanes.append(claude_lane(claude, cla))
    broken = run_lanes(lanes, saver, deadline=deadline, clock=clock)
    for lane in lanes:
        report[f"wyslane_{lane.name.lower()}"] = lane.sent
        if lane.stopped:
            notes.append(f"{lane.name} przerwany: {lane.stopped}")
    for platform, error in broken.items():
        notes.append(f"{platform}: przerwany po {BREAK_AFTER} błędach z rzędu ({error}); reszta w następnym przebiegu")
    if claude is not None and cla:
        report["koszt_claude_usd"] = round(getattr(claude, "cost_usd", 0.0), 4)

    if pending:
        left = chatgpt_collect(chat, pending, saver, deadline=deadline, sleep=sleep, clock=clock)
        if left:
            notes.append(f"ChatGPT: {left} odpowiedzi nie zdążyło przed limitem czasu")

    report["wyniki"] = {key: dict(value) for key, value in sorted(saver.stats.items())}
    report["uwagi"] = notes
    return report

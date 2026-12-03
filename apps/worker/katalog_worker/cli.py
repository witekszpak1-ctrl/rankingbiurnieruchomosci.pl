"""Wiersz poleceń: katalog <polecenie>. Każdy etap pipeline'u jest osobnym poleceniem."""

from __future__ import annotations

import argparse
import json
import signal
import sys
from contextlib import contextmanager
from pathlib import Path

from .config import Settings
from .db import connect, migrate, set_lock_timeout
from .fetch import PoliteFetcher
from .queries import build_queries
from .repo import DEFAULT_VERTICAL
from .verticals import load_vertical, vertical_path


_LAST: dict = {}

# Polecenia, których każde uruchomienie trafia do pipeline_runs (widać je w panelu: co działa teraz i co było).
# discover, probe i verify zapisują przebiegi same.
LOGGED = {
    "discover-queue": "search",
    "import": "import",
    "publish-ready": "publish",
    "crawl-deep": "crawl_deep",
    "bundle": "bundle",
    "offers": "offers",
    "contacts": "contacts",
    "google-reviews": "google_reviews",
    "details": "details",
}


def _print(data) -> None:
    if isinstance(data, dict):
        _LAST.clear()
        _LAST.update(data)
    print(json.dumps(data, ensure_ascii=False, indent=2, default=str))


def _context(args, conn):
    from .pipeline import Context
    from .repo import Repo

    from .classify import DEFAULT_BLOCKLIST

    settings = Settings()
    vertical = load_vertical(args.vertical)
    blocklist = {**DEFAULT_BLOCKLIST, **vertical.blocklist}
    return Context(Repo(conn), vertical, settings.snapshots_dir, settings.queue_dir, blocklist), settings


def _fetcher(settings: Settings, litescrape=None):
    """Własny fetcher, a z kluczem LiteScrape (i włączonym pobieraniem stron w panelu) LiteScrape z własnym w zapasie."""
    own = PoliteFetcher(settings.crawler_user_agent, min_delay_seconds=settings.crawler_min_delay_seconds)
    client, config = litescrape or (None, None)
    if client is None or not config.use_fetch:
        return own
    from .litescrape import LiteScrapeFetcher

    return LiteScrapeFetcher(client, own, settings.crawler_user_agent)


@contextmanager
def _litescrape(ctx, **options):
    """Klient LiteScrape na czas polecenia (klucz z panelu). Na końcu zapytania trafiają do licznika miesiąca."""
    from .litescrape import open_client, record_run_usage

    client, config = open_client(ctx.repo, **options)
    try:
        yield client, config
    except BaseException:
        ctx.repo.conn.rollback()
        raise
    finally:
        if client is not None and client.total:
            record_run_usage(client.total)  # budżet przebiegu workflowu (LITESCRAPE_RUN_BUDGET), niezależny od bazy
            try:
                ctx.repo.api_usage_add(client.usage())
            except Exception as exc:  # noqa: BLE001 - zerwane połączenie nie może ukryć liczby zapytań
                try:
                    from .db import connect as _connect
                    from .repo import Repo

                    with _connect() as fresh:
                        Repo(fresh).api_usage_add(client.usage())
                except Exception:  # noqa: BLE001
                    print(json.dumps({"litescrape_usage_not_saved": client.usage(), "error": str(exc)[:200]}), file=sys.stderr)
            _LAST["litescrape_calls"] = client.total
            print(json.dumps({"litescrape": client.usage(), "stopped": client.disabled}, ensure_ascii=False),
                  file=sys.stderr)


def cmd_migrate(args) -> int:
    with connect() as conn:
        _print({"applied": migrate(conn)})
    return 0


def cmd_queries(args) -> int:
    vertical = load_vertical(args.vertical)
    _print(build_queries(vertical.search, args.city, limit=args.limit))
    return 0


def cmd_discover(args) -> int:
    from .pipeline import stage_discover
    from .search import FileSearch, SearchError, make_provider

    queries = None
    source_sha256 = None
    try:
        if args.provider == "file":
            if not args.file:
                print("Dostawca 'file' wymaga opcji --file.", file=sys.stderr)
                return 2
            provider = FileSearch.from_path(args.file)
            if args.city and args.city != provider.city:
                print(f"Miasto z opcji ({args.city}) różni się od miasta w pliku ({provider.city}).", file=sys.stderr)
                return 2
            city, queries, source_sha256 = provider.city, provider.queries, provider.source_sha256
        else:
            if not args.city:
                print("Opcja --city jest wymagana dla tego dostawcy.", file=sys.stderr)
                return 2
            city = args.city
            provider = None
    except SearchError as exc:
        print(f"Błąd: {exc}", file=sys.stderr)
        return 2

    with connect() as conn:
        ctx, _ = _context(args, conn)
        with _litescrape(ctx) as (client, _config):
            if provider is None:
                try:
                    provider = make_provider(args.provider, Settings(), litescrape=client)
                except SearchError as exc:
                    print(f"Błąd: {exc}", file=sys.stderr)
                    return 2
            _print(
                stage_discover(
                    ctx, provider, city, max_queries=args.max_queries, queries=queries, source_sha256=source_sha256
                )
            )
    return 0


def cmd_discover_queue(args) -> int:
    from .pipeline import stage_discover_queue
    from .search import SearchError, make_provider

    districts_path = Path(args.districts) if args.districts else vertical_path(args.vertical, "districts.json")
    districts = json.loads(districts_path.read_text(encoding="utf-8")) if districts_path.exists() else {}
    districts = {k: v for k, v in districts.items() if isinstance(v, list)}
    with connect() as conn:
        ctx, _ = _context(args, conn)
        with _litescrape(ctx) as (client, config):
            if not config.use_search:
                client = None  # szukanie przez LiteScrape wyłączone w panelu: tylko zapas (Serper)
            try:
                provider = make_provider(args.provider, Settings(), litescrape=client)
            except SearchError as exc:
                _print({"skipped": str(exc)})
                return 0
            result = stage_discover_queue(ctx, provider, args.cities, districts, config.search_pages)
            if getattr(provider, "switched", None):
                result["fallback"] = f"LiteScrape niedostępny, dalej Serper: {provider.switched}"
            _print(result)
            if result.get("incomplete_cities") or (result.get("search_errors") and not result.get("cities_ok")):
                # Żaden dostawca nie odpowiedział: miasta nie dostały znacznika przeszukania, przebieg ma status "failed".
                print("Wyszukiwanie nieudane: miasta bez odpowiedzi dostawcy nie zostały oznaczone jako przeszukane.",
                      file=sys.stderr)
                return 1
    return 0


def cmd_probe(args) -> int:
    from .pipeline import stage_probe

    with connect() as conn:
        ctx, settings = _context(args, conn)
        with _litescrape(ctx) as ls:
            _print(stage_probe(ctx, _fetcher(settings, ls), args.limit))
    return 0


def cmd_verify(args) -> int:
    from .pipeline import stage_verify
    from .registry import KrsClient, MfVatClient
    from .repo import DbCache

    with connect() as conn:
        ctx, settings = _context(args, conn)
        cache = DbCache(conn)
        mf = MfVatClient(settings.mf_vat_base_url, cache=cache)
        krs = KrsClient(settings.krs_base_url, cache=cache)
        _print(stage_verify(ctx, mf, krs, args.limit))
    return 0


def cmd_reverify(args) -> int:
    from .pipeline import stage_reverify
    from .registry import KrsClient, MfVatClient
    from .repo import DbCache

    with connect() as conn:
        ctx, settings = _context(args, conn)
        cache = DbCache(conn)
        mf = MfVatClient(settings.mf_vat_base_url, cache=cache)
        krs = KrsClient(settings.krs_base_url, cache=cache)
        _print(stage_reverify(ctx, mf, krs, args.limit))
    return 0


def cmd_extra_cities(args) -> int:
    from .pipeline import stage_extra_cities

    with connect() as conn:
        ctx, settings = _context(args, conn)
        _print(stage_extra_cities(ctx, args.min_offers))
    return 0


def cmd_cities_report(args) -> int:
    from .pipeline import stage_cities_report

    with connect() as conn:
        ctx, settings = _context(args, conn)
        _print(stage_cities_report(ctx, args.out, apply=args.apply))
    return 0


def cmd_names_report(args) -> int:
    from .pipeline import stage_names_report

    with connect() as conn:
        ctx, settings = _context(args, conn)
        _print(stage_names_report(ctx, args.out, apply=args.apply))
    return 0


def cmd_duplicates_report(args) -> int:
    from .pipeline import stage_duplicates_report

    with connect() as conn:
        ctx, settings = _context(args, conn)
        _print(stage_duplicates_report(ctx, args.out, apply=args.apply))
    return 0


def cmd_guard(args) -> int:
    from .guard import run_guard

    with connect() as conn:
        ctx, settings = _context(args, conn)
        result = run_guard(ctx.repo, vertical=ctx.queue_vertical, vertical_id=ctx.vertical_id)
        _print(result)
    return 0  # kontrola tylko ostrzega


def cmd_crawl_deep(args) -> int:
    from .pipeline import stage_crawl_deep, stage_maps_city

    with connect() as conn:
        ctx, settings = _context(args, conn)
        with _litescrape(ctx) as ls:
            result = stage_crawl_deep(ctx, _fetcher(settings, ls), args.limit)
            # Tu, bo ten krok mają oba przebiegi z serwera (pipeline i collect), więc skrypt na serwerze bez zmian.
            result["miasta_z_map"] = stage_maps_city(ctx, *ls)
            _print(result)
    return 0


def cmd_offers(args) -> int:
    from .pipeline import stage_offers

    with connect() as conn:
        ctx, settings = _context(args, conn)
        with _litescrape(ctx) as ls:
            _print(stage_offers(ctx, _fetcher(settings, ls), args.limit, dry_run=args.dry_run))
    return 0


def cmd_contacts(args) -> int:
    from .pipeline import stage_contacts

    with connect() as conn:
        ctx, settings = _context(args, conn)
        with _litescrape(ctx) as ls:
            _print(stage_contacts(ctx, _fetcher(settings, ls), args.limit, only_new=args.only_new,
                                 published_only=args.published_only, ready_only=args.ready_only))
    return 0


def cmd_details(args) -> int:
    from .pipeline import stage_details

    with connect() as conn:
        ctx, settings = _context(args, conn)
        with _litescrape(ctx) as ls:
            _print(stage_details(ctx, _fetcher(settings, ls), args.limit, max_age_days=args.max_age_days,
                                 only_new=args.only_new))
    return 0


def cmd_cities(args) -> int:
    from .pipeline import cities_export, read_city_list, stage_cities_sync

    with connect() as conn:
        ctx, settings = _context(args, conn)
        result = stage_cities_sync(ctx, read_city_list(Path(args.file) if args.file else vertical_path(args.vertical, "cities.txt")))
        if args.export:
            out = Path(args.export)
            out.parent.mkdir(parents=True, exist_ok=True)
            data = cities_export(ctx)
            out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            result["exported"] = len(data["cities"])
        _print(result)
    return 0


def cmd_prompts(args) -> int:
    """Zapisuje prompt opisów ustawiony w panelu (settings.describe_prompt) do pliku dla sesji Claude."""
    with connect() as conn:
        row = conn.execute("select value from settings where key = 'describe_prompt'").fetchone()
    text = (row or {}).get("value", {}).get("text") if row else None
    out = Path(args.export)
    if not isinstance(text, str) or not text.strip():
        _print({"exported": 0})
        return 0
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(text.strip() + "\n", encoding="utf-8")
    _print({"exported": 1, "chars": len(text)})
    return 0


def cmd_ai_check(args) -> int:
    """Próbny pomiar odpowiedzi AI w Google przez LiteScrape (najwyżej --max zapytań, raport do kolejki)."""
    from .ai_check import run

    with connect() as conn:
        ctx, settings = _context(args, conn)
        with _litescrape(ctx) as (client, config):
            if client is None:
                _print({"ok": False, "error": "brak klucza LiteScrape w panelu"})
                return 2
            report = run(client, Path(args.out), max_calls=min(args.max, 15), paths=args.endpoint or None,
                         per_endpoint=args.per_endpoint, overview_search=not args.no_search)
    _print({k: report.get(k) for k in ("endpoint_used", "calls", "saved", "openapi_error")})
    return 0


def cmd_geo_measure(args) -> int:
    """Pomiary odpowiedzi AI do schematu geo: Gemini, AI Mode i AI Overview przez LiteScrape, ChatGPT przez DataForSEO.
    Płatne zapytania."""
    from . import geo_measure

    platforms = [p.strip() for p in args.platforms.split(",") if p.strip()]
    providers = {geo_measure.PLATFORMS[p].provider for p in platforms if p in geo_measure.PLATFORMS}
    save_raw = Path(args.save_raw) if args.save_raw else None
    with connect() as conn:
        store = geo_measure.GeoStore(conn, args.vertical)
        kwargs = dict(industry=args.vertical, cities=args.cities, platforms=platforms, per_city=args.per_city_prompts,
                      max_calls=args.max_calls, max_age_days=args.max_age_days, save_raw=save_raw)
        try:
            if args.dry_run:
                report = geo_measure.run(store, None, dry_run=True, **kwargs)
            else:
                ctx, _settings = _context(args, conn)
                dfs = None
                if "dataforseo" in providers:
                    from .dataforseo import open_client as open_dataforseo

                    used, limit = ctx.repo.api_usage_status("dataforseo")
                    dfs = open_dataforseo(budget=None if limit is None else max(0, limit - used))
                    if dfs is None:
                        _print({"ok": False, "error": "brak danych DataForSEO (DATAFORSEO_LOGIN i DATAFORSEO_PASSWORD "
                                                      "albo plik /data/dataforseo.env)"})
                        return 2
                claude = None
                if "anthropic" in providers:
                    from .claude_measure import open_client as open_claude

                    used, limit = ctx.repo.api_usage_status("anthropic")
                    claude = open_claude(budget=None if limit is None else max(0, limit - used))
                    if claude is None:
                        _print({"ok": False, "error": "brak klucza API Anthropic (ANTHROPIC_API_KEY albo plik "
                                                      "/data/anthropic.env)"})
                        return 2
                try:
                    if "litescrape" in providers or not providers:
                        with _litescrape(ctx) as (client, _config):
                            if client is None:
                                _print({"ok": False, "error": "brak klucza LiteScrape w panelu"})
                                return 2
                            report = geo_measure.run(store, client, dfs_client=dfs, claude_client=claude, **kwargs)
                    else:
                        report = geo_measure.run(store, None, dfs_client=dfs, claude_client=claude, **kwargs)
                finally:
                    for paid in (dfs, claude):
                        if paid is not None and paid.usage():
                            ctx.repo.api_usage_add(paid.usage())
        except ValueError as exc:
            _print({"ok": False, "error": str(exc)})
            return 2
    _print(report)
    return 0


def cmd_geo_ranking(args) -> int:
    """Pomiar widoczności portali i firm w AI: wszystkie miasta i województwa. Płatne zapytania."""
    from . import geo_ranking

    options = dict(platforms=[p.strip() for p in args.platforms.split(",") if p.strip()], only=args.only,
                   workers=args.workers, max_calls=args.max_calls, max_chatgpt=args.max_chatgpt,
                   max_claude=args.max_claude, max_minutes=args.max_minutes, min_balance=args.min_balance,
                   every_days=args.every_days)
    with connect() as conn:
        try:
            if args.dry_run:
                _print(geo_ranking.run(conn, None, None, None, dry_run=True, **options))
                return 0
            from .claude_measure import open_client as open_claude
            from .dataforseo import open_client as open_dataforseo

            ctx, _settings = _context(args, conn)
            used, limit = ctx.repo.api_usage_status("dataforseo")
            dfs = open_dataforseo(budget=None if limit is None else max(0, limit - used))
            used, limit = ctx.repo.api_usage_status("anthropic")
            try:
                claude = open_claude(budget=None if limit is None else max(0, limit - used))
            except ImportError:
                print("Claude: brak biblioteki anthropic w robocie", file=sys.stderr)
                claude = None
            try:
                with _litescrape(ctx, breaker_threshold=geo_ranking.BREAKER_THRESHOLD) as (client, _config):
                    report = geo_ranking.run(conn, client, dfs, claude, **options)
            finally:
                for paid in (dfs, claude):
                    if paid is not None and paid.usage():
                        ctx.repo.api_usage_add(paid.usage())
        except ValueError as exc:
            _print({"ok": False, "error": str(exc)})
            return 2
    _print(report)
    return 0


def cmd_dataforseo_check(args) -> int:
    """Test DataForSEO bez bazy: dane konta i saldo, czy LLM Scraper ChatGPT ma język polski, a z --ask jedno pytanie
    od ręki (płatne, ok. 0,004 USD) ze sparsowaną odpowiedzią. Hasła nie wypisuje."""
    from .dataforseo import DataForSeoError, chatgpt_task, load_credentials, DataForSeoClient
    from .geo_measure import extract_mentions, parse_chatgpt

    creds = load_credentials()
    if creds is None:
        _print({"ok": False, "error": "brak danych DataForSEO (DATAFORSEO_LOGIN i DATAFORSEO_PASSWORD albo plik "
                                      "/data/dataforseo.env, lokalnie ~/.dataforseo.env)"})
        return 2
    client = DataForSeoClient(creds)
    out: dict = {"login": creds.login}
    try:
        user = client.user_data()
        money = user.get("money") if isinstance(user.get("money"), dict) else {}
        out["balance_usd"] = money.get("balance")
        out["total_deposited_usd"] = money.get("total")
        langs = client.languages("chatgpt")
        polish = [lang for lang in langs if str(lang.get("language_code", "")).lower() == "pl"
                  or "polish" in str(lang.get("language_name", "")).lower()]
        out["chatgpt_languages"] = len(langs)
        out["chatgpt_polish"] = polish[:1] or None
        if args.ask:
            language = "pl" if polish else args.fallback_language
            task = client.live(chatgpt_task(args.ask, language_code=language), "chatgpt")
            parsed = parse_chatgpt(task)
            mentions = extract_mentions(parsed.answer_text, parsed.highlighted, [], parsed.citations, [])
            out["ask"] = {
                "language_code": language, "model": parsed.model, "cost_usd": parsed.cost_usd,
                "answer_chars": len(parsed.answer_text), "answer_start": parsed.answer_text[:600],
                "highlighted": parsed.highlighted[:15], "citations": [c[1] for c in parsed.citations[:15]],
                "mentions": [m.name for m in mentions[:15]],
            }
            if args.save_raw:
                Path(args.save_raw).write_text(json.dumps(task, ensure_ascii=False, indent=1), encoding="utf-8")
                out["ask"]["raw"] = args.save_raw
    except DataForSeoError as exc:
        out.update({"ok": False, "error": str(exc)})
        _print(out)
        return 1
    out["ok"] = True
    _print(out)
    return 0


def cmd_seo_keywords(args) -> int:
    """Badanie fraz w Google (DataForSEO Labs). Płatne, z twardym limitem kosztu; --dry-run tylko liczy.
    --import wczytuje gotowy plik z frazami naszych stron o Tajlandii (bez żadnych zapytań)."""
    from . import seo_keywords
    from .dataforseo import open_client as open_dataforseo

    with connect() as conn:
        if args.import_file:
            _print({"frazy": seo_keywords.load_file(conn, args.import_file)})
            return 0
        if args.dry_run:
            _print(seo_keywords.run(conn, None, only=args.only, budget_usd=args.budget, dry_run=True))
            return 0
        ctx, _settings = _context(args, conn)
        used, limit = ctx.repo.api_usage_status("dataforseo")
        client = open_dataforseo(budget=None if limit is None else max(0, limit - used))
        if client is None:
            _print({"ok": False, "error": "brak danych DataForSEO (/data/dataforseo.env)"})
            return 2
        try:
            report = seo_keywords.run(conn, client, only=args.only, budget_usd=args.budget)
        finally:
            if client.usage():
                ctx.repo.api_usage_add(client.usage())
    _print(report)
    return 0


def cmd_seo_topics(args) -> int:
    """Pytania na bloga dla Claude Code (--export) i wczytanie ułożonych tematów (--import). Bez płatnych zapytań."""
    from . import seo_topics

    with connect() as conn:
        if args.export:
            _print({"pytania": seo_topics.export(conn, args.export, only=args.only)})
        elif args.import_file:
            _print({"tematy": seo_topics.load_file(conn, args.import_file)})
        else:
            _print({"ok": False, "error": "podaj --export PLIK albo --import PLIK"})
            return 2
    return 0


def cmd_geo_mark_weak(args) -> int:
    """Oznacza dawne trafienia firm po samej ogólnej nazwie jako niepewne. Bez zapytań, tylko baza."""
    from .geo_measure import mark_weak_mentions

    with connect() as conn:
        _print(mark_weak_mentions(conn))
    return 0


def cmd_claude_check(args) -> int:
    """Jedno pytanie do Claude przez API Anthropic (płatne, kilka centów) ze sparsowaną odpowiedzią. Bez bazy."""
    from .claude_measure import ClaudeError, MODEL, load_api_key, ClaudeClient
    from .geo_measure import extract_mentions, parse_claude

    key = load_api_key()
    if not key:
        _print({"ok": False, "error": "brak klucza API Anthropic (ANTHROPIC_API_KEY albo plik /data/anthropic.env, "
                                      "lokalnie ~/.anthropic.env)"})
        return 2
    client = ClaudeClient(key)
    try:
        data = client.ask(args.ask, args.city)
    except ClaudeError as exc:
        _print({"ok": False, "error": str(exc)})
        return 1
    parsed = parse_claude(data)
    mentions = extract_mentions(parsed.answer_text, parsed.highlighted, [], parsed.citations, [])
    out = {
        "ok": True, "requested_model": MODEL, "model": parsed.model, "cost_usd_estimate": parsed.cost_usd,
        "stop_reason": data.get("stop_reason"), "searches": ((data.get("usage") or {}).get("server_tool_use") or {}).get("web_search_requests"),
        "answer_chars": len(parsed.answer_text), "answer_start": parsed.answer_text[:600],
        "citations": [c[1] for c in parsed.citations[:15]], "mentions": [m.name for m in mentions[:15]],
    }
    if args.save_raw:
        Path(args.save_raw).write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
        out["raw"] = args.save_raw
    _print(out)
    return 0


def cmd_litescrape_check(args) -> int:
    """Test LiteScrape na żywo tą samą ścieżką co automat: saldo, dwie strony wyników Google, Mapy z opiniami dla
    kilku firm bez oceny i pobranie jednej strony. Wypisuje kształt odpowiedzi i przykładowe pola (bez klucza)."""
    from .google_maps import fetch_place
    from .litescrape import LiteScrapeError, LiteScrapeFetcher
    from .search import LiteScrapeSearch
    from .verify import name_similarity

    out: dict = {}
    with connect() as conn:
        ctx, settings = _context(args, conn)
        with _litescrape(ctx) as (client, config):
            if client is None:
                _print({"ok": False, "error": "brak klucza LiteScrape w panelu"})
                return 2
            try:
                status = client.key_status()
                out["key_status"] = {k: status.get(k) for k in ("status", "remaining_calls", "concurrency_limit")}
            except LiteScrapeError as exc:
                _print({"ok": False, "error": str(exc)})
                return 2
            import time as _time

            out["search_variants"] = {}
            for name, extra in {"szybki_bez_rozwijania": {"fast_mode": "true", "resolve_all_links": "false"},
                                "z_rozwijaniem": {"fast_mode": "true", "resolve_all_links": "true"}}.items():
                t0 = _time.monotonic()
                try:
                    data = client._get("search", "/api/google/search", {"q": f"agencja nieruchomości {args.city}", "gl": "pl",
                                       "hl": "pl", "num": 10, "timeout": 90, **extra}, timeout=110)
                    organic = data.get("organic_results") or []
                    out["search_variants"][name] = {
                        "sekund": round(_time.monotonic() - t0, 1), "wynikow": len(organic),
                        "goto": sum(1 for o in organic if "google.com/goto" in (o.get("link") or "")),
                        "przyklady": [{"link": (o.get("link") or "")[:60], "displayed_link": o.get("displayed_link"),
                                       "source": o.get("source")} for o in organic[:5]],
                    }
                except LiteScrapeError as exc:
                    out["search_variants"][name] = {"sekund": round(_time.monotonic() - t0, 1), "error": str(exc)}
            print(json.dumps({"search_variants": out["search_variants"]}, ensure_ascii=False, indent=1), file=sys.stderr)
            search = LiteScrapeSearch(client)
            out["search"] = {}
            for query in (f"biuro nieruchomości {args.city}", f"biuro nieruchomości {args.city} (strona 2)"):
                try:
                    results = search.search(query)
                    out["search"][query] = {"results": len(results), "sample": [(r.rank, r.url[:80]) for r in results[:4]]}
                except Exception as exc:  # noqa: BLE001 - raport testu
                    out["search"][query] = {"error": str(exc)}
            rows = ctx.repo.conn.execute(
                """select b.name, c.name as city, d.canonical_url as website from listings l
                   join brands b on b.id = l.brand_id join cities c on c.id = l.city_id
                   join lateral (select canonical_url from domains where brand_id = b.id
                                 order by verification_score desc nulls last limit 1) d on true
                   left join google_places g on g.brand_id = b.id
                   where l.status = 'published' and c.name = %s and (g.status is null or g.status <> 'ok')
                   order by b.name limit %s""",
                (args.city, args.firms),
            ).fetchall()
            out["maps"] = []
            for row in rows:
                place = fetch_place(client, row["name"], row["city"], row["website"],
                                    lambda found, n=row["name"]: name_similarity(n, found) >= 0.6, config.reviews_per_place)
                out["maps"].append({"firm": row["name"], "status": place.status, "rating": place.rating,
                                    "count": place.rating_count, "reviews": len(place.reviews),
                                    "replies": sum(1 for r in place.reviews if r.get("reply"))})
            if rows:
                fetcher = LiteScrapeFetcher(client, _fetcher(settings), settings.crawler_user_agent)
                page = fetcher.fetch(rows[0]["website"])
                out["fetch"] = {"url": rows[0]["website"], "ok": page.ok, "via": page.via, "chars": page.size,
                                "jsonld": "application/ld+json" in page.text, "error": page.error,
                                "litescrape_failures": dict(client.failures)}
            out["calls"] = client.usage()
    _print({"ok": True, **out})
    return 0


def cmd_google_reviews(args) -> int:
    from .pipeline import stage_google_reviews

    with connect() as conn:
        ctx, _ = _context(args, conn)
        with _litescrape(ctx) as (client, config):
            _print(stage_google_reviews(ctx, client, config, args.limit, args.max_age_days,
                                        ready_only=True if args.ready_only else None))
    return 0


def cmd_requeue_lost(args) -> int:
    from .pipeline import stage_requeue_lost

    with connect() as conn:
        ctx, _ = _context(args, conn)
        _print(stage_requeue_lost(ctx))
    return 0


def cmd_publish_ready(args) -> int:
    from .pipeline import stage_publish_ready

    with connect() as conn:
        set_lock_timeout(conn)
        ctx, _ = _context(args, conn)
        _print(stage_publish_ready(ctx, args.limit))
    return 0


def cmd_indexnow(args) -> int:
    import httpx

    from .indexnow import stage_indexnow
    from .repo import Repo

    settings = Settings()
    if args.vertical != DEFAULT_VERTICAL:
        # IndexNow zgłasza mapę strony portalu nieruchomości; inne branże nie mają jeszcze własnego portalu.
        _print({"skipped": f"IndexNow dotyczy portalu nieruchomości, nie branży {args.vertical}"})
        return 0
    with connect() as conn, httpx.Client(timeout=30.0, headers={"User-Agent": settings.crawler_user_agent}) as client:
        _print(stage_indexnow(Repo(conn), client, all_urls=args.all, dry_run=args.dry_run))
    return 0


def cmd_bundle(args) -> int:
    from .pipeline import stage_bundle

    with connect() as conn:
        ctx, _ = _context(args, conn)
        _print(stage_bundle(ctx, args.limit))
    return 0


def cmd_import(args) -> int:
    from .pipeline import stage_import

    with connect() as conn:
        from .pipeline import import_sessions

        set_lock_timeout(conn)
        ctx, _ = _context(args, conn)
        result = stage_import(ctx)
        result["claude_sessions"] = import_sessions(ctx)
        result["site_review"] = _site_review_import(ctx)
        _print(result)
    return 0


def _site_review_import(ctx) -> dict:
    """Oceny stron z przeglądu (sesja Claude Code). Błąd tej części nie psuje importu opisów."""
    from .site_review import stage_import as site_review_import

    try:
        return site_review_import(ctx.repo.conn, ctx.vertical_id, ctx.queue_dir, ctx.queue_vertical)
    except Exception as exc:  # noqa: BLE001
        ctx.repo.conn.rollback()
        return {"error": str(exc)[:200]}


def cmd_site_review(args) -> int:
    """Przegląd stron firm: screeny i pomiary (shoot), wczytanie ocen (import), sprawdzenie wyniku (validate), liczby (status)."""
    from . import site_review

    if args.action == "validate":
        if not args.bundle or not args.result:
            print("validate wymaga --bundle i --result", file=sys.stderr)
            return 2
        bundle = json.loads(Path(args.bundle).read_text(encoding="utf-8"))
        try:
            result = json.loads(Path(args.result).read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            _print({"ok": False, "errors": [f"wynik nie jest poprawnym JSON: {exc}"]})
            return 1
        errors = site_review.validate_review(bundle, result)
        _print({"ok": not errors, "errors": errors})
        return 0 if not errors else 1
    with connect() as conn:
        ctx, settings = _context(args, conn)
        if args.action == "shoot":
            _print(site_review.stage_shoot(
                conn, ctx.vertical_id, ctx.vertical.name, ctx.queue_dir, ctx.queue_vertical,
                settings.crawler_user_agent, limit=args.limit, city=args.city, host=args.host,
                again=args.again, retry_failed=args.retry_failed,
            ))
        elif args.action == "import":
            _print(site_review.stage_import(conn, ctx.vertical_id, ctx.queue_dir, ctx.queue_vertical))
        else:
            _print(site_review.status(conn, ctx.vertical_id))
    return 0


def cmd_validate(args) -> int:
    """Waliduje pojedynczy wynik względem paczki (bez bazy). Kod wyjścia 0 = wynik poprawny."""
    from .validate import validate_result

    bundle = json.loads(Path(args.bundle).read_text(encoding="utf-8"))
    result = json.loads(Path(args.result).read_text(encoding="utf-8"))
    report = validate_result(bundle, result, args.max_overlap)
    _print(report.to_dict())
    return 0 if report.ok else 1


def cmd_ab_search(args) -> int:
    from dataclasses import asdict

    from .ab_search import load_entities_csv, run_ab
    from .search import make_provider

    settings = Settings()
    providers = [make_provider(name.strip(), settings) for name in args.providers.split(",")]
    stats = run_ab(load_entities_csv(Path(args.csv)), providers, queries_per_entity=args.queries_per_entity)
    _print([{**asdict(s), "hit_rate": round(s.hit_rate, 3)} for s in stats])
    return 0


# Okresy przechowywania danych z formularzy (miesiące). Te same liczby podaje polityka prywatności (apps/web/lib/legal.ts).
RETENTION_MONTHS = {"leads": 12, "requests": 24, "claims": 24, "visits": 24}


def cmd_purge_personal(args) -> int:
    from .repo import Repo

    with connect() as conn:
        counts = Repo(conn).purge_personal_data(RETENTION_MONTHS)
        conn.commit()
    _print({"deleted": counts, "retention_months": RETENTION_MONTHS})
    return 0


def cmd_backlog(args) -> int:
    """Ile pracy czeka na automat: domeny do otwarcia, domeny do pobrania podstron i nieprzeszukane miasta."""
    from .repo import Repo

    with connect() as conn:
        repo = Repo(conn)
        vertical_id = repo.vertical_id_by_slug(args.vertical)
        if vertical_id is None:
            # Branża jeszcze bez wiersza w bazie: nie ma domen ani wpisów, więc nie ma pracy.
            _print({"probe": 0, "deep_crawl": 0, "cities": 0, "total": 0})
            return 0
        scope, params = repo.domain_scope(vertical_id)
        one = lambda sql, p=(): int(next(iter(dict(conn.execute(sql, p).fetchone()).values())))  # noqa: E731
        data = {
            "probe": one(
                "select count(*) from domains d where d.classification = 'unknown' and d.verification_status = 'candidate'"
                f" and (d.last_checked_at is null or d.last_checked_at < now() - interval '1 day') and {scope}", params
            ),
            "deep_crawl": one(
                "select count(*) from domains d where (d.verification_status = 'verified'"
                " or (d.verification_status = 'needs_review' and d.brand_id is not null))"
                " and (select count(*) from crawl_pages p where p.domain_id = d.id) < 3"
                f" and (d.deep_crawled_at is null or d.deep_crawled_at < now() - interval '7 days') and {scope}", params
            ),
            "cities": repo.cities_unsearched_count(vertical_id),
        }
    data["total"] = data["probe"] + data["deep_crawl"] + data["cities"]
    _print(data)
    return 0


def cmd_status(args) -> int:
    from .repo import Repo

    with connect() as conn:
        repo = Repo(conn)
        vertical_id = repo.vertical_id_by_slug(args.vertical)
        if vertical_id is None and args.vertical != DEFAULT_VERTICAL:
            _print({"vertical": args.vertical, "note": "brak wiersza branży w bazie (jeszcze nic nie zebrano)"})
            return 0
        _print(repo.status_counts(vertical_id))
    return 0


def cmd_balance(args) -> int:
    from .balance import check, check_dataforseo
    from .db import connect
    from .litescrape import open_client
    from .repo import Repo

    with connect() as conn:
        out: dict = {}
        client, _ = open_client(Repo(conn))
        if client is None:
            out["litescrape"] = "brak klucza LiteScrape"
        else:
            out = check(conn, client)
        from .dataforseo import DataForSeoError, open_client as open_dataforseo

        dfs = open_dataforseo()
        if dfs is not None:
            try:
                out["dataforseo"] = check_dataforseo(conn, dfs)
            except DataForSeoError as exc:
                out["dataforseo"] = str(exc)[:200]
        _print(out)
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="katalog", description="Worker katalogu firm")
    sub = parser.add_subparsers(dest="cmd", required=True)

    def add(name, func, help_text, vertical=True):
        p = sub.add_parser(name, help=help_text)
        if vertical:
            p.add_argument("--vertical", default="nieruchomosci")
        p.set_defaults(func=func)
        return p

    add("migrate", cmd_migrate, "zastosuj migracje bazy", vertical=False)
    add("balance", cmd_balance, "saldo LiteScrape: próbka dla panelu i ostrzeżenie e-mail", vertical=False)
    p = add("queries", cmd_queries, "pokaż zapytania wyszukiwarki dla miasta")
    p.add_argument("--city", required=True)
    p.add_argument("--limit", type=int)
    p = add("discover", cmd_discover, "S1: znajdź domeny kandydatów")
    p.add_argument("--city", help="miasto (dla dostawcy 'file' bierze się z pliku)")
    p.add_argument("--provider", choices=["auto", "litescrape", "brave", "serper", "file"], required=True)
    p.add_argument("--file", help="plik JSON z wynikami wyszukiwania (dostawca 'file', bez klucza API)")
    p.add_argument("--max-queries", type=int)
    p = add("discover-queue", cmd_discover_queue, "S1: szukaj biur przez API w kolejnych miastach z kolejki panelu")
    p.add_argument("--provider", choices=["auto", "litescrape", "brave", "serper"], default="auto",
                   help="auto = LiteScrape (klucz w panelu), a w zapasie Serper")
    p.add_argument("--cities", type=int, default=15, help="ile miast w jednym przebiegu")
    p.add_argument("--districts", help="domyślnie packages/verticals/<--vertical>/districts.json")
    p = add("probe", cmd_probe, "S3: pobierz stronę główną i kontakt, sklasyfikuj")
    p.add_argument("--limit", type=int, default=50)
    p = add("verify", cmd_verify, "S4: NIP -> rejestry -> weryfikacja domeny")
    p.add_argument("--limit", type=int, default=50)
    p = add("reverify", cmd_reverify, "ponowna weryfikacja biur bez potwierdzenia na wszystkich podstronach")
    p.add_argument("--limit", type=int, default=100)
    p = add("guard", cmd_guard, "kontrole po przebiegu: skoki liczby biur, złe nazwy, duplikaty; wstrzymanie publikacji")
    p.add_argument("--accept", action="store_true", help="zachowane dla zgodności: kontrola tylko ostrzega i niczego nie wstrzymuje")
    p = add("names-report", cmd_names_report, "firmy z nazwą strony zamiast nazwy biura: raport albo zapis (--apply)")
    p.add_argument("--out", default="queue/results/reports")
    p.add_argument("--apply", action="store_true", help="zmień nazwy i ukryj wpisy bez dobrej nazwy")
    p = add("duplicates-report", cmd_duplicates_report, "firmy opublikowane kilka razy (NIP, domena): raport albo scalenie")
    p.add_argument("--out", default="queue/results/reports")
    p.add_argument("--apply", action="store_true", help="scal grupy duplikatów")
    p = add("cities-report", cmd_cities_report, "przeliczenie miast wpisów nową regułą: raport na sucho albo zapis (--apply)")
    p.add_argument("--out", default="queue/results/reports", help="katalog na raport-miasta.csv i podsumowanie")
    p.add_argument("--apply", action="store_true", help="przenieś wpisy z pewnym źródłem innego miasta")
    p = add("extra-cities", cmd_extra_cities, "dodatkowe wpisy firm w miastach, w których mają oferty lub biuro")
    p.add_argument("--min-offers", type=int, default=3)
    p = add("crawl-deep", cmd_crawl_deep, "S5: kolejne podstrony zweryfikowanych domen")
    p.add_argument("--limit", type=int, default=20)
    p = add("offers", cmd_offers, "najnowsze oferty (tytuł i link) ze stron opublikowanych biur")
    p.add_argument("--limit", type=int, default=200)
    p.add_argument("--dry-run", action="store_true", help="tylko raport na stderr, bez zapisu w bazie")
    p = add("cities", cmd_cities, "dopisz miasta z listy branży do bazy i zapisz kolejkę wyszukiwania")
    p.add_argument("--file", help="domyślnie packages/verticals/<--vertical>/cities.txt")
    p.add_argument("--export", help="ścieżka pliku z kolejką miast (np. queue/cities.json)")
    p = add("prompts", cmd_prompts, "zapisz prompt opisów z panelu do pliku dla sesji Claude", vertical=False)
    p.add_argument("--export", default="queue/prompts/describe.md")
    p = add("ai-check", cmd_ai_check, "próbny pomiar odpowiedzi AI w Google przez LiteScrape (najwyżej 15 zapytań)")
    p.add_argument("--max", type=int, default=15)
    p.add_argument("--out", default="queue/results/reports")
    p.add_argument("--endpoint", action="append", help="ścieżka endpointu AI (można podać kilka)")
    p.add_argument("--per-endpoint", type=int, default=4)
    p.add_argument("--no-search", action="store_true", help="bez testu bloku AI w zwykłym wyszukiwaniu")
    p = add("dataforseo-check", cmd_dataforseo_check,
            "test DataForSEO: saldo i język polski (bez opłat), z --ask jedno pytanie do ChatGPT (ok. 0,004 USD)", vertical=False)
    p.add_argument("--ask", help="pytanie do ChatGPT (płatne, jedno zapytanie od ręki)")
    p.add_argument("--fallback-language", default="en", help="kod języka, gdy polskiego nie ma na liście")
    p.add_argument("--save-raw", help="plik na surową odpowiedź JSON")
    p = add("claude-check", cmd_claude_check, "jedno pytanie do Claude przez API Anthropic (płatne, kilka centów)",
            vertical=False)
    p.add_argument("--ask", required=True, help="pytanie do Claude")
    p.add_argument("--city", help="miasto do lokalizacji wyszukiwania")
    p.add_argument("--save-raw", help="plik na surową odpowiedź JSON")
    p = add("geo-measure", cmd_geo_measure,
            "pomiary odpowiedzi AI (Gemini, AI Mode, AI Overview przez LiteScrape; chatgpt przez DataForSEO; claude przez "
            "API Anthropic) do schematu geo (płatne, bezpiecznik 1000 na przebieg)")
    p.add_argument("--industry", dest="vertical", help="branża (pakiet packages/verticals/<branża>, domyślnie nieruchomosci); to samo co --vertical")
    p.add_argument("--cities", type=int, default=3, help="ile największych miast (wg opublikowanych wpisów)")
    p.add_argument("--platforms", default="gemini,google_ai_mode,google_ai_overview")
    p.add_argument("--per-city-prompts", type=int, default=2, help="ile pytań z biblioteki na miasto")
    p.add_argument("--max-calls", type=int, default=20, help="limit płatnych zapytań (bezpiecznik 1000)")
    p.add_argument("--max-age-days", type=int, default=7, help="świeży pomiar młodszy niż tyle dni jest używany ponownie")
    p.add_argument("--save-raw", help="katalog na surowe odpowiedzi (jeden plik JSON na pomiar)")
    p.add_argument("--dry-run", action="store_true", help="tylko pokaż plan i trafienia pamięci podręcznej, bez zapytań")
    p = add("geo-ranking", cmd_geo_ranking,
            "pomiar w AI co tydzień: fraza rankingowa + miasta i województwa, wszystkie portale (płatne)")
    p.add_argument("--only", help="tylko jeden portal (domyślnie wszystkie z geo_ranking)")
    p.add_argument("--platforms", default="gemini,google_ai_mode,google_ai_overview,bing_ai_mode,chatgpt,claude")
    p.add_argument("--workers", type=int, default=10, help="ile zapytań LiteScrape naraz")
    p.add_argument("--max-calls", type=int, default=6000, help="limit płatnych zapytań LiteScrape na przebieg")
    p.add_argument("--max-chatgpt", type=int, default=1500, help="limit pytań do ChatGPT na przebieg")
    p.add_argument("--max-claude", type=int, default=1500, help="limit pytań do Claude na przebieg")
    p.add_argument("--max-minutes", type=int, default=330)
    p.add_argument("--min-balance", type=int, default=10000,
                   help="poniżej tego salda LiteScrape nie mierzymy (zostaje dla robota)")
    p.add_argument("--every-days", type=int, default=None,
                   help="nadpisuje częstotliwości fraz z panelu (domyślnie każda fraza ma swoją)")
    p.add_argument("--dry-run", action="store_true", help="tylko policz pytania i koszt, bez zapytań")
    p = add("seo-keywords", cmd_seo_keywords, "badanie fraz w Google: wyszukiwania i czy mamy stronę (płatne)")
    p.add_argument("--only", help="tylko jeden portal")
    p.add_argument("--budget", type=float, default=3.0, help="najwyższy koszt przebiegu w USD")
    p.add_argument("--dry-run", action="store_true", help="tylko pokaż słowa i najwyższy koszt, bez zapytań")
    p.add_argument("--import", dest="import_file", help="wczytaj frazy naszych stron o Tajlandii z pliku (bez opłat)")
    p = add("seo-topics", cmd_seo_topics, "pytania na bloga dla Claude Code i wczytanie tematów (bez opłat)")
    p.add_argument("--only", help="tylko jeden portal (przy --export)")
    p.add_argument("--export", help="zapisz ponumerowane pytania do pliku")
    p.add_argument("--import", dest="import_file", help="wczytaj tematy z pliku do bazy")
    add("geo-mark-weak", cmd_geo_mark_weak, "oznacz niepewne trafienia firm o ogólnych nazwach (za darmo)")
    p = add("litescrape-check", cmd_litescrape_check, "test LiteScrape na żywo (najwyżej 4 zapytania)")
    p.add_argument("--city", default="Gdynia")
    p.add_argument("--firms", type=int, default=5)
    p = add("google-reviews", cmd_google_reviews, "ocena i opinie z Map Google (LiteScrape, klucz w panelu)")
    p.add_argument("--limit", type=int, default=400)
    p.add_argument("--max-age-days", type=int, default=30, help="odśwież firmy pobrane dawniej niż tyle dni (0 = wszystkie)")
    p.add_argument("--ready-only", action="store_true",
                   help="także firmy z wpisem gotowym do publikacji (domyślnie włączone w nowych branżach)")
    p = add("contacts", cmd_contacts, "telefon, e-mail firmowy i social media ze stron biur")
    p.add_argument("--limit", type=int, default=300)
    p.add_argument("--only-new", action="store_true", help="tylko firmy jeszcze niesprawdzone (po każdym przebiegu)")
    p.add_argument("--published-only", action="store_true", help="tylko firmy z opublikowanym wpisem (uzupełnienie wstecz)")
    p.add_argument("--ready-only", action="store_true", help="tylko firmy z wpisem opublikowanym albo gotowym do publikacji (zwalidowany opis)")
    p = add("details", cmd_details, "cennik i cechy firm z ich stron (LiteScrape tylko, gdy strona blokuje serwer)")
    p.add_argument("--limit", type=int, default=100)
    p.add_argument("--max-age-days", type=int, default=30, help="odczytaj ponownie firmy sprawdzone dawniej niż tyle dni")
    p.add_argument("--only-new", action="store_true", help="tylko firmy jeszcze niesprawdzone")
    p = add("publish-ready", cmd_publish_ready, "opublikuj wpisy spełniające bramkę (gdy auto_publish = true)")
    p.add_argument("--limit", type=int, default=200)
    add(
        "requeue-lost", cmd_requeue_lost,
        "zadania bez pliku paczki oznacz jako failed (tylko po pobraniu kolejki z queue-data, przed crawl-deep)",
    )
    p = add("indexnow", cmd_indexnow, "zgłoś Bingowi (IndexNow) nowe i zmienione strony z mapy strony (tylko nieruchomości)")
    p.add_argument("--all", action="store_true", help="zgłoś wszystkie adresy z mapy strony, nie tylko zmienione")
    p.add_argument("--dry-run", action="store_true", help="tylko policz adresy, bez wysyłki")
    p = add("bundle", cmd_bundle, "S6: przygotuj paczki dla Claude Code")
    p.add_argument("--limit", type=int, default=50)

    add("import", cmd_import, "S7: zwaliduj i zaimportuj wyniki z kolejki")
    p = add("site-review", cmd_site_review,
            "przegląd stron firm: screeny i pomiary (shoot), oceny Claude Code (import), sprawdzenie wyniku (validate), "
            "liczby (status); bez płatnych usług")
    p.add_argument("action", choices=["shoot", "import", "validate", "status"])
    p.add_argument("--limit", type=int, default=50, help="ile stron w jednym przebiegu (shoot)")
    p.add_argument("--city", help="tylko firmy z miasta (slug, np. wroclaw)")
    p.add_argument("--host", help="tylko jedna domena (np. przyklad.pl)")
    p.add_argument("--again", action="store_true", help="także strony już przeglądane (nowe screeny zerują ocenę)")
    p.add_argument("--retry-failed", action="store_true", help="ponów strony, które się nie otworzyły (do 3 prób, co dobę)")
    p.add_argument("--bundle", help="paczka (validate)")
    p.add_argument("--result", help="wynik oceny (validate)")
    p = add("validate", cmd_validate, "zwaliduj pojedynczy wynik względem paczki", vertical=False)
    p.add_argument("--bundle", required=True)
    p.add_argument("--result", required=True)
    p.add_argument("--max-overlap", type=float, default=0.2)
    p = add("ab-search", cmd_ab_search, "porównaj dostawców wyszukiwania na zestawie podmiotów", vertical=False)
    p.add_argument("--csv", required=True)
    p.add_argument("--providers", default="brave,serper")
    p.add_argument("--queries-per-entity", type=int, default=2)
    add("status", cmd_status, "liczby rekordów według statusów (domeny, wpisy i kolejka wskazanej branży)")
    add("backlog", cmd_backlog, "ile pracy czeka na automat (do decyzji o kolejnym przebiegu)")
    add(
        "purge-personal", cmd_purge_personal,
        "usuń dane z formularzy i statystyki wejść po okresie przechowywania (12 lub 24 mies.)", vertical=False,
    )
    return parser


def _numeric(data: dict) -> dict:
    return {k: v for k, v in data.items() if isinstance(v, (int, float)) and not isinstance(v, bool)}


class Stopped(BaseException):
    """Proces dostał sygnał zatrzymania (limit czasu `timeout`, anulowanie zadania). BaseException, a nie Exception,
    żeby nie połknęły go bloki `except Exception` w etapach, które tolerują pojedyncze błędy."""


def _raise_stopped(signum, _frame) -> None:
    raise Stopped(signal.Signals(signum).name)


def _close_open_runs_after_stop() -> int:
    """Zamyka osobnym połączeniem przebiegi tego procesu, które zostały otwarte (połączenie robocze może być w połowie
    transakcji). Krótkie limity, bo po sygnale zostaje mało czasu."""
    from .repo import OPEN_RUNS, close_open_runs

    if not OPEN_RUNS:
        return 0
    try:
        with connect() as conn:
            conn.execute("set lock_timeout = '5s'")
            conn.execute("set statement_timeout = '10s'")
            closed = close_open_runs(conn, OPEN_RUNS)
            conn.commit()
            OPEN_RUNS.clear()
            return closed
    except Exception as exc:  # noqa: BLE001 - przy zatrzymaniu nic więcej nie zrobimy, sprzątanie dokończy close_stale_runs
        print(f"nie udało się zamknąć przebiegów po zatrzymaniu: {exc}", file=sys.stderr)
        return 0


def _run_logged(args) -> int:
    """Zapisuje start polecenia od razu (widać go w panelu jako trwające), a po końcu wynik albo błąd."""
    from .repo import Repo

    try:
        log_conn = connect()
        repo = Repo(log_conn)
        run_id = repo.start_run(LOGGED[args.cmd], repo.vertical_id_by_slug(getattr(args, "vertical", None)))
        log_conn.commit()
    except Exception:  # noqa: BLE001 - brak bazy nie może zatrzymać właściwej pracy
        return args.func(args)
    try:
        # Sprzątanie po przebiegach ubitych bez zapisu końca (np. utrata maszyny), żeby panel nie pokazywał ich jako "trwa".
        repo.close_stale_runs()
        log_conn.commit()
    except Exception:  # noqa: BLE001 - sprzątanie nie może zatrzymać właściwej pracy
        log_conn.rollback()
    _LAST.clear()
    try:
        code = args.func(args)
    except Exception as exc:
        repo.finish_run(run_id, "failed", _numeric(_LAST), errors=[{"message": str(exc)[:500]}])
        log_conn.commit()
        log_conn.close()
        raise
    repo.finish_run(run_id, "ok" if code == 0 else "failed", _numeric(_LAST))
    log_conn.commit()
    log_conn.close()
    return code


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    previous = {sig: signal.signal(sig, _raise_stopped) for sig in (signal.SIGTERM, signal.SIGINT)}
    try:
        if args.cmd in LOGGED and not getattr(args, "dry_run", False):
            return _run_logged(args)
        return args.func(args)
    except Stopped as stop:
        for sig, handler in previous.items():
            signal.signal(sig, signal.SIG_IGN)
        closed = _close_open_runs_after_stop()
        print(f"zatrzymane ({stop}), przebiegi zamknięte jako 'limit czasu': {closed}", file=sys.stderr)
        return 124
    finally:
        for sig, handler in previous.items():
            signal.signal(sig, handler)


if __name__ == "__main__":
    sys.exit(main())

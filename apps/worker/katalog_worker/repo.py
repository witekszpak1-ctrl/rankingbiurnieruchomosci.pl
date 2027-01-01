"""Warstwa zapisu do bazy. Cienkie funkcje SQL bez ukrytej logiki. Transakcjami steruje wywołujący."""

from __future__ import annotations

import json
import re
import unicodedata
from datetime import datetime, timezone

import psycopg
from psycopg.types.json import Jsonb

from .extract import classify_email
from .registry.base import RegistryEntity
from .verticals import VerticalConfig


# Przebiegi rozpoczęte w tym procesie i jeszcze niezamknięte. Przy zatrzymaniu procesu (limit czasu, anulowanie)
# cli zamyka je osobnym połączeniem, żeby w panelu nie wisiały jako "trwa".
OPEN_RUNS: set[str] = set()
STALE_RUN_HOURS = 5
STALE_RUN_MESSAGE = "przebieg przerwany bez zapisu końca (limit czasu zadania), zapisane wyniki zostają; czas końca nieznany"
TIME_LIMIT_MESSAGE = "zatrzymany po limicie czasu, to co zrobiono do tej chwili jest zapisane"


def close_open_runs(conn: psycopg.Connection, run_ids: set[str] | list[str], message: str = TIME_LIMIT_MESSAGE) -> int:
    """Zamyka wskazane przebiegi jako zatrzymane po limicie czasu (status failed z licznikiem time_limit)."""
    ids = [str(i) for i in run_ids]
    if not ids:
        return 0
    rows = conn.execute(
        """update pipeline_runs
              set status = 'failed', finished_at = clock_timestamp(),
                  counts = counts || '{"time_limit": 1}'::jsonb,
                  errors = errors || %s
            where id = any(%s::uuid[]) and status = 'running'
        returning id""",
        (Jsonb([{"message": message}]), ids),
    ).fetchall()
    return len(rows)


def slugify(text: str) -> str:
    text = text.replace("ł", "l").replace("Ł", "L")
    folded = "".join(c for c in unicodedata.normalize("NFKD", text) if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", "-", folded.lower()).strip("-")


class DbCache:
    """Cache odpowiedzi rejestrów w tabeli registry_cache (implementuje RegistryCache)."""

    def __init__(self, conn: psycopg.Connection) -> None:
        self._conn = conn

    def get(self, source: str, key: str, max_age_days: int) -> dict | None:
        row = self._conn.execute(
            """select payload from registry_cache
               where source = %s and key = %s and fetched_at > now() - make_interval(days => %s)""",
            (source, key, max_age_days),
        ).fetchone()
        return row["payload"] if row else None

    def put(self, source: str, key: str, payload: dict) -> None:
        self._conn.execute(
            """insert into registry_cache (source, key, payload, fetched_at) values (%s, %s, %s, now())
               on conflict (source, key) do update set payload = excluded.payload, fetched_at = now()""",
            (source, key, Jsonb(payload)),
        )


DEFAULT_VERTICAL = "nieruchomosci"


class Repo:
    def __init__(self, conn: psycopg.Connection) -> None:
        self.conn = conn
        self._default_flags: dict[str, bool] = {}

    # ------------------------------------------------------------------ zakres branży

    def is_default_vertical(self, vertical_id: str) -> bool:
        """Czy to branża domyślna (nieruchomości). Tylko ona dostaje domeny bez branży (sprzed migracji 0021)."""
        key = str(vertical_id)
        if key not in self._default_flags:
            row = self.conn.execute("select slug from verticals where id = %s", (key,)).fetchone()
            self._default_flags[key] = bool(row) and row["slug"] == DEFAULT_VERTICAL
        return self._default_flags[key]

    def domain_scope(self, vertical_id: str | None, alias: str = "d") -> tuple[str, tuple]:
        """Warunek SQL ograniczający domeny do branży (fragment i parametry). Bez branży (None) bez ograniczenia.
        Domena bez branży (dodana przez kod sprzed migracji 0021) należy do nieruchomości."""
        if vertical_id is None:
            return "true", ()
        return (
            f"({alias}.vertical_id = %s or ({alias}.vertical_id is null and %s))",
            (str(vertical_id), self.is_default_vertical(vertical_id)),
        )

    # ------------------------------------------------------------------ słowniki

    def ensure_vertical(self, cfg: VerticalConfig) -> str:
        """Id branży; wiersz powstaje przy pierwszym użyciu i jest uzupełniany tylko, gdy nazwa lub domena się zmieniły.

        Bez zmiany nie piszemy do wiersza: samo `on conflict do update` blokuje wiersz branży do końca transakcji.
        Szukanie firm (collect-sample) trzyma taką transakcję otwartą przez wiele minut zapytań LiteScrape, więc
        import i publish-ready tej samej branży czekały na nią po kilkanaście minut (przebieg import z 28.11)."""
        current = self.conn.execute("select id, name, domain from verticals where slug = %s", (cfg.slug,)).fetchone()
        if current and current["name"] == cfg.name and current["domain"] == cfg.domain:
            return str(current["id"])
        row = self.conn.execute(
            """insert into verticals (slug, name, domain) values (%s, %s, %s)
               on conflict (slug) do update set name = excluded.name, domain = excluded.domain
               returning id""",
            (cfg.slug, cfg.name, cfg.domain),
        ).fetchone()
        return str(row["id"])

    def vertical_id_by_slug(self, slug: str | None) -> str | None:
        """Id istniejącej branży (bez tworzenia wiersza); None, gdy brak slugu albo wiersza."""
        if not slug:
            return None
        row = self.conn.execute("select id from verticals where slug = %s", (slug,)).fetchone()
        return str(row["id"]) if row else None

    def ensure_city(self, name: str) -> str:
        row = self.conn.execute(
            """insert into cities (name, slug) values (%s, %s)
               on conflict (slug) do update set name = cities.name returning id""",
            (name, slugify(name)),
        ).fetchone()
        return str(row["id"])

    def ensure_city_with_priority(self, name: str, priority: int) -> int:
        """Dodaje miasto z listy branży. Zwraca 1, gdy miasto było nowe. Istniejącemu ustawia kolejność tylko gdy jej brak."""
        row = self.conn.execute(
            """insert into cities (name, slug, search_priority) values (%s, %s, %s)
               on conflict (slug) do update set search_priority = coalesce(cities.search_priority, excluded.search_priority)
               returning (xmax = 0) as inserted""",
            (name, slugify(name), priority),
        ).fetchone()
        return int(bool(row["inserted"]))

    def ensure_city_for_vertical(self, vertical_id: str, name: str, priority: int) -> int:
        """Miasto z listy branży innej niż nieruchomości: wpis w vertical_cities (stan kolejki tej branży). Nowe miasto
        w tabeli cities powstaje z wyłączonym szukaniem, żeby nie trafiło do kolejki nieruchomości. Zwraca 1, gdy
        miasto było nowe w kolejce tej branży."""
        city = self.conn.execute(
            """insert into cities (name, slug, search_enabled) values (%s, %s, false)
               on conflict (slug) do update set name = cities.name returning id""",
            (name, slugify(name)),
        ).fetchone()
        row = self.conn.execute(
            """insert into vertical_cities (vertical_id, city_id, search_priority) values (%s, %s, %s)
               on conflict (vertical_id, city_id) do update
                 set search_priority = coalesce(vertical_cities.search_priority, excluded.search_priority)
               returning (xmax = 0) as inserted""",
            (vertical_id, city["id"], priority),
        ).fetchone()
        return int(bool(row["inserted"]))

    def mark_city_searched(self, name: str, vertical_id: str | None = None) -> None:
        if vertical_id is not None and not self.is_default_vertical(vertical_id):
            self.conn.execute(
                """update vertical_cities set last_searched_at = now()
                   where vertical_id = %s and city_id = (select id from cities where slug = %s)""",
                (vertical_id, slugify(name)),
            )
            return
        self.conn.execute("update cities set last_searched_at = now() where slug = %s", (slugify(name),))

    def city_search_queue(self, vertical_id: str | None = None) -> list[dict]:
        """Kolejka miast. Nieruchomości (i brak branży): kolumny cities.* sterowane z panelu. Inne branże: vertical_cities."""
        if vertical_id is not None and not self.is_default_vertical(vertical_id):
            return self.conn.execute(
                """select c.name, c.slug, v.last_searched_at, v.deep_requested_at,
                          (v.deep_search or coalesce(v.search_priority, 999) <= 12) as deep
                   from vertical_cities v join cities c on c.id = v.city_id
                   where v.vertical_id = %s and v.search_enabled
                   order by (v.deep_requested_at is null), v.deep_requested_at,
                            (v.last_searched_at is not null), v.search_priority nulls last, c.name""",
                (vertical_id,),
            ).fetchall()
        return self.conn.execute(
            """select name, slug, last_searched_at, deep_requested_at,
                      (deep_search or coalesce(search_priority, 999) <= 12) as deep
               from cities where search_enabled and slug not in ('miasto', 'miejscowosc', 'nowy', 'stare')
               order by (deep_requested_at is null), deep_requested_at,
                        (last_searched_at is not null), search_priority nulls last, name"""
        ).fetchall()

    def cities_unsearched_count(self, vertical_id: str | None = None) -> int:
        if vertical_id is not None and not self.is_default_vertical(vertical_id):
            row = self.conn.execute(
                "select count(*) as n from vertical_cities where vertical_id = %s and search_enabled and last_searched_at is null",
                (vertical_id,),
            ).fetchone()
        else:
            row = self.conn.execute(
                "select count(*) as n from cities where search_enabled and last_searched_at is null"
            ).fetchone()
        return int(row["n"])

    # ------------------------------------------------------------------ przebiegi i wyszukiwanie

    def start_run(self, stage: str, vertical_id: str | None) -> str:
        row = self.conn.execute(
            "insert into pipeline_runs (stage, vertical_id, started_at) values (%s, %s, clock_timestamp()) returning id",
            (stage, vertical_id),
        ).fetchone()
        OPEN_RUNS.add(str(row["id"]))
        return str(row["id"])

    def finish_run(self, run_id: str, status: str, counts: dict, cost_usd: float = 0.0, errors: list | None = None) -> None:
        self.conn.execute(
            """update pipeline_runs set status = %s, counts = %s, cost_usd = %s, errors = %s, finished_at = clock_timestamp()
               where id = %s""",
            (status, Jsonb(counts), cost_usd, Jsonb(errors or []), run_id),
        )
        OPEN_RUNS.discard(str(run_id))

    def close_stale_runs(self, hours: int = STALE_RUN_HOURS) -> int:
        """Przebiegi "trwa" starsze niż `hours` godzin oznacza jako zatrzymane. Najdłuższe zadanie GitHub ma limit 4 godzin,
        więc taki przebieg na pewno już nie działa (proces ubity bez zapisu końca). Czas końca nieznany: wpisujemy górną
        granicę, czyli start + limit zadania."""
        rows = self.conn.execute(
            """update pipeline_runs
                  set status = 'failed',
                      finished_at = least(clock_timestamp(), started_at + interval '4 hours'),
                      counts = counts || '{"time_limit": 1}'::jsonb,
                      errors = errors || %s
                where status = 'running' and started_at < clock_timestamp() - make_interval(hours => %s)
            returning id""",
            (Jsonb([{"message": STALE_RUN_MESSAGE}]), hours),
        ).fetchall()
        return len(rows)

    def known_session_files(self) -> set[str]:
        """Nazwy plików raportów sesji Claude, które już są w pipeline_runs (jedno zapytanie zamiast jednego na plik)."""
        rows = self.conn.execute(
            "select counts->>'file' as f from pipeline_runs where stage = 'claude_session' and counts ? 'file'"
        ).fetchall()
        return {r["f"] for r in rows}

    def save_session_run(self, counts: dict, started_at: str, finished_at: str | None, status: str, errors) -> bool:
        """Zapisuje raport sesji Claude jako przebieg 'claude_session'. False, gdy ten plik już był zapisany."""
        exists = self.conn.execute(
            "select 1 from pipeline_runs where stage = 'claude_session' and counts->>'file' = %s", (counts["file"],)
        ).fetchone()
        if exists:
            return False
        self.conn.execute(
            """insert into pipeline_runs (stage, status, counts, errors, started_at, finished_at)
               values ('claude_session', %s, %s, %s, %s, coalesce(%s::timestamptz, %s::timestamptz))""",
            (status, Jsonb(counts), Jsonb(errors or []), started_at, finished_at, started_at),
        )
        return True

    def record_query(
        self, run_id: str, vertical_id: str, provider: str, query: str, params: dict,
        results_count: int, new_domains: int, cost_usd: float,
    ) -> str:
        row = self.conn.execute(
            """insert into search_queries (run_id, vertical_id, provider, query, params, results_count, new_domains, cost_usd)
               values (%s, %s, %s, %s, %s, %s, %s, %s) returning id""",
            (run_id, vertical_id, provider, query, Jsonb(params), results_count, new_domains, cost_usd),
        ).fetchone()
        return str(row["id"])

    def record_results(self, query_id: str, rows: list[tuple[str, str, int]]) -> None:
        """Zapisuje tylko adres, domenę i pozycję wyniku (bez tytułów i snippetów). Jednym poleceniem dla całej
        strony wyników: baza jest daleko od runnera, a pojedyncze zapisy po 10 na zapytanie spowalniały szukanie."""
        if not rows:
            return
        with self.conn.cursor() as cur:
            cur.executemany(
                "insert into search_results (query_id, url, host, rank) values (%s, %s, %s, %s)",
                [(query_id, url, host, rank) for url, host, rank in rows],
            )

    def candidate_source_imported(self, source_sha256: str) -> bool:
        """Czy plik z wynikami wyszukiwania (po sumie SHA-256) został już zaimportowany."""
        row = self.conn.execute(
            "select 1 from search_queries where params->>'source_sha256' = %s limit 1", (source_sha256,)
        ).fetchone()
        return row is not None

    def known_hosts(self) -> set[str]:
        return {r["host"] for r in self.conn.execute("select host from domains").fetchall()}

    # ------------------------------------------------------------------ domeny

    def upsert_domain(
        self, host: str, canonical_url: str, city_hint: str | None = None, vertical_id: str | None = None,
    ) -> tuple[str, bool]:
        """Nowa domena dostaje branżę wyszukiwania, które ją znalazło. Istniejąca zostaje przy swojej branży."""
        row = self.conn.execute(
            """insert into domains (host, canonical_url, city_hint, vertical_id) values (%s, %s, %s, %s)
               on conflict (host) do nothing returning id""",
            (host, canonical_url, city_hint, vertical_id),
        ).fetchone()
        if row:
            return str(row["id"]), True
        existing = self.conn.execute("select id from domains where host = %s", (host,)).fetchone()
        return str(existing["id"]), False

    def domains_to_probe(self, limit: int, vertical_id: str | None = None) -> list[dict]:
        scope, params = self.domain_scope(vertical_id)
        return self.conn.execute(
            f"""select d.id, d.host, d.canonical_url, d.city_hint from domains d
               where d.classification = 'unknown' and d.verification_status = 'candidate'
                 and (d.last_checked_at is null or d.last_checked_at < now() - interval '1 day')
                 and {scope}
               order by d.first_seen_at limit %s""",
            (*params, limit),
        ).fetchall()

    def update_domain_classification(
        self, domain_id: str, label: str, reasons: list[str], *, robots_status: str | None = None,
        verification_status: str | None = None,
    ) -> None:
        self.conn.execute(
            """update domains set classification = %s, classification_reasons = %s,
                 robots_status = coalesce(%s, robots_status),
                 verification_status = coalesce(%s, verification_status), last_checked_at = now()
               where id = %s""",
            (label, Jsonb(reasons), robots_status, verification_status, domain_id),
        )

    def requeue_probe(self, domain_id: str, reason: str) -> None:
        """Domena do ponownego pobrania przez probe (np. zrzuty stron zniknęły z pamięci podręcznej runnera)."""
        self.conn.execute(
            """update domains set classification = 'unknown', verification_status = 'candidate',
                 classification_reasons = %s, last_checked_at = null where id = %s""",
            (Jsonb([reason]), domain_id),
        )

    def touch_domain(self, domain_id: str, reasons: list[str], robots_status: str | None = None) -> None:
        self.conn.execute(
            """update domains set classification_reasons = %s, robots_status = coalesce(%s, robots_status),
                 last_checked_at = now() where id = %s""",
            (Jsonb(reasons), robots_status, domain_id),
        )

    def domains_to_verify(self, limit: int, vertical_id: str | None = None) -> list[dict]:
        scope, params = self.domain_scope(vertical_id)
        return self.conn.execute(
            f"""select d.id, d.host, d.canonical_url, d.city_hint, d.classification, d.brand_id from domains d
               where ((d.classification in ('official', 'uncertain') and d.verification_status = 'candidate')
                  or (d.classification in ('official', 'uncertain') and d.verification_status = 'needs_review'
                      and d.brand_id is null))
                 and {scope}
               order by d.first_seen_at limit %s""",
            (*params, limit),
        ).fetchall()

    def domains_to_reverify(self, limit: int, vertical_id: str | None = None) -> list[dict]:
        """Biura bez potwierdzenia w rejestrze (z marką), sprawdzane ponownie najwyżej raz na 30 dni."""
        scope, params = self.domain_scope(vertical_id)
        return self.conn.execute(
            f"""select d.id, d.host, d.canonical_url, d.city_hint, d.classification, d.brand_id from domains d
               where d.verification_status = 'needs_review' and d.brand_id is not null
                 and d.classification = 'official'
                 and (d.reverified_at is null or d.reverified_at < now() - interval '30 days')
                 and exists (select 1 from crawl_pages p where p.domain_id = d.id)
                 and {scope}
               order by d.reverified_at nulls first, d.first_seen_at limit %s""",
            (*params, limit),
        ).fetchall()

    def mark_reverified(self, domain_id: str) -> None:
        self.conn.execute("update domains set reverified_at = now() where id = %s", (domain_id,))

    def attach_brand_to_entity(self, brand_id: str, legal_entity_id: str) -> bool:
        """Łączy markę bez podmiotu z podmiotem z rejestru. Nie łączy, gdy podmiot ma już markę o tej nazwie."""
        row = self.conn.execute(
            """update brands b set legal_entity_id = %s
               where b.id = %s and b.legal_entity_id is null
                 and not exists (select 1 from brands o where o.legal_entity_id = %s and o.name = b.name and o.id <> b.id)
               returning b.id""",
            (legal_entity_id, brand_id, legal_entity_id),
        ).fetchone()
        return row is not None

    def update_domain_verification(
        self, domain_id: str, score: int, status: str, legal_entity_id: str | None, brand_id: str | None,
        reasons: list[str] | None = None,
    ) -> None:
        self.conn.execute(
            """update domains set verification_score = %s, verification_status = %s, legal_entity_id = %s,
                 brand_id = %s, verification_reasons = %s, last_checked_at = now() where id = %s""",
            (score, status, legal_entity_id, brand_id, Jsonb(reasons or []), domain_id),
        )

    def domains_for_deep_crawl(self, limit: int, vertical_id: str | None = None) -> list[dict]:
        scope, params = self.domain_scope(vertical_id)
        return self.conn.execute(
            f"""select d.id, d.host, d.canonical_url from domains d
               where (d.verification_status = 'verified' or (d.verification_status = 'needs_review' and d.brand_id is not null))
                 and (select count(*) from crawl_pages p where p.domain_id = d.id) < 3
                 and (d.deep_crawled_at is null or d.deep_crawled_at < now() - interval '7 days')
                 and {scope}
               order by d.first_seen_at limit %s""",
            (*params, limit),
        ).fetchall()

    def mark_deep_crawled(self, domain_id: str) -> None:
        self.conn.execute("update domains set deep_crawled_at = now() where id = %s", (domain_id,))

    def domains_awaiting_bundle(self, limit: int, vertical_id: str | None = None) -> list[dict]:
        """Zweryfikowane domeny marek, które czekają na paczkę opisu (do ponownego pobrania stron, gdy zrzutów brak)."""
        scope, params = self.domain_scope(vertical_id)
        return self.conn.execute(
            f"""select distinct d.id, d.host, d.canonical_url, d.first_seen_at from domains d
               join brands b on b.id = d.brand_id
               join listings l on l.brand_id = b.id and l.status in ('verified', 'needs_review')
               where d.verification_status in ('verified', 'needs_review')
                 and not exists (select 1 from descriptions x where x.brand_id = b.id and x.status <> 'rejected')
                 and not exists (select 1 from queue_items q where q.brand_id = b.id and q.type = 'describe'
                                 and q.status in ('pending', 'claimed'))
                 -- firma pominięta przez sesję opisów nie dostanie paczki (brands_needing_description), więc nie
                 -- pobieramy jej stron w każdym przebiegu; inaczej zajmowały limit crawl-deep przed firmami bez opisu
                 and not exists (select 1 from queue_items q where q.brand_id = b.id and q.type = 'describe'
                                 and q.status = 'rejected'
                                 and q.validator_report -> 'errors' @> '[{{"code": "skipped"}}]'::jsonb)
                 and {scope}
               order by d.first_seen_at limit %s""",
            (*params, limit),
        ).fetchall()

    # ------------------------------------------------------------------ strony

    def record_page(
        self, domain_id: str, url: str, http_status: int | None, content_hash: str | None,
        storage_path: str | None, method: str, robots_allowed: bool | None, size: int | None,
    ) -> str:
        row = self.conn.execute(
            """insert into crawl_pages (domain_id, url, http_status, content_hash, storage_path, fetch_method,
                                        robots_allowed, bytes)
               values (%s, %s, %s, %s, %s, %s, %s, %s)
               on conflict (domain_id, url, content_hash) do update set fetched_at = now() returning id""",
            (domain_id, url, http_status, content_hash, storage_path, method, robots_allowed, size),
        ).fetchone()
        return str(row["id"])

    def pages_for_domain(self, domain_id: str) -> list[dict]:
        return self.conn.execute(
            """select distinct on (url) id, url, storage_path, content_hash from crawl_pages
               where domain_id = %s and storage_path is not null order by url, fetched_at desc""",
            (domain_id,),
        ).fetchall()

    # ------------------------------------------------------------------ podmioty

    def upsert_legal_entity(self, entity: RegistryEntity) -> str:
        kind = "spolka" if entity.krs else "jdg"
        address = {"street": entity.street, "postcode": entity.postcode, "city": entity.city}
        row = self.conn.execute(
            """insert into legal_entities (nip, regon, krs, name, legal_form, entity_kind, vat_status, start_date,
                                           pkd_main, pkd_codes, registered_address, registry_source, registry_synced_at)
               values (%(nip)s, %(regon)s, %(krs)s, %(name)s, %(form)s, %(kind)s, %(vat)s, %(start)s,
                       %(pkd_main)s, %(pkd)s, %(addr)s, %(source)s, now())
               on conflict (nip) do update set
                 regon = coalesce(excluded.regon, legal_entities.regon),
                 krs = coalesce(excluded.krs, legal_entities.krs),
                 name = excluded.name,
                 legal_form = coalesce(excluded.legal_form, legal_entities.legal_form),
                 entity_kind = coalesce(excluded.entity_kind, legal_entities.entity_kind),
                 vat_status = coalesce(excluded.vat_status, legal_entities.vat_status),
                 start_date = coalesce(excluded.start_date, legal_entities.start_date),
                 pkd_main = coalesce(excluded.pkd_main, legal_entities.pkd_main),
                 pkd_codes = case when cardinality(excluded.pkd_codes) > 0 then excluded.pkd_codes
                                  else legal_entities.pkd_codes end,
                 registered_address = coalesce(excluded.registered_address, legal_entities.registered_address),
                 registry_source = excluded.registry_source,
                 registry_synced_at = now(), updated_at = now()
               returning id""",
            {
                "nip": entity.nip, "regon": entity.regon, "krs": entity.krs, "name": entity.name,
                "form": entity.legal_form, "kind": kind, "vat": entity.vat_status, "start": entity.start_date,
                "pkd_main": entity.pkd_codes[0] if entity.pkd_codes else None, "pkd": entity.pkd_codes,
                "addr": Jsonb(address), "source": entity.source,
            },
        ).fetchone()
        return str(row["id"])

    def insert_unregistered_brand(self, name: str) -> str:
        """Marka biura bez potwierdzenia w rejestrze (bez podmiotu). Każda domena dostaje własną markę."""
        row = self.conn.execute(
            "insert into brands (legal_entity_id, name, slug) values (null, %s, %s) returning id", (name, slugify(name))
        ).fetchone()
        return str(row["id"])

    def upsert_brand(self, legal_entity_id: str, name: str) -> str:
        row = self.conn.execute(
            """insert into brands (legal_entity_id, name, slug) values (%s, %s, %s)
               on conflict (legal_entity_id, name) do update set name = excluded.name returning id""",
            (legal_entity_id, name, slugify(name)),
        ).fetchone()
        return str(row["id"])

    def catalog_city_names(self) -> list[str]:
        """Miasta z co najmniej jednym opublikowanym wpisem (mają stronę w katalogu)."""
        return [r["name"] for r in self.conn.execute(
            "select c.name from cities c where exists (select 1 from listings l where l.city_id = c.id and l.status = 'published')"
        ).fetchall()]

    def city_names(self) -> list[str]:
        return [r["name"] for r in self.conn.execute("select name from cities").fetchall()]

    def domains_without_city(self, limit: int, vertical_id: str, mark: str) -> list[dict]:
        """Firmy z marką, ale bez wpisu w branży (miasta nie udało się potwierdzić), których jeszcze nie pytaliśmy."""
        scope, params = self.domain_scope(vertical_id)
        return self.conn.execute(
            f"""select d.id, d.host, d.city_hint, d.brand_id, b.name from domains d join brands b on b.id = d.brand_id
               where d.verification_status = 'needs_review' and d.classification in ('official', 'uncertain')
                 and not coalesce(d.verification_reasons, '[]'::jsonb) @> %s
                 and not exists (select 1 from listings l where l.brand_id = d.brand_id and l.vertical_id = %s)
                 and {scope}
               order by d.first_seen_at desc limit %s""",
            (Jsonb([mark]), vertical_id, *params, limit),
        ).fetchall()

    def add_verification_reason(self, domain_id: str, reason: str) -> None:
        self.conn.execute(
            "update domains set verification_reasons = coalesce(verification_reasons, '[]'::jsonb) || %s where id = %s",
            (Jsonb([reason]), domain_id),
        )

    def set_listing_city_source(self, listing_id: str, source: str) -> None:
        self.conn.execute(
            "update listings set city_source = %s, city_source_at = now() where id = %s", (source, listing_id)
        )

    def brand_address_facts(self, brand_id: str) -> list[dict]:
        return self.conn.execute(
            """select value #>> '{}' as value, coalesce(quote, '') as quote from facts
               where brand_id = %s and is_current and type in ('address', 'address_hint')""",
            (brand_id,),
        ).fetchall()

    def brand_registry_city(self, brand_id: str) -> str | None:
        row = self.conn.execute(
            """select le.registered_address ->> 'city' as city from brands b
               join legal_entities le on le.id = b.legal_entity_id where b.id = %s""",
            (brand_id,),
        ).fetchone()
        return row["city"] if row else None

    def brand_host(self, brand_id: str) -> str | None:
        row = self.conn.execute(
            "select host from domains where brand_id = %s order by verification_score desc nulls last limit 1",
            (brand_id,),
        ).fetchone()
        return row["host"] if row else None

    def primary_listings_for_city_report(self, vertical_id: str | None = None) -> list[dict]:
        """Opublikowane wpisy główne (bez wpisów z kroku miast dodatkowych) z miastem wyszukiwania."""
        return self.conn.execute(
            """select l.id, l.brand_id, l.vertical_id, l.slug, l.city_id, c.name as city_name, c.slug as city_slug,
                      b.name as brand_name, l.city_source,
                      (select d.city_hint from domains d where d.brand_id = b.id
                        order by d.verification_score desc nulls last limit 1) as city_hint
               from listings l join brands b on b.id = l.brand_id join cities c on c.id = l.city_id
               where l.status = 'published'
                 and not exists (select 1 from audit_log a where a.entity_type = 'listing'
                                 and a.entity_id = l.id::text and a.action = 'listing.publish_extra_city')
                 and (%s::uuid is null or l.vertical_id = %s::uuid)
               order by c.name, b.name""",
            (vertical_id, vertical_id),
        ).fetchall()

    def brand_listing_in_city(self, brand_id: str, vertical_id: str, city_id: str) -> dict | None:
        return self.conn.execute(
            "select id, status, slug from listings where brand_id = %s and vertical_id = %s and city_id = %s",
            (brand_id, vertical_id, city_id),
        ).fetchone()

    def move_listing(self, listing_id: str, city_id: str, slug: str) -> None:
        self.conn.execute("update listings set city_id = %s, slug = %s where id = %s", (city_id, slug, listing_id))

    def add_listing_redirect(self, from_path: str, listing_id: str) -> None:
        self.conn.execute(
            """insert into listing_redirects (from_path, listing_id) values (%s, %s)
               on conflict (from_path) do update set listing_id = excluded.listing_id, created_at = now()""",
            (from_path, listing_id),
        )

    def published_listings_overview(self, vertical_id: str | None = None) -> list[dict]:
        """Opublikowane wpisy z danymi marki do raportów nazw i duplikatów (etap 3 planu poprawy)."""
        return self.conn.execute(
            """select l.id, l.brand_id, l.vertical_id, l.city_id, l.slug, c.name as city_name, c.slug as city_slug,
                      b.name as brand_name, le.nip, le.name as legal_name,
                      (select d.host from domains d where d.brand_id = b.id
                        order by d.verification_score desc nulls last limit 1) as host,
                      (select count(*) from facts f where f.brand_id = b.id and f.is_current) as facts,
                      (select count(*) from offers o where o.brand_id = b.id and o.is_active) as offers,
                      (select min(coalesce(l2.published_at, l2.created_at)) from listings l2
                        where l2.brand_id = b.id and l2.status = 'published') as first_published,
                      exists (select 1 from audit_log a where a.entity_type = 'listing' and a.entity_id = l.id::text
                              and a.action = 'listing.publish_extra_city') as is_extra
               from listings l join brands b on b.id = l.brand_id join cities c on c.id = l.city_id
               left join legal_entities le on le.id = b.legal_entity_id
               where l.status = 'published' and l.slug is not null
                 and (%s::uuid is null or l.vertical_id = %s::uuid)
               order by b.id, l.published_at nulls last""",
            (vertical_id, vertical_id),
        ).fetchall()

    def brand_titles(self, brand_id: str) -> list[str]:
        rows = self.conn.execute(
            "select value #>> '{}' as v from facts where brand_id = %s and is_current and type = 'site_title'",
            (brand_id,),
        ).fetchall()
        return [r["v"] for r in rows if r["v"]]

    def brand_description(self, brand_id: str) -> str | None:
        row = self.conn.execute(
            """select body from descriptions where brand_id = %s and status in ('validated', 'published')
               order by version desc limit 1""",
            (brand_id,),
        ).fetchone()
        return row["body"] if row else None

    def reassign_listing(self, listing_id: str, brand_id: str) -> None:
        self.conn.execute("update listings set brand_id = %s where id = %s", (brand_id, listing_id))

    def opted_out(self, brand_id: str) -> bool:
        """Firma, która zażądała usunięcia wpisu: domena jest na liście w ustawieniu `opt_out_hosts` (tablica hostów)."""
        return self.conn.execute(
            """select 1 from domains d join settings s on s.key = 'opt_out_hosts'
               where d.brand_id = %s and jsonb_exists(s.value, d.host) limit 1""",
            (brand_id,),
        ).fetchone() is not None

    def upsert_listing(self, brand_id: str, vertical_id: str, city_id: str, status: str) -> str:
        if self.opted_out(brand_id):
            status = "removed"
        row = self.conn.execute(
            """insert into listings (brand_id, vertical_id, city_id, status) values (%s, %s, %s, %s)
               on conflict (brand_id, vertical_id, city_id) do update set status = excluded.status
                 where listings.status not in ('published', 'removed')
               returning id""",
            (brand_id, vertical_id, city_id, status),
        ).fetchone()
        if row:
            return str(row["id"])
        existing = self.conn.execute(
            "select id from listings where brand_id = %s and vertical_id = %s and city_id = %s",
            (brand_id, vertical_id, city_id),
        ).fetchone()
        return str(existing["id"])

    # ------------------------------------------------------------------ fakty, ceny, opisy

    def add_fact(
        self, brand_id: str, type_: str, value, quote: str | None, source_url: str | None, method: str,
        confidence: float | None = None,
    ) -> str:
        """Dodaje fakt. Jeśli taki sam (typ i wartość) jest już bieżący, zwraca jego id."""
        existing = self.conn.execute(
            """select id from facts where brand_id = %s and type = %s and value = %s and is_current""",
            (brand_id, type_, Jsonb(value)),
        ).fetchone()
        if existing:
            return str(existing["id"])
        row = self.conn.execute(
            """insert into facts (brand_id, type, value, quote, source_url, method, confidence)
               values (%s, %s, %s, %s, %s, %s, %s) returning id""",
            (brand_id, type_, Jsonb(value), quote, source_url, method, confidence),
        ).fetchone()
        return str(row["id"])

    def replace_price_items(self, brand_id: str, items: list[dict]) -> int:
        """Oznacza dotychczasowe ceny tych usług jako nieaktualne i zapisuje nowe."""
        for item in items:
            self.conn.execute(
                "update price_items set is_current = false where brand_id = %s and service = %s and is_current",
                (brand_id, item["service"]),
            )
            self.conn.execute(
                """insert into price_items (brand_id, service, unit, amount_min, amount_max, tax_mode, conditions,
                                            price_status, quote, source_url)
                   values (%(brand_id)s, %(service)s, %(unit)s, %(amount_min)s, %(amount_max)s, %(tax_mode)s,
                           %(conditions)s, 'public', %(quote)s, %(source_url)s)""",
                {**item, "brand_id": brand_id},
            )
        return len(items)

    def add_description(
        self, brand_id: str, body: str, fact_ids: list[str], report: dict, author: str, status: str
    ) -> str:
        row = self.conn.execute(
            """insert into descriptions (brand_id, version, body, fact_ids, validator_report, author, status)
               values (%s, coalesce((select max(version) from descriptions where brand_id = %s), 0) + 1,
                       %s, %s::uuid[], %s, %s, %s) returning id""",
            (brand_id, brand_id, body, fact_ids, Jsonb(report), author, status),
        ).fetchone()
        return str(row["id"])

    def brands_needing_description(self, limit: int, vertical_id: str | None = None) -> list[dict]:
        scope, params = self.domain_scope(vertical_id)
        listing_scope, listing_params = ("true", ()) if vertical_id is None else ("l.vertical_id = %s", (str(vertical_id),))
        return self.conn.execute(
            f"""select b.id as brand_id, b.name, l.city_id, c.name as city, d.id as domain_id, d.host
               from brands b
               join listings l on l.brand_id = b.id and l.status in ('verified', 'needs_review')
               join cities c on c.id = l.city_id
               join domains d on d.brand_id = b.id
               where not exists (select 1 from descriptions x where x.brand_id = b.id and x.status <> 'rejected')
                 and not exists (select 1 from queue_items q where q.brand_id = b.id and q.type = 'describe'
                                 and q.status in ('pending', 'claimed'))
                 -- firma pominięta przez sesję opisów (urząd, deweloper, portal): paczki nie budujemy od nowa
                 and not exists (select 1 from queue_items q where q.brand_id = b.id and q.type = 'describe'
                                 and q.status = 'rejected'
                                 and q.validator_report -> 'errors' @> '[{{"code": "skipped"}}]'::jsonb)
                 and {scope} and {listing_scope}
               order by b.created_at limit %s""",
            (*params, *listing_params, limit),
        ).fetchall()

    def domains_needing_classification(self, limit: int, vertical_id: str | None = None) -> list[dict]:
        scope, params = self.domain_scope(vertical_id)
        return self.conn.execute(
            f"""select d.id, d.host, d.canonical_url, d.classification_reasons from domains d
               where d.classification = 'uncertain' and d.verification_status = 'candidate'
                 and not exists (select 1 from queue_items q where q.domain_id = d.id and q.type = 'classify'
                                 and q.status in ('pending', 'claimed', 'done'))
                 and {scope}
               order by d.first_seen_at limit %s""",
            (*params, limit),
        ).fetchall()

    def rename_brand(self, brand_id: str, name: str) -> None:
        # Inna marka tej samej spółki może już mieć tę nazwę (duplikat pod innym adresem): wtedy zostawiamy
        # starą nazwę zamiast łamać unikalność (legal_entity_id, name) i przerywać cały import.
        self.conn.execute(
            """update brands b set name = %s where b.id = %s and b.name <> %s
               and not exists (select 1 from brands o where o.id <> b.id
                               and o.legal_entity_id = b.legal_entity_id and o.name = %s)""",
            (name, brand_id, name, name),
        )

    def set_setting(self, key: str, value) -> None:
        import json

        if value is None:
            self.conn.execute("delete from settings where key = %s", (key,))
            return
        self.conn.execute(
            """insert into settings (key, value) values (%s, %s::jsonb)
               on conflict (key) do update set value = excluded.value""",
            (key, json.dumps(value, ensure_ascii=False)),
        )

    def setting(self, key: str, default):
        row = self.conn.execute("select value from settings where key = %s", (key,)).fetchone()
        return row["value"] if row else default

    # ------------------------------------------------------------------ liczniki płatnych API (api_usage.py)

    def api_usage_seed(self, service: str) -> int:
        """Zużycie w bieżącym miesiącu sprzed wprowadzenia licznika (dolny szacunek z danych)."""
        month_start = "date_trunc('month', now() at time zone 'UTC') at time zone 'UTC'"
        if service == "google_places":
            row = self.conn.execute(f"select count(*) as n from google_places where fetched_at >= {month_start}").fetchone()
        elif service in ("serper", "brave"):
            row = self.conn.execute(
                f"select count(*) as n from search_queries where provider = %s and created_at >= {month_start}", (service,)
            ).fetchone()
        else:
            return 0
        return int(row["n"] or 0)

    def api_usage_status(self, service: str) -> tuple[int, int | None]:
        """(zużycie w tym miesiącu, limit). Bez licznika na ten miesiąc zużycie to szacunek z danych."""
        from .api_usage import SETTINGS_KEY, limit_of, month_key, used_in

        value = self.setting(SETTINGS_KEY, {}) or {}
        used = used_in(value, month_key(), service)
        return (used if used is not None else self.api_usage_seed(service)), limit_of(value, service)

    def api_usage_reserve(self, service: str, count: int = 1) -> tuple[bool, int, int | None]:
        """Rezerwuje zapytania w liczniku miesiąca (blokada wiersza, zatwierdzone od razu). (czy wolno, zużycie, limit)."""
        from .api_usage import SETTINGS_KEY, month_key, reserve

        self.conn.commit()
        with self.conn.transaction():
            self.conn.execute(
                "insert into settings (key, value) values (%s, '{}'::jsonb) on conflict (key) do nothing", (SETTINGS_KEY,)
            )
            row = self.conn.execute("select value from settings where key = %s for update", (SETTINGS_KEY,)).fetchone()
            value = row["value"] if row else {}
            month = month_key()
            seed = 0 if ((value or {}).get("months") or {}).get(month, {}).get(service) is not None else self.api_usage_seed(service)
            allowed, new_value, used, limit = reserve(value, month, service, seed=seed, count=count)
            self.conn.execute(
                "update settings set value = %s, updated_at = now() where key = %s", (Jsonb(new_value), SETTINGS_KEY)
            )
        return allowed, used, limit

    def api_usage_add(self, counts: dict[str, int]) -> None:
        """Dopisuje zużycie do licznika miesiąca (np. zapytania LiteScrape po zakończonym poleceniu)."""
        from .api_usage import SETTINGS_KEY, add, month_key

        if not any(counts.values()):
            return
        self.conn.commit()
        with self.conn.transaction():
            self.conn.execute(
                "insert into settings (key, value) values (%s, '{}'::jsonb) on conflict (key) do nothing", (SETTINGS_KEY,)
            )
            row = self.conn.execute("select value from settings where key = %s for update", (SETTINGS_KEY,)).fetchone()
            new_value = add(row["value"] if row else {}, month_key(), counts)
            self.conn.execute(
                "update settings set value = %s, updated_at = now() where key = %s", (Jsonb(new_value), SETTINGS_KEY)
            )

    def has_validated_description(self, vertical_id: str) -> bool:
        """Czy jakikolwiek wpis branży w statusie verified/needs_review ma zwalidowany opis. Warunek konieczny bramki
        publikacji (zob. listings_ready_to_publish): bez niego nie ma co liczyć reszty (fakty, miasta, decyzje)."""
        return self.conn.execute(
            """select 1 from listings l
               where l.vertical_id = %s and l.status in ('verified', 'needs_review')
                 and exists (select 1 from descriptions x where x.brand_id = l.brand_id and x.status = 'validated')
               limit 1""",
            (str(vertical_id),),
        ).fetchone() is not None

    def listings_ready_to_publish(
        self, min_facts: int, limit: int, vertical_id: str | None = None, require_checks: bool = False,
        exclude_description: str | None = None,
    ) -> list[dict]:
        """Wpisy spełniające bramkę publikacji: domena zweryfikowana, zwalidowany opis, minimum faktów.

        require_checks (nowe branże): dodatkowo firma ma za sobą próbę odczytu logo i zdjęcia (brands.image_checked_at,
        ustawia je krok contacts także gdy nic nie znalazł) i próbę sprawdzenia ocen Google (wiersz google_places).
        Bramka pyta o próbę, nie o wynik (decyzja właściciela z 30.11.2026): nieudane sprawdzenie nie blokuje dodania,
        oceny dojdą przy ponownej próbie.

        exclude_description: wpisy z opisem pasującym do wyrażenia pomijamy (publication.exclude_description)."""
        checks = (
            """and b.image_checked_at is not null
                 and exists (select 1 from google_places g where g.brand_id = b.id)"""
            if require_checks else ""
        )
        listing_scope, listing_params = ("true", ()) if vertical_id is None else ("l.vertical_id = %s", (str(vertical_id),))
        excluded, excluded_params = ("", ())
        if exclude_description:
            excluded = """and coalesce((select x.body::text from descriptions x where x.brand_id = b.id
                       and x.status <> 'rejected' order by x.version desc limit 1), '') !~* %s"""
            excluded_params = (exclude_description,)
        return self.conn.execute(
            f"""select l.id, l.vertical_id, l.city_id, l.slug, c.name as city_name, b.id as brand_id, b.name as brand_name,
                      (select d.city_hint from domains d where d.brand_id = b.id
                        and d.verification_status in ('verified', 'needs_review')
                        order by d.verification_score desc nulls last limit 1) as city_hint,
                      (select x.id from descriptions x where x.brand_id = b.id and x.status <> 'rejected'
                        order by x.version desc limit 1) as description_id
               from listings l
               join brands b on b.id = l.brand_id
               join cities c on c.id = l.city_id
               where l.status in ('verified', 'needs_review')
                 and exists (select 1 from domains d where d.brand_id = b.id
                             and d.verification_status in ('verified', 'needs_review'))
                 and (select x.status from descriptions x where x.brand_id = b.id and x.status <> 'rejected'
                       order by x.version desc limit 1) = 'validated'
                 and (select count(*) from facts f where f.brand_id = b.id and f.is_current) >= %s
                 {checks}
                 {excluded}
                 and {listing_scope}
               order by l.created_at limit %s""",
            (min_facts, *excluded_params, *listing_params, limit),
        ).fetchall()

    def brand_has_listing_in_city(self, brand_id: str, vertical_id: str, city_id: str, except_listing_id: str) -> bool:
        return self.conn.execute(
            "select 1 from listings where brand_id = %s and vertical_id = %s and city_id = %s and id <> %s",
            (brand_id, vertical_id, city_id, except_listing_id),
        ).fetchone() is not None

    def brands_with_published_listing(self) -> list[dict]:
        return self.conn.execute(
            """select distinct on (b.id, l.vertical_id) b.id as brand_id, b.name as brand_name, l.vertical_id
               from brands b join listings l on l.brand_id = b.id and l.status = 'published'
               order by b.id, l.vertical_id"""
        ).fetchall()

    # Dane do stage_extra_cities pobierane naraz dla wszystkich firm (zapytanie na firmę trwało przez sieć ~25 min).
    def listings_by_brand(self) -> list[dict]:
        return self.conn.execute(
            """select l.brand_id, l.vertical_id, l.id, l.city_id, l.status from listings l
               where exists (select 1 from listings p where p.brand_id = l.brand_id and p.status = 'published')"""
        ).fetchall()

    def auto_extra_listings_all(self) -> list[dict]:
        """Wpisy dodane przez extra-cities, z ostatnią akcją z dziennika (żeby nie przywracać wycofanych ręcznie).

        Bez wpisów z ustalonym źródłem miasta (city_source): taki wpis stał się głównym wpisem firmy (np. raport miast
        przeniósł do niego firmę z innego miasta), więc krok miast dodatkowych nie może go wycofać.
        """
        return self.conn.execute(
            """select l.brand_id, l.vertical_id, l.id, l.city_id, l.status, l.slug,
                      (select a.action from audit_log a where a.entity_type = 'listing' and a.entity_id = l.id::text
                       order by a.at desc, a.id desc limit 1) as last_action
               from listings l
               where l.city_source is null
                 and exists (select 1 from audit_log a where a.entity_type = 'listing' and a.entity_id = l.id::text
                             and a.action = 'listing.publish_extra_city')"""
        ).fetchall()

    def set_listing_status(self, listing_id: str, status: str) -> None:
        self.conn.execute("update listings set status = %s where id = %s", (status, listing_id))

    def active_offer_texts_all(self) -> list[dict]:
        return self.conn.execute(
            """select brand_id, title, url from offers where is_active
                 and last_seen_at > now() - interval '14 days'"""
        ).fetchall()

    def address_texts_all(self) -> list[dict]:
        rows = self.conn.execute(
            """select brand_id, value #>> '{}' as v from facts where is_current
                 and type in ('address', 'address_hint')"""
        ).fetchall()
        return [r for r in rows if r["v"]]

    def brand_fact_text(self, brand_id: str) -> str:
        rows = self.conn.execute(
            "select value #>> '{}' as v, coalesce(quote, '') as q from facts where brand_id = %s and is_current",
            (brand_id,),
        ).fetchall()
        return " ".join(f"{r['v']} {r['q']}" for r in rows)

    def taken_slugs(self, vertical_id: str, city_id: str) -> set[str]:
        rows = self.conn.execute(
            "select slug from listings where vertical_id = %s and city_id = %s and slug is not null",
            (vertical_id, city_id),
        ).fetchall()
        return {r["slug"] for r in rows}

    def publish_listing(self, listing_id: str, city_id: str, slug: str, description_id: str | None) -> None:
        row = self.conn.execute("select brand_id from listings where id = %s", (listing_id,)).fetchone()
        if row and self.opted_out(str(row["brand_id"])):
            return
        self.conn.execute(
            """update listings set status = 'published', city_id = %s, slug = %s, noindex = false,
                      published_at = coalesce(published_at, now()) where id = %s""",
            (city_id, slug, listing_id),
        )
        if description_id:
            self.conn.execute(
                "update descriptions set status = 'published' where id = %s and status = 'validated'", (description_id,)
            )

    def write_audit(self, actor: str, action: str, entity_type: str, entity_id: str, before, after) -> None:
        self.conn.execute(
            """insert into audit_log (actor, action, entity_type, entity_id, before, after)
               values (%s, %s, %s, %s, %s, %s)""",
            (actor, action, entity_type, entity_id, Jsonb(before), Jsonb(after)),
        )

    # ------------------------------------------------------------------ dane z formularzy

    def purge_personal_data(self, months: dict[str, int]) -> dict[str, int]:
        """Usuwa dane z formularzy i statystyki wejść starsze niż okres przechowywania z polityki prywatności (miesiące)."""
        tables = {"leads": "leads", "requests": "requests", "claims": "owner_claims", "visits": "page_views"}
        counts: dict[str, int] = {}
        for key, table in tables.items():
            if key not in months:
                continue
            counts[key] = self.conn.execute(
                f"delete from {table} where created_at < now() - make_interval(months => %s)",  # noqa: S608 (stała nazwa)
                (int(months[key]),),
            ).rowcount
        return counts

    # ------------------------------------------------------------------ oferty

    def domains_for_offers(self, limit: int, vertical_id: str | None = None) -> list[dict]:
        """Zweryfikowane domeny marek z opublikowanym wpisem, najdawniej sprawdzane pierwsze."""
        scope, params = self.domain_scope(vertical_id)
        return self.conn.execute(
            f"""select d.id, d.host, d.canonical_url, d.brand_id, d.offers_url, d.offers_checked_at from domains d
               where d.verification_status in ('verified', 'needs_review') and d.brand_id is not null
                 and exists (select 1 from listings l where l.brand_id = d.brand_id and l.status = 'published')
                 and {scope}
               order by d.offers_checked_at nulls first, d.host limit %s""",
            (*params, limit),
        ).fetchall()

    def save_offers(self, domain_id: str, brand_id: str, offers: list) -> dict:
        """Zapisuje oferty z udanego odczytu. Oferty tej domeny spoza odczytu przestają być aktywne."""
        from .urls import canonical_url

        counts = {"new": 0, "updated": 0, "deactivated": 0}
        keys: list[str] = []
        for offer in offers:
            key = canonical_url(offer.url)
            if key in keys:
                continue
            keys.append(key)
            row = self.conn.execute(
                """insert into offers (brand_id, domain_id, url, url_key, title, position,
                                      price_amount, price_currency, price_period)
                   values (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                   on conflict (domain_id, url_key) do update
                     set url = excluded.url, title = excluded.title, position = excluded.position,
                         price_amount = excluded.price_amount, price_currency = excluded.price_currency,
                         price_period = excluded.price_period,
                         brand_id = excluded.brand_id, is_active = true, last_seen_at = now()
                   returning (xmax = 0) as inserted""",
                (brand_id, domain_id, offer.url, key, offer.title, offer.position,
                 getattr(offer, "price_amount", None), getattr(offer, "price_currency", None),
                 getattr(offer, "price_period", None)),
            ).fetchone()
            counts["new" if row["inserted"] else "updated"] += 1
        counts["deactivated"] = self.conn.execute(
            "update offers set is_active = false where domain_id = %s and is_active and not (url_key = any(%s))",
            (domain_id, keys),
        ).rowcount
        return counts

    # Wpis firmy "gotowy": opublikowany albo (zweryfikowany/do przeglądu) ze zwalidowanym opisem, czyli taki, który
    # po sprawdzeniu logo i ocen przejdzie bramkę publikacji. Firmy bez opisu nie kosztują płatnych zapytań.
    _READY_LISTING = """(l.status = 'published' or (l.status in ('verified', 'needs_review')
                          and exists (select 1 from descriptions x where x.brand_id = l.brand_id and x.status = 'validated')))"""

    def domains_for_contacts(
        self, limit: int, only_new: bool = False, vertical_id: str | None = None,
        published_only: bool = False, ready_only: bool = False, missing_email: bool = False,
    ) -> list[dict]:
        """Zweryfikowane domeny marek z wpisem w katalogu albo w przygotowaniu, jedna domena na markę.
        Najpierw marki jeszcze nigdy niesprawdzone; only_new = tylko takie (szybkie uzupełnienie nowych firm).
        published_only: tylko marki z opublikowanym wpisem (uzupełnienie wstecz); ready_only: tylko marki z wpisem
        opublikowanym albo gotowym do publikacji (zwalidowany opis); missing_email: tylko marki bez zapisanego adresu
        e-mail (ponowne szukanie maili bez ruszania firm, które adres już mają)."""
        scope, params = self.domain_scope(vertical_id)
        if published_only:
            statuses = "l.status = 'published'"
        elif ready_only:
            statuses = self._READY_LISTING
        else:
            statuses = "l.status in ('published', 'verified', 'needs_review')"
        return self.conn.execute(
            f"""select * from (
                 select distinct on (d.brand_id) d.id, d.host, d.canonical_url, d.brand_id, b.image_checked_at
                 from domains d join brands b on b.id = d.brand_id
                 where d.verification_status in ('verified', 'needs_review')
                   and exists (select 1 from listings l where l.brand_id = d.brand_id and {statuses})
                   and (not %s or b.image_checked_at is null)
                   and (not %s or not exists (select 1 from contacts c where c.brand_id = d.brand_id and c.kind = 'email'))
                   and {scope}
                 order by d.brand_id, d.verification_score desc nulls last
               ) x order by image_checked_at nulls first limit %s""",
            (only_new, missing_email, *params, limit),
        ).fetchall()

    def domains_for_details(
        self, limit: int, vertical_id: str, max_age_days: int = 30, only_new: bool = False,
    ) -> list[dict]:
        """Firmy branży (wpis opublikowany albo gotowy do publikacji) do odczytu cennika i cech: najpierw nigdy
        niesprawdzone, potem sprawdzone dawniej niż max_age_days; only_new = tylko nigdy niesprawdzone.
        Firma, której strony nie udało się ani razu pobrać (także przez LiteScrape), wraca po dobie (retry = true)."""
        scope, params = self.domain_scope(vertical_id)
        return self.conn.execute(
            f"""select * from (
                 select distinct on (d.brand_id) d.id, d.host, d.canonical_url, d.brand_id, bd.checked_at,
                        coalesce(not bd.reachable, false) as retry
                 from domains d
                 left join brand_details bd on bd.brand_id = d.brand_id and bd.vertical_id = %s
                 where d.verification_status in ('verified', 'needs_review')
                   and exists (select 1 from listings l where l.brand_id = d.brand_id and l.vertical_id = %s
                               and {self._READY_LISTING})
                   and (bd.brand_id is null
                        or (not bd.reachable and bd.checked_at < now() - interval '1 day')
                        or (not %s and bd.checked_at < now() - make_interval(days => %s)))
                   and {scope}
                 order by d.brand_id, d.verification_score desc nulls last
               ) x order by checked_at nulls first limit %s""",
            (str(vertical_id), str(vertical_id), only_new, max_age_days, *params, limit),
        ).fetchall()

    def save_brand_details(
        self, brand_id: str, vertical_id: str, features: list[dict], price_url: str | None, price_rows: list[dict],
    ) -> None:
        self.conn.execute(
            """insert into brand_details (brand_id, vertical_id, features, price_url, price_rows)
               values (%s, %s, %s, %s, %s)
               on conflict (brand_id, vertical_id) do update set checked_at = now(), reachable = true,
                 features = excluded.features, price_url = excluded.price_url, price_rows = excluded.price_rows""",
            (brand_id, str(vertical_id), Jsonb(features), price_url, Jsonb(price_rows)),
        )

    def mark_details_unreachable(self, brand_id: str, vertical_id: str) -> None:
        """Strona nie odpowiada: zapamiętujemy próbę, a wcześniej odczytane dane zostają bez zmian."""
        self.conn.execute(
            """insert into brand_details (brand_id, vertical_id, reachable) values (%s, %s, false)
               on conflict (brand_id, vertical_id) do update set checked_at = now()""",
            (brand_id, str(vertical_id)),
        )

    def save_contacts(self, brand_id: str, found: dict) -> None:
        """Zastępuje telefony, e-maile i profile społecznościowe marki tymi z ostatniego odczytu strony."""
        self.conn.execute("delete from contacts where brand_id = %s", (brand_id,))
        for value, source in found.get("phones", []):
            self.conn.execute(
                "insert into contacts (brand_id, kind, value, source_url) values (%s, 'phone', %s, %s) on conflict do nothing",
                (brand_id, value, source),
            )
        for value, source in found.get("emails", []):
            self.conn.execute(
                """insert into contacts (brand_id, kind, value, email_kind, source_url)
                   values (%s, 'email', %s, %s, %s) on conflict do nothing""",
                (brand_id, value, "role" if classify_email(value) == "role" else "unknown", source),
            )
        self.conn.execute("delete from social_links where brand_id = %s", (brand_id,))
        for network, url, source in found.get("socials", []):
            self.conn.execute(
                """insert into social_links (brand_id, network, url, verified, source_url)
                   values (%s, %s, %s, true, %s) on conflict do nothing""",
                (brand_id, network, url, source),
            )

    def brands_for_google_reviews(
        self, limit: int, max_age_days: int, vertical_id: str | None = None, for_publication: bool = False,
    ) -> list[dict]:
        """Firmy do pobrania ocen Google: nigdy niepobrane, potem najdawniej odświeżane (jedna pozycja na firmę).
        Firma sprawdzona (google_places.fetched_at) młodsza niż max_age_days jest pomijana.

        for_publication (nowe branże): także firmy z wpisem gotowym do publikacji (zwalidowany opis), bo bramka
        publikacji wymaga sprawdzonych ocen, a wpis jest publikowany dopiero po nich; opublikowane idą pierwsze.
        Wiersz ze statusem error (zapytanie się nie udało) jest ponawiany po dobie, a nie po max_age_days."""
        listing_scope, listing_params = ("true", ()) if vertical_id is None else ("l.vertical_id = %s", (str(vertical_id),))
        statuses = self._READY_LISTING if for_publication else "l.status = 'published'"
        stale = "g.fetched_at < now() - make_interval(days => %s)"
        if for_publication:
            stale = f"({stale} or (g.status = 'error' and g.fetched_at < now() - interval '1 day'))"
        return self.conn.execute(
            f"""select * from (
                 select distinct on (b.id) b.id as brand_id, b.name, c.name as city, d.canonical_url as website,
                        g.fetched_at, (l.status = 'published') as is_published
                 from listings l
                 join brands b on b.id = l.brand_id join cities c on c.id = l.city_id
                 left join lateral (select canonical_url from domains where brand_id = b.id
                                    order by verification_score desc nulls last limit 1) d on true
                 left join google_places g on g.brand_id = b.id
                 where {statuses}
                   and (g.fetched_at is null or {stale})
                   and {listing_scope}
                 order by b.id, (l.status = 'published') desc, l.created_at
               ) x order by is_published desc, fetched_at nulls first limit %s""",
            (max_age_days, *listing_params, limit),
        ).fetchall()

    def save_google_place(self, brand_id: str, result) -> None:
        """Zapisuje wynik. Przy błędzie API poprzednie dane zostają, zmienia się tylko status i data.
        Gdy Mapy nie znalazły firmy, a wcześniej miała ocenę, ocena i opinie zostają (zmienia się tylko data):
        wyszukiwanie po nazwie bywa zawodne, a lepiej pokazać starszą ocenę niż żadną."""
        if result.status == "not_found":
            kept = self.conn.execute(
                "update google_places set fetched_at = now() where brand_id = %s and status = 'ok' returning brand_id",
                (brand_id,),
            ).fetchone()
            if kept:
                return
        if result.status == "error":
            self.conn.execute(
                """insert into google_places (brand_id, status) values (%s, 'error')
                   on conflict (brand_id) do update set status = 'error', fetched_at = now()""",
                (brand_id,),
            )
            return
        self.conn.execute(
            """insert into google_places (brand_id, place_id, rating, rating_count, maps_url, reviews, status)
               values (%s, %s, %s, %s, %s, %s, %s)
               on conflict (brand_id) do update set place_id = excluded.place_id, rating = excluded.rating,
                 rating_count = excluded.rating_count, maps_url = excluded.maps_url,
                 -- opinie nie doszły (chwilowy błąd drugiego zapytania): zostają poprzednie
                 reviews = case when jsonb_array_length(excluded.reviews) = 0 and coalesce(excluded.rating_count, 0) > 0
                                then google_places.reviews else excluded.reviews end,
                 status = excluded.status, fetched_at = now()""",
            (brand_id, result.place_id, result.rating, result.rating_count, result.maps_url,
             Jsonb(result.reviews), result.status),
        )

    def save_brand_logo_cover(self, brand_id: str, images: dict) -> None:
        """Logo i zdjęcie firmy. Brak w nowym odczycie nie kasuje poprzedniej wartości."""
        self.conn.execute(
            "update brands set logo_url = coalesce(%s, logo_url), cover_url = coalesce(%s, cover_url) where id = %s",
            (images.get("logo"), images.get("cover"), brand_id),
        )

    def save_brand_image(self, brand_id: str, image: tuple[str, str] | None) -> None:
        """Zapamiętuje obrazek firmy. Gdy odczyt nic nie dał, poprzedni obrazek zostaje."""
        if image:
            self.conn.execute(
                "update brands set image_url = %s, image_kind = %s, image_checked_at = now() where id = %s",
                (image[0], image[1], brand_id),
            )
        else:
            self.conn.execute("update brands set image_checked_at = now() where id = %s", (brand_id,))

    def mark_offers_checked(self, domain_id: str, offers_url: str | None) -> None:
        """Zapamiętuje stronę z ofertami (gdy się udało) i czas sprawdzenia."""
        self.conn.execute(
            "update domains set offers_url = coalesce(%s, offers_url), offers_checked_at = now() where id = %s",
            (offers_url, domain_id),
        )

    # ------------------------------------------------------------------ kolejka

    def queue_item_exists(self, type_: str, bundle_sha256: str, *, brand_id: str | None = None,
                          domain_id: str | None = None) -> bool:
        return self.conn.execute(
            """select 1 from queue_items where type = %s and bundle_sha256 = %s
                 and brand_id is not distinct from %s and domain_id is not distinct from %s""",
            (type_, bundle_sha256, brand_id, domain_id),
        ).fetchone() is not None

    def enqueue(self, type_: str, bundle_path: str, bundle_sha256: str, *, brand_id: str | None = None,
                domain_id: str | None = None) -> str:
        existing = self.conn.execute(
            """select id, status from queue_items where type = %s and bundle_sha256 = %s
                 and brand_id is not distinct from %s and domain_id is not distinct from %s""",
            (type_, bundle_sha256, brand_id, domain_id),
        ).fetchone()
        if existing:
            if existing["status"] == "failed":
                # ta sama paczka zbudowana ponownie (np. po utracie pliku): zadanie wraca do kolejki
                self.conn.execute(
                    """update queue_items set status = 'pending', bundle_path = %s, updated_at = now() where id = %s""",
                    (bundle_path, existing["id"]),
                )
            return str(existing["id"])
        row = self.conn.execute(
            """insert into queue_items (type, brand_id, domain_id, bundle_path, bundle_sha256)
               values (%s, %s, %s, %s, %s) returning id""",
            (type_, brand_id, domain_id, bundle_path, bundle_sha256),
        ).fetchone()
        return str(row["id"])

    def pending_queue_items(self, type_: str | None = None, vertical_id: str | None = None) -> list[dict]:
        """Zadania do zaimportowania. Z branżą tylko zadania jej domen (zadanie opisu przez markę, klasyfikacji przez domenę)."""
        scope, params = self.domain_scope(vertical_id, "dd")
        return self.conn.execute(
            f"""select q.id, q.type, q.brand_id, q.domain_id, q.bundle_path, q.bundle_sha256 from queue_items q
               where q.status = 'pending' and (%s::text is null or q.type = %s)
                 and exists (select 1 from domains dd
                             where (dd.id = q.domain_id or (q.domain_id is null and dd.brand_id = q.brand_id)) and {scope})
               order by q.created_at""",
            (type_, type_, *params),
        ).fetchall()

    def finish_queue_item(self, item_id: str, status: str, result_path: str | None, report: dict) -> None:
        self.conn.execute(
            """update queue_items set status = %s, result_path = %s, validator_report = %s,
                 attempts = attempts + 1, updated_at = now() where id = %s""",
            (status, result_path, Jsonb(report), item_id),
        )

    # ------------------------------------------------------------------ status

    def status_counts(self, vertical_id: str | None = None) -> dict:
        """Liczby rekordów według statusów; z branżą tylko jej domeny, wpisy, zadania i opisy."""
        scope, params = self.domain_scope(vertical_id)
        listing_scope, listing_params = ("true", ()) if vertical_id is None else ("l.vertical_id = %s", (str(vertical_id),))

        def counts(sql: str, p: tuple = ()) -> dict:
            return {r["k"]: r["n"] for r in self.conn.execute(sql, p).fetchall()}

        return {
            "domains_by_status": counts(
                f"select d.verification_status as k, count(*)::int as n from domains d where {scope} group by 1 order by 1",
                params,
            ),
            "domains_by_classification": counts(
                f"select d.classification as k, count(*)::int as n from domains d where {scope} group by 1 order by 1",
                params,
            ),
            "listings_by_status": counts(
                f"select l.status as k, count(*)::int as n from listings l where {listing_scope} group by 1 order by 1",
                listing_params,
            ),
            "queue_by_status": counts(
                f"""select q.type || ':' || q.status as k, count(*)::int as n from queue_items q
                    where exists (select 1 from domains d
                                  where (d.id = q.domain_id or (q.domain_id is null and d.brand_id = q.brand_id)) and {scope})
                    group by 1 order by 1""",
                params,
            ),
            "descriptions_by_status": counts(
                f"""select x.status as k, count(*)::int as n from descriptions x
                    where exists (select 1 from listings l where l.brand_id = x.brand_id and {listing_scope})
                    group by 1 order by 1""",
                listing_params,
            ),
        }


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def dumps(data) -> str:
    return json.dumps(data, ensure_ascii=False, indent=2)

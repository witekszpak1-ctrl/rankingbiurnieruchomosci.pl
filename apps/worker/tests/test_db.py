from __future__ import annotations

import shutil
from pathlib import Path

import psycopg
import pytest

from katalog_worker.db import MigrationError, default_migrations_dir, migrate

EXPECTED_TABLES = {
    "verticals", "vertical_versions", "cities", "legal_entities", "brands", "domains",
    "locations", "contacts", "social_links", "listings", "crawl_pages", "facts",
    "price_items", "review_links", "descriptions", "pipeline_runs", "search_queries",
    "search_results", "queue_items", "registry_cache", "audit_log", "settings",
    "schema_migrations", "requests",
}


def _tables(conn) -> set[str]:
    rows = conn.execute(
        "select table_name from information_schema.tables where table_schema = 'public'"
    ).fetchall()
    return {r["table_name"] for r in rows}


def test_schema_has_expected_tables(db):
    assert EXPECTED_TABLES <= _tables(db)


def test_migrate_is_idempotent(db):
    assert migrate(db) == []  # szablon ma już wszystko zastosowane
    versions = [r["version"] for r in db.execute("select version from schema_migrations order by version").fetchall()]
    assert versions == ["0001_init", "0002_requests", "0003_auto_publish", "0004_offers", "0005_offer_prices", "0006_city_search", "0007_leads", "0008_brand_images", "0009_google_reviews", "0010_brand_logo_cover", "0011_owner_claims", "0012_city_deep_search", "0013_unconfirmed_brands", "0014_city_editorial", "0015_page_views", "0016_page_view_ad_click", "0017_domain_deep_crawled_at", "0018_domain_reverified_at", "0019_listing_city_source_redirects", "0020_domains_brand_idx", "0021_multi_vertical", "0022_listing_premium", "0023_page_views_portal", "0024_brand_details", "0025_award_mails", "0026_requests_portal"]


def test_changed_applied_migration_is_rejected(db, tmp_path):
    copy_dir = tmp_path / "migrations"
    shutil.copytree(default_migrations_dir(), copy_dir)
    (copy_dir / "0001_init.sql").write_text("-- zmienione\n", encoding="utf-8")
    with pytest.raises(MigrationError):
        migrate(db, copy_dir)


def test_nip_constraints(db):
    db.execute("insert into legal_entities (nip, name) values ('7740001454', 'Test SA')")
    with pytest.raises(psycopg.errors.UniqueViolation):
        db.execute("insert into legal_entities (nip, name) values ('7740001454', 'Inny')")
    db.rollback()
    with pytest.raises(psycopg.errors.CheckViolation):
        db.execute("insert into legal_entities (nip, name) values ('123', 'Zly')")
    db.rollback()


def test_listing_unique_per_brand_vertical_city(db):
    entity = db.execute(
        "insert into legal_entities (nip, name) values ('7740001454', 'Test') returning id"
    ).fetchone()["id"]
    brand = db.execute(
        "insert into brands (legal_entity_id, name) values (%s, 'Marka') returning id", (entity,)
    ).fetchone()["id"]
    vertical = db.execute(
        "insert into verticals (slug, name) values ('nieruchomosci', 'Nieruchomości') returning id"
    ).fetchone()["id"]
    city = db.execute(
        "insert into cities (name, slug) values ('Wrocław', 'wroclaw') returning id"
    ).fetchone()["id"]
    db.execute(
        "insert into listings (brand_id, vertical_id, city_id) values (%s, %s, %s)",
        (brand, vertical, city),
    )
    with pytest.raises(psycopg.errors.UniqueViolation):
        db.execute(
            "insert into listings (brand_id, vertical_id, city_id) values (%s, %s, %s)",
            (brand, vertical, city),
        )
    db.rollback()


def test_queue_item_requires_target(db):
    with pytest.raises(psycopg.errors.CheckViolation):
        db.execute(
            "insert into queue_items (type, bundle_path, bundle_sha256) values ('describe', 'x.json', 'abc')"
        )
    db.rollback()


def test_default_dir_points_to_repo_migrations():
    assert Path(default_migrations_dir(), "0001_init.sql").exists()


def test_requests_constraints(db):
    ok = "insert into requests (kind, requester_email, message, nip) values (%s, %s, %s, %s)"
    db.execute(ok, ("correction", "a@b.pl", "Proszę o poprawę adresu firmy.", "1234563218"))
    db.execute(ok, ("removal", "a@b.pl", "Proszę o usunięcie wpisu.", None))
    assert db.execute("select status from requests limit 1").fetchone()["status"] == "new"
    for bad in [
        ("nieznany", "a@b.pl", "Wystarczająco długa treść.", None),  # rodzaj spoza listy
        ("other", "a@b.pl", "krótka", None),  # treść poniżej 10 znaków
        ("other", "a@b.pl", "x" * 2001, None),  # treść powyżej 2000 znaków
        ("other", "a@b.pl", "Wystarczająco długa treść.", "123"),  # zły NIP
    ]:
        with pytest.raises(Exception):
            with db.transaction():
                db.execute(ok, bad)


def test_clean_dsn_extracts_url_from_pasted_text():
    from katalog_worker.db import clean_dsn

    url = "postgresql://u:p@host.example/db?sslmode=require"
    assert clean_dsn(url) == url
    assert clean_dsn(f"  {url}\n") == url
    assert clean_dsn(f"Wartość: {url}") == url  # wklejona cała linia z etykietą
    assert clean_dsn(f'"{url}"') == url
    assert clean_dsn(f"DATABASE_URL={url}") == url
    assert clean_dsn("postgres://u@h/db") == "postgres://u@h/db"
    assert clean_dsn("  host=localhost dbname=x ") == "host=localhost dbname=x"


def test_migrate_needs_no_create_privilege_when_nothing_is_pending(db_url):
    """Pipeline działa na roli bez prawa CREATE: gdy wszystko zastosowane, migrate nie robi żadnego DDL."""
    import uuid

    import psycopg
    from conftest import ADMIN_URL
    from psycopg.conninfo import make_conninfo

    from katalog_worker.db import connect

    role = f"katalog_role_{uuid.uuid4().hex[:8]}"
    admin = psycopg.connect(ADMIN_URL, autocommit=True)
    owner = psycopg.connect(db_url, autocommit=True)
    try:
        admin.execute(f"create role \"{role}\" login password '{role}'")  # CI łączy się po TCP z hasłem
        owner.execute(f'grant usage on schema public to "{role}"')
        owner.execute(f'grant select, insert, update, delete on all tables in schema public to "{role}"')
        owner.execute("revoke create on schema public from public")
        with connect(make_conninfo(db_url, user=role, password=role)) as conn:
            assert migrate(conn) == []
    finally:
        owner.execute(f'drop owned by "{role}"')
        owner.close()
        admin.execute(f'drop role if exists "{role}"')
        admin.close()


def test_clean_dsn_adds_missing_scheme():
    from katalog_worker.db import clean_dsn

    assert clean_dsn("katalog_app:tajne123@ep-x.example.tech/katalog?sslmode=require") == (
        "postgresql://katalog_app:tajne123@ep-x.example.tech/katalog?sslmode=require"
    )
    assert clean_dsn("DATABASE_URL: katalog_app:tajne123@host/db") == "postgresql://katalog_app:tajne123@host/db"


def test_connect_reports_bad_dsn_shape_without_leaking_it(monkeypatch):
    import pytest as _p

    from katalog_worker.db import connect

    secret = "Wartosc tajne-haslo-12345 bez adresu"
    monkeypatch.setenv("DATABASE_URL", secret)
    with _p.raises(RuntimeError) as info:
        connect()
    message = str(info.value)
    assert "niepoprawny format" in message and "zawiera postgresql://: nie" in message
    assert "tajne-haslo-12345" not in message and secret not in message


def test_purge_personal_data_removes_only_expired_form_entries(db):
    from katalog_worker.repo import Repo

    def add(table: str, columns: str, values: str, age: str) -> None:
        db.execute(f"insert into {table} ({columns}, created_at) values ({values}, now() - interval '{age}')")

    lead = "topic, name, email, message", "'kupno', 'Anna', 'a@example.org', 'Szukam mieszkania 2 pokoje'"
    request = "kind, requester_email, message", "'other', 'b@example.org', 'Proszę o dostęp do danych'"
    claim = "name, email, wants", "'Jan Nowak', 'c@example.org', 'update'"
    add("leads", *lead, "13 months")
    add("leads", *lead, "11 months")
    add("requests", *request, "25 months")
    add("requests", *request, "23 months")
    add("owner_claims", *claim, "25 months")
    add("owner_claims", *claim, "1 day")

    visit = "path, kind", "'/wroclaw', 'page'"
    add("page_views", *visit, "25 months")
    add("page_views", *visit, "1 hour")

    counts = Repo(db).purge_personal_data({"leads": 12, "requests": 24, "claims": 24, "visits": 24})
    assert counts == {"leads": 1, "requests": 1, "claims": 1, "visits": 1}
    for table in ("leads", "requests", "owner_claims", "page_views"):
        assert db.execute(f"select count(*)::int as n from {table}").fetchone()["n"] == 1


def test_rename_brand_keeps_old_name_when_sibling_brand_has_it(db):
    from katalog_worker.repo import Repo

    entity = db.execute("insert into legal_entities (nip, name) values ('7740001454', 'Spółka') returning id").fetchone()["id"]
    first = db.execute("insert into brands (legal_entity_id, name) values (%s, 'Kufel Nieruchomości') returning id", (entity,)).fetchone()["id"]
    second = db.execute("insert into brands (legal_entity_id, name) values (%s, 'Agent Żywiec') returning id", (entity,)).fetchone()["id"]
    repo = Repo(db)
    repo.rename_brand(str(second), "Kufel Nieruchomości")  # duplikat nazwy w tej samej spółce: bez wyjątku
    assert db.execute("select name from brands where id = %s", (second,)).fetchone()["name"] == "Agent Żywiec"
    repo.rename_brand(str(second), "Agent Nieruchomości Żywiec")
    assert db.execute("select name from brands where id = %s", (second,)).fetchone()["name"] == "Agent Nieruchomości Żywiec"
    assert db.execute("select name from brands where id = %s", (first,)).fetchone()["name"] == "Kufel Nieruchomości"


def test_details_queue_retries_unreachable_sites_after_a_day(db):
    from katalog_worker.repo import Repo

    vertical = db.execute("insert into verticals (slug, name) values ('warsztaty', 'Warsztaty') returning id").fetchone()["id"]
    brand = db.execute("insert into brands (name) values ('Warsztat') returning id").fetchone()["id"]
    city = db.execute("insert into cities (name, slug) values ('Płock', 'plock') returning id").fetchone()["id"]
    db.execute(
        """insert into domains (host, canonical_url, brand_id, vertical_id, verification_status)
           values ('warsztat.pl', 'https://warsztat.pl/', %s, %s, 'verified')""",
        (brand, vertical),
    )
    db.execute(
        "insert into listings (brand_id, vertical_id, city_id, status) values (%s, %s, %s, 'published')",
        (brand, vertical, city),
    )
    repo = Repo(db)
    queued = lambda: [str(r["brand_id"]) for r in repo.domains_for_details(10, vertical, only_new=True)]  # noqa: E731
    assert queued() == [str(brand)]
    repo.mark_details_unreachable(brand, vertical)
    assert queued() == []
    db.execute("update brand_details set checked_at = now() - interval '12 hours'")
    assert queued() == []
    db.execute("update brand_details set checked_at = now() - interval '2 days'")
    assert queued() == [str(brand)]
    assert repo.domains_for_details(10, vertical, only_new=True)[0]["retry"] is True
    repo.save_brand_details(brand, vertical, [], None, [])
    db.execute("update brand_details set checked_at = now() - interval '8 days'")
    assert queued() == []


def test_opted_out_firm_never_comes_back(db):
    """Firma, która zażądała usunięcia: robot nie zakłada jej nowego wpisu ani nie publikuje wycofanego."""
    from katalog_worker.repo import Repo

    vertical = db.execute("insert into verticals (slug, name) values ('nieruchomosci', 'Nieruchomości') returning id").fetchone()["id"]
    cities = [db.execute("insert into cities (name, slug) values (%s, %s) returning id", c).fetchone()["id"] for c in (("Elbląg", "elblag"), ("Malbork", "malbork"))]
    repo = Repo(db)
    repo.set_setting("opt_out_hosts", ["usunieta.example"])
    status = {}
    for host in ("usunieta.example", "zostaje.example"):
        brand = str(db.execute("insert into brands (name) values (%s) returning id", (host,)).fetchone()["id"])
        db.execute("insert into domains (host, canonical_url, brand_id) values (%s, %s, %s)", (host, f"https://{host}", brand))
        removed = db.execute(
            "insert into listings (brand_id, vertical_id, city_id, status) values (%s, %s, %s, 'removed') returning id",
            (brand, vertical, cities[0]),
        ).fetchone()["id"]
        repo.upsert_listing(brand, str(vertical), str(cities[0]), "verified")
        new = repo.upsert_listing(brand, str(vertical), str(cities[1]), "verified")
        repo.publish_listing(new, str(cities[1]), host.split(".")[0], None)
        status[host] = [db.execute("select status from listings where id = %s", (i,)).fetchone()["status"] for i in (removed, new)]
    assert status == {"usunieta.example": ["removed", "removed"], "zostaje.example": ["removed", "published"]}

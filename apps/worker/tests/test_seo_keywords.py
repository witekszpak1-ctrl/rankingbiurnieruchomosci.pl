from __future__ import annotations

from pathlib import Path

import pytest

from katalog_worker import seo_keywords as sk
from katalog_worker.dataforseo import DataForSeoUnavailable

GEO_DIR = Path(__file__).resolve().parents[3] / "db" / "geo"


def portal(**over):
    values = dict(slug="nieruchomosci", seeds=["biuro nieruchomości", "biura nieruchomości", "agencja nieruchomości"],
                  general=["ranking biur nieruchomości", "biura nieruchomości"], core="biuro nieruchomości",
                  cities=[{"name": "Gdynia", "slug": "gdynia"}, {"name": "Zielona Góra", "slug": "zielona-gora"},
                          {"name": "Góra", "slug": "gora"}])
    return sk.Portal(**{**values, **over})


def test_seeds_are_core_plural_and_one_synonym():
    assert sk.core_phrase("najlepsze biuro nieruchomości") == "biuro nieruchomości"
    assert sk.core_phrase("najlepszy weterynarz") == "weterynarz"
    assert sk.seeds_for("biuro nieruchomości", ["biuro nieruchomości", "agencja nieruchomości"],
                        ["ranking biur nieruchomości", "najlepsze biura nieruchomości", "biura nieruchomości"]) == [
        "biuro nieruchomości", "biura nieruchomości", "agencja nieruchomości"]


def test_page_is_the_city_page_the_home_page_or_none():
    m = sk.PageMatcher(portal())
    assert m.match("biuro nieruchomości gdynia") == ("Gdynia", "/gdynia")
    assert m.match("agencja nieruchomosci w gdyni opinie") == ("Gdynia", "/gdynia")
    assert m.match("biuro nieruchomości zielona góra") == ("Zielona Góra", "/zielona-gora")
    assert m.match("ranking biur nieruchomości") == (None, "/")
    assert m.match("najlepsze biuro nieruchomości w polsce") == (None, "/")
    assert m.match("biura nieruchomości") == (None, "/")
    assert m.match("biuro nieruchomości praca gdynia") == ("Gdynia", None)
    assert m.match("prowizja biura nieruchomości") == (None, None)


def test_item_keeps_volume_difficulty_and_a_year_of_trend():
    months = [{"year": 2025, "month": m, "search_volume": m} for m in range(1, 13)]
    months += [{"year": 2026, "month": 1, "search_volume": 100}]
    row = sk.parse_item({
        "keyword": "  Biuro  Nieruchomości Gdynia ",
        "keyword_info": {"search_volume": 320, "cpc": 1.234, "monthly_searches": list(reversed(months))},
        "keyword_properties": {"keyword_difficulty": 12, "core_keyword": None},
        "search_intent_info": {"main_intent": "commercial"},
    })
    assert row["keyword"] == "biuro nieruchomości gdynia" and row["search_volume"] == 320
    assert row["difficulty"] == 12 and row["cpc_usd"] == 1.23 and row["intent"] == "commercial"
    assert row["trend"] == [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 100]
    assert sk.parse_item({"keyword": ""}) is None


def item(keyword, volume=50):
    return {"keyword": keyword, "keyword_info": {"search_volume": volume}, "keyword_properties": {}}


class FakeLabs:
    def __init__(self, price=0.05, broke_after=None):
        self.calls, self.cost_usd, self.price, self.broke_after = [], 0.0, price, broke_after

    def labs(self, path, body):
        if self.broke_after is not None and len(self.calls) >= self.broke_after:
            raise DataForSeoUnavailable("brak środków na koncie DataForSEO")
        self.calls.append((path, body))
        self.cost_usd += self.price
        if path == sk.SUGGEST_PATH:
            return {"items": [item(body["keyword"], 100), item(f"{body['keyword']} gdynia", 70), item("nikt tego nie szuka", 0)]}
        return {"items": [item(k, 10) for k in body["keywords"]]}


@pytest.fixture
def seo_db(db):
    for name in ("0001_core.sql", "0002_measurements.sql", "0003_worker_grants.sql", "0010_panel_robot.sql",
                 "0013_pomiar_ranking.sql", "0014_frazy.sql", "0015_badanie_fraz.sql"):
        db.execute((GEO_DIR / name).read_text(encoding="utf-8"))
    vid = db.execute("insert into verticals (slug, name) values ('nieruchomosci', 'Nieruchomości') returning id").fetchone()["id"]
    city = db.execute("insert into cities (name, slug) values ('Gdynia', 'gdynia') returning id").fetchone()["id"]
    entity = db.execute("insert into legal_entities (nip, name) values ('7740000001', 'Alfa') returning id").fetchone()["id"]
    brand = db.execute("insert into brands (legal_entity_id, name, slug) values (%s, 'Alfa Nieruchomości', 'alfa') returning id",
                       (entity,)).fetchone()["id"]
    db.execute("insert into listings (brand_id, vertical_id, city_id, status, slug) values (%s, %s, %s, 'published', 'alfa')",
               (brand, vid, city))
    db.commit()
    return db


def test_db_dry_run_costs_nothing_and_real_run_saves_searched_phrases(seo_db):
    plan = sk.run(seo_db, None, only="nieruchomosci", dry_run=True)
    assert plan["portale"]["nieruchomosci"]["slowa"] == ["biuro nieruchomości", "biura nieruchomości", "agencja nieruchomości"]
    assert 0 < plan["najwyzszy_koszt_usd"] < 0.5

    client = FakeLabs()
    report = sk.run(seo_db, client, only="nieruchomosci")
    paths = [p for p, _ in client.calls]
    assert paths.count(sk.SUGGEST_PATH) == 3 and paths.count(sk.OVERVIEW_PATH) == 1
    asked = client.calls[-1][1]["keywords"]
    assert "ranking biur nieruchomości" in asked and "biuro nieruchomości gdynia" not in asked  # już z podpowiedzi
    assert client.calls[0][1]["location_code"] == 2616 and report["koszt_usd"] == pytest.approx(0.2)

    rows = {r["keyword"]: r for r in seo_db.execute("select * from geo.keywords where industry = 'nieruchomosci'").fetchall()}
    assert "nikt tego nie szuka" not in rows
    assert rows["biuro nieruchomości gdynia"]["page_path"] == "/gdynia"
    assert rows["biura nieruchomości"]["page_path"] == "/"
    assert report["zapisane"]["nieruchomosci"] >= len(rows)  # powtórki tylko aktualizują wiersz

    sk.run(seo_db, FakeLabs(), only="nieruchomosci")
    assert seo_db.execute("select count(*) as n from geo.keywords").fetchone()["n"] == len(rows)


def test_db_budget_and_missing_money_stop_the_run(seo_db):
    client = FakeLabs(price=0.07)
    report = sk.run(seo_db, client, only="nieruchomosci", budget_usd=0.15)
    assert len(client.calls) == 2 and report["koszt_usd"] <= 0.15 and any("limit" in n for n in report["uwagi"])

    broke = FakeLabs(broke_after=1)
    report = sk.run(seo_db, broke, only="nieruchomosci")
    assert len(broke.calls) == 1 and any("brak środków" in n for n in report["uwagi"])

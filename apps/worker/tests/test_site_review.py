"""Przegląd stron firm: rodzaje błędów, pomiary prostym językiem, walidacja oceny i obieg w bazie (bez przeglądarki)."""

from __future__ import annotations

import json

import pytest

from katalog_worker import site_review
from katalog_worker.pipeline import Context
from katalog_worker.repo import Repo
from katalog_worker.site_review import ShotResult
from katalog_worker.verticals import load_vertical

OLD_METRICS = {
    "https": False, "mobile_viewport_meta": False, "mobile_overflow_x": True, "mobile_page_width": 980,
    "mobile_font_px": 11, "tel_links": 0, "contact_in_fold_mobile": False, "contact_in_fold_desktop": False,
    "forms": 0, "copyright_year": 2011, "load_ms": 7200, "flash": 0, "nested_tables": 2, "marquee": 1,
    "broken_images": 1, "jquery": "1.4.2", "builders": ["joomla"], "has_description": False,
}
NEW_METRICS = {
    "https": True, "mobile_viewport_meta": True, "mobile_overflow_x": False, "mobile_font_px": 16, "tel_links": 1,
    "contact_in_fold_mobile": True, "contact_in_fold_desktop": True, "forms": 1, "copyright_year": 2026,
    "load_ms": 1200, "flash": 0, "nested_tables": 0, "marquee": 0, "broken_images": 0, "jquery": None,
    "builders": ["wordpress"], "has_description": True,
}


def _result(bundle: dict, **over) -> dict:
    data = {
        "domain_id": bundle["domain_id"], "shot_id": bundle["shot_id"], "score": 3, "verdict": "replace",
        "looks_like": 2012,
        "defects": ["Na telefonie tekst jest malutki.", "Nie widać telefonu na pierwszym ekranie.", "Zdjęcia są rozmazane."],
        "strengths": ["Jasno napisane, gdzie jest biuro."],
        "summary": "Strona wygląda na zrobioną około 2012 roku.",
        "pitch": "Dzień dobry, oglądałem Państwa stronę i na telefonie trudno ją czytać.",
        "rated_by": "claude-code",
    }
    data.update(over)
    return data


def test_classify_error_separates_broken_sites_from_robot_problems():
    assert site_review.classify_error("net::ERR_NAME_NOT_RESOLVED at https://x.pl/") == "dns"
    assert site_review.classify_error("net::ERR_CONNECTION_REFUSED") == "connection"
    assert site_review.classify_error("net::ERR_CERT_DATE_INVALID") == "ssl"
    assert site_review.classify_error("Timeout 30000ms exceeded") == "timeout"
    assert site_review.classify_error("", 404) == "http"
    assert site_review.classify_error("", 403) == "blocked"  # blokada botów to nie zepsuta strona
    assert {"timeout", "blocked", "other"}.isdisjoint(site_review.BROKEN_KINDS)


def test_metric_notes_describe_old_site_in_plain_words():
    notes = site_review.metric_notes(OLD_METRICS, year=2026)
    text = " ".join(notes)
    assert "brak kłódki" in text
    assert "nie jest przygotowana pod telefon" in text
    assert "wychodzi poza ekran" in text
    assert "w stopce rok 2011" in text
    assert "układ strony na tabelach" in text
    assert "stara biblioteka jQuery 1.4.2" in text
    assert "wolne ładowanie (7,2 s)" in text
    assert site_review.metric_notes(NEW_METRICS, year=2026) == []


def test_validate_review_accepts_good_result_and_rejects_mismatches():
    bundle = {"domain_id": "d1", "shot_id": "abcd1234"}
    assert site_review.validate_review(bundle, _result(bundle)) == []
    assert any("wymaga oceny 7-10" in e for e in site_review.validate_review(bundle, _result(bundle, verdict="good")))
    assert any("shot_id" in e for e in site_review.validate_review(bundle, _result(bundle, shot_id="ffffffff")))
    assert any("score" in e for e in site_review.validate_review(bundle, _result(bundle, score=11)))
    assert any("co najmniej 2" in e for e in site_review.validate_review(bundle, _result(bundle, defects=["Jedna wada."])))
    assert any("myślnika" in e for e in site_review.validate_review(bundle, _result(bundle, summary="Stara — bardzo")))
    good = _result(bundle, score=8, verdict="good", defects=[], pitch=None, looks_like=2024)
    assert site_review.validate_review(bundle, good) == []


# ----------------------------------------------------------------------------- baza


def _seed_firm(conn, vid: str, host: str, city_slug: str = "wroclaw", status: str = "published") -> dict:
    city = conn.execute(
        "insert into cities (name, slug) values (%s, %s) on conflict (slug) do update set name = excluded.name returning id",
        (city_slug.capitalize(), city_slug),
    ).fetchone()["id"]
    brand = conn.execute("insert into brands (name) values (%s) returning id", (f"Biuro {host}",)).fetchone()["id"]
    domain = conn.execute(
        "insert into domains (host, canonical_url, brand_id, vertical_id, classification, verification_status) "
        "values (%s, %s, %s, %s, 'official', 'verified') returning id",
        (host, f"https://{host}/", brand, vid),
    ).fetchone()["id"]
    conn.execute(
        "insert into listings (brand_id, vertical_id, city_id, status, slug) values (%s, %s, %s, %s, %s)",
        (brand, vid, city, status, host.split(".")[0]),
    )
    conn.commit()
    return {"brand": brand, "domain": domain}


class _FakeBrowser:
    def close(self):
        pass


@pytest.fixture
def ctx(db, tmp_path):
    return Context(Repo(db), load_vertical("nieruchomosci"), tmp_path / "snap", tmp_path / "queue")


def test_shoot_rate_import_flow(ctx, db, monkeypatch):
    vid = ctx.vertical_id
    firm = _seed_firm(db, vid, "stare-biuro.pl")
    dead = _seed_firm(db, vid, "nie-dziala.pl")
    _seed_firm(db, vid, "inne-miasto.pl", city_slug="gdansk")
    _seed_firm(db, vid, "odrzucone.pl", status="rejected")

    picked = {r["host"] for r in site_review.pick_domains(db, vid, 10, city="wroclaw")}
    assert picked == {"stare-biuro.pl", "nie-dziala.pl"}

    def fake_shoot(browser, url, user_agent):
        if "nie-dziala" in url:
            return ShotResult(False, url, error="net::ERR_NAME_NOT_RESOLVED", error_kind="dns")
        return ShotResult(True, url, desktop=b"\xff\xd8desktop", mobile=b"\xff\xd8mobile", metrics=dict(OLD_METRICS))

    monkeypatch.setattr(site_review, "shoot", fake_shoot)
    counts = site_review.stage_shoot(
        db, vid, "Biura nieruchomości", ctx.queue_dir, ctx.queue_vertical, "TestBot/1.0", limit=10, city="wroclaw",
        browser_factory=_FakeBrowser,
    )
    assert counts == {"picked": 2, "shot": 1, "failed": 1, "broken": 1}

    rows = {str(r["domain_id"]): r for r in db.execute("select * from site_reviews").fetchall()}
    shot = rows[str(firm["domain"])]
    assert shot["stage"] == "shot" and shot["verdict"] is None and shot["shot_id"]
    assert "w stopce rok 2011" in " ".join(shot["metrics"]["notes"])
    broken = rows[str(dead["domain"])]
    assert broken["stage"] == "failed" and broken["verdict"] == "broken" and broken["score"] == 1
    assert "domena nie działa" in broken["error"]
    kinds = {r["kind"] for r in db.execute("select kind from site_review_shots where domain_id = %s", (firm["domain"],))}
    assert kinds == {"desktop", "mobile"}

    # Paczka dla Claude Code: JSON i 2 screeny w queue/pending/site-review (nieruchomości bez prefiksu branży).
    stem = f"{firm['domain']}-{shot['shot_id']}"
    folder = ctx.queue_dir / "pending" / "site-review"
    bundle = json.loads((folder / f"{stem}.json").read_text(encoding="utf-8"))
    assert bundle["images"] == {"desktop": f"{stem}-desktop.jpg", "mobile": f"{stem}-mobile.jpg"}
    assert (folder / f"{stem}-desktop.jpg").read_bytes() == b"\xff\xd8desktop"
    assert "w stopce rok 2011" in " ".join(bundle["metric_notes"])

    # Ta sama strona nie wraca do kolejnego przebiegu (bez --again), zepsuta wraca tylko z --retry-failed po dobie.
    assert site_review.pick_domains(db, vid, 10, city="wroclaw") == []

    # Zła ocena: zostaje etap "shot" z opisem błędu; dobra: etap "rated".
    results = ctx.queue_dir / "results" / "site-review"
    results.mkdir(parents=True)
    (results / bundle["result_file"]).write_text(json.dumps(_result(bundle, verdict="good")), encoding="utf-8")
    assert site_review.stage_import(db, vid, ctx.queue_dir, ctx.queue_vertical) == {"rated": 0, "invalid": 1, "waiting": 0}
    row = db.execute("select stage, error from site_reviews where domain_id = %s", (firm["domain"],)).fetchone()
    assert row["stage"] == "shot" and "ocena odrzucona" in row["error"]

    (results / bundle["result_file"]).write_text(json.dumps(_result(bundle)), encoding="utf-8")
    assert site_review.stage_import(db, vid, ctx.queue_dir, ctx.queue_vertical) == {"rated": 1, "invalid": 0, "waiting": 0}
    row = db.execute("select * from site_reviews where domain_id = %s", (firm["domain"],)).fetchone()
    assert (row["stage"], row["verdict"], row["score"], row["looks_like"]) == ("rated", "replace", 3, 2012)
    assert len(row["defects"]) == 3 and row["pitch"].startswith("Dzień dobry") and row["error"] is None

    assert site_review.status(db, vid) == {
        "stages": {"failed": 1, "rated": 1}, "verdicts": {"broken": 1, "replace": 1},
    }

    # Ponowny przegląd (--again) zeruje ocenę i daje nowy przebieg.
    site_review.stage_shoot(
        db, vid, "Biura nieruchomości", ctx.queue_dir, ctx.queue_vertical, "TestBot/1.0", limit=10,
        host="stare-biuro.pl", again=True, browser_factory=_FakeBrowser,
    )
    row = db.execute("select * from site_reviews where domain_id = %s", (firm["domain"],)).fetchone()
    assert row["stage"] == "shot" and row["score"] is None and row["defects"] == [] and row["shot_id"] != shot["shot_id"]


def test_import_without_table_does_not_fail(db, tmp_path):
    db.execute("drop table site_review_shots")
    db.execute("drop table site_reviews")
    assert site_review.stage_import(db, "00000000-0000-0000-0000-000000000000", tmp_path, None) == {
        "skipped": "brak tabeli site_reviews"
    }

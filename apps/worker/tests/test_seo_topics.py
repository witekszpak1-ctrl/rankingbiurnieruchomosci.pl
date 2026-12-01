from __future__ import annotations

import json
import tempfile
from pathlib import Path

import pytest

from katalog_worker import seo_topics as st

GEO_DIR = Path(__file__).resolve().parents[3] / "db" / "geo"
SAMPLES = ["ile kosztuje remont łazienki", "remont łazienki koszt", "jak działa pompa ciepła", "ile zarabia mechanik samochodowy",
           "mieszkania na sprzedaż płock bez pośredników", "klinika weterynaryjna arka cennik", "firma remontowa warszawa",
           "co to ryczałt", "co to jest ryczałt", "przeprowadzki warszawa cennik", "sprzedaż mieszkania a podatek"]


def test_question_filter():
    assert [k for k in SAMPLES if st.is_question(k)] == [
        "ile kosztuje remont łazienki", "remont łazienki koszt", "jak działa pompa ciepła", "co to ryczałt",
        "co to jest ryczałt", "przeprowadzki warszawa cennik", "sprzedaż mieszkania a podatek"]


def test_topics_use_our_numbers_and_ignore_invented_ones():
    questions = [{"keyword": "remont łazienki koszt", "volume": 1300}, {"keyword": "ile kosztuje remont łazienki", "volume": 1600},
                 {"keyword": "co to ryczałt", "volume": 50}]
    topics = st.topics_from([
        {"title": "Ile kosztuje remont łazienki — przewodnik", "numbers": [1, 2, 2, 99], "fit": 9,
         "reason": "Czytelnik szuka wykonawcy.", "outline": ["Od czego zależy koszt", "  ", "Jak wybrać firmę"],
         "existing": "/blog/remont"},
        {"title": "Powtórka", "numbers": [2], "fit": 3},
        {"title": "x", "numbers": [3], "fit": 3},
    ], questions)
    assert len(topics) == 1
    t = topics[0]
    assert t["title"] == "Ile kosztuje remont łazienki - przewodnik" and t["volume"] == 2900 and t["fit"] == 5
    assert t["main_keyword"] == "ile kosztuje remont łazienki" and len(t["keywords"]) == 2
    assert t["outline"] == ["Od czego zależy koszt", "Jak wybrać firmę"] and t["existing_path"] == "/blog/remont"


@pytest.fixture
def topics_db(db):
    for name in ("0001_core.sql", "0002_measurements.sql", "0003_worker_grants.sql", "0010_panel_robot.sql",
                 "0013_pomiar_ranking.sql", "0014_frazy.sql", "0015_badanie_fraz.sql", "0016_tematy_na_bloga.sql",
                 "0016_tematy_na_bloga.sql"):  # drugi raz: migracja musi być idempotentna
        db.execute((GEO_DIR / name).read_text(encoding="utf-8"))
    for i, keyword in enumerate(SAMPLES):
        db.execute("insert into geo.keywords (industry, keyword, search_volume, source) values ('remonty', %s, %s, 'podpowiedzi')",
                   (keyword, 1000 - i))
    db.commit()
    return db


def test_db_question_column_matches_python_rule(topics_db):
    rows = topics_db.execute("select keyword, question from geo.keywords order by search_volume desc").fetchall()
    assert [r["question"] for r in rows] == [st.is_question(r["keyword"]) for r in rows]


def test_db_export_questions_and_import_topics(topics_db):
    folder = Path(tempfile.mkdtemp())
    assert st.export(topics_db, str(folder / "pytania.json"), only="remonty") == {"remonty": 7}
    questions = json.loads((folder / "pytania.json").read_text(encoding="utf-8"))["remonty"]
    assert questions[0] == {"keyword": "ile kosztuje remont łazienki", "volume": 1000}
    answer = {"remonty": {"questions": questions, "topics": [
        {"title": "Koszt remontu łazienki", "numbers": [1, 2], "fit": 5, "reason": "Zaraz szuka ekipy.", "outline": ["Koszt"]}]}}
    (folder / "tematy.json").write_text(json.dumps(answer), encoding="utf-8")
    assert st.load_file(topics_db, str(folder / "tematy.json")) == {"remonty": 1}
    assert st.load_file(topics_db, str(folder / "tematy.json")) == {"remonty": 1}  # drugi raz zastępuje, nie dokłada
    rows = topics_db.execute("select * from geo.blog_topics").fetchall()
    assert len(rows) == 1 and rows[0]["volume"] == 1999 and rows[0]["author"] == "claude-code"


def test_db_own_sites_import(topics_db):
    from katalog_worker import seo_keywords as sk

    for name in ("0017_strony_o_tajlandii.sql", "0017_strony_o_tajlandii.sql"):  # drugi raz: idempotentna
        topics_db.execute((GEO_DIR / name).read_text(encoding="utf-8"))
    topics_db.commit()
    folder = Path(tempfile.mkdtemp())
    rows = [
        {"keyword": "Dom w  Tajlandii", "core_keyword": "dom tajland", "search_volume": 390, "difficulty": 140,
         "trend": [1, 2], "page_path": "/blog/dom"},
        {"keyword": "bez wyszukiwań", "search_volume": 0},
        {"keyword": "pogoda koh samui", "search_volume": 1900, "page_path": "https://obca.example"},
    ]
    (folder / "frazy.json").write_text(json.dumps({"witek": rows, "prime-us": rows[:1]}), encoding="utf-8")
    assert sk.load_file(topics_db, str(folder / "frazy.json")) == {"witek": 2, "prime-us": 1}
    assert sk.load_file(topics_db, str(folder / "frazy.json")) == {"witek": 2, "prime-us": 1}  # zastępuje
    got = topics_db.execute("select keyword, difficulty, page_path from geo.keywords where industry = 'witek' order by 1").fetchall()
    assert [(r["keyword"], r["difficulty"], r["page_path"]) for r in got] == [
        ("dom w tajlandii", 100, "/blog/dom"), ("pogoda koh samui", None, None)]
    assert topics_db.execute("select count(*) as n from geo.keywords where industry = 'remonty'").fetchone()["n"] == len(SAMPLES)

    st.save(topics_db, "prime", st.topics_from([{"title": "House in Thailand", "numbers": [1], "fit": 5}],
                                              [{"keyword": "dom w tajlandii", "volume": 780}]))
    assert topics_db.execute("select volume from geo.blog_topics where industry = 'prime'").fetchone()["volume"] == 780

    (folder / "obce.json").write_text(json.dumps({"remonty": rows}), encoding="utf-8")
    with pytest.raises(ValueError):
        sk.load_file(topics_db, str(folder / "obce.json"))

"""Tematy na bloga z pytań klientów (życzenie właściciela z 1.12.2026).

Pisze i grupuje je Claude Code, nie płatne API (API Claude służy tylko do pomiaru widoczności). Ten moduł nie wysyła
żadnych zapytań: wydaje ponumerowane pytania z badania fraz (geo.keywords) do pliku, a potem wczytuje tematy ułożone
przez Claude Code. Tematy odwołują się do pytań numerami, więc liczby wyszukiwań zawsze pochodzą z naszej bazy.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

from .geo_ranking import ranking_configs

MAX_TOPICS = 80  # strona o Tajlandii ma ich ok. 50
MAX_QUESTIONS = 150
MIN_VOLUME = 30
AUTHOR = "claude-code"

# Te same warunki co kolumna geo.keywords.question (db/geo/0016_tematy_na_bloga.sql).
_QUESTION = re.compile(r"(^| )(jak|ile|czy|co|kiedy|gdzie|dlaczego|jaki|jaka|jakie|który|która|które|koszt|cena|cennik|"
                       r"prowizja|opłaca|odliczyć|przepisy|wzór|bez|podatek|dokumenty|formalności|umowa|opłaty|"
                       r"dofinansowanie|ulga)( |$)")
_NOT_FOR_BLOG = re.compile(r"(zarabia|zarobki|zarobić|praca|pracy|kurs|studia|otworzyć|założyć firm|olx|allegro|"
                           r"castorama|leroy|chemiczn|mężczyzn|człowiek|faceta|forum|pdf|mieszkania na sprzedaż|"
                           r"mieszkanie na sprzedaż|domy na sprzedaż|działki na sprzedaż|klinika weterynaryjna .+ cennik)")


def is_question(keyword: str) -> bool:
    return len(keyword.split()) >= 3 and bool(_QUESTION.search(keyword)) and not _NOT_FOR_BLOG.search(keyword)


def load_questions(conn, industry: str) -> list[dict]:
    """Pytania portalu od najczęściej wpisywanych; z bardzo podobnych fraz (ten sam rdzeń) zostaje jedna."""
    rows = conn.execute(
        """select keyword, search_volume, coalesce(core_keyword, keyword) as core from geo.keywords
            where industry = %s and search_volume >= %s order by search_volume desc, length(keyword), keyword""",
        (industry, MIN_VOLUME)).fetchall()
    conn.commit()
    seen: set[str] = set()
    out = []
    for r in rows:
        if r["core"] in seen or not is_question(r["keyword"]):
            continue
        seen.add(r["core"])
        out.append({"keyword": r["keyword"], "volume": int(r["search_volume"])})
        if len(out) >= MAX_QUESTIONS:
            break
    return out


def export(conn, path: str, only: str | None = None) -> dict:
    """Zapisuje pytania portali do pliku dla Claude Code."""
    data = {c.slug: load_questions(conn, c.slug) for c in ranking_configs(only)}
    Path(path).write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return {slug: len(items) for slug, items in data.items()}


def _clean(text: str, limit: int) -> str:
    return " ".join(str(text or "").replace("—", "-").replace("–", "-").split())[:limit]


def topics_from(entries: list[dict], questions: list[dict]) -> list[dict]:
    """Sprawdza tematy i dolicza liczby wyszukiwań z naszej listy. Numer pytania liczy się tylko raz."""
    used: set[int] = set()
    topics = []
    for t in entries:
        numbers = [n for n in dict.fromkeys(t.get("numbers") or []) if isinstance(n, int) and 1 <= n <= len(questions) and n not in used]
        title = _clean(t.get("title"), 200)
        if not numbers or len(title) < 5:
            continue
        used.update(numbers)
        group = sorted((questions[n - 1] for n in numbers), key=lambda q: -q["volume"])
        existing = str(t.get("existing") or "").strip()
        topics.append({
            "title": title,
            "main_keyword": group[0]["keyword"],
            "keywords": [q["keyword"] for q in group],
            "volume": sum(q["volume"] for q in group),
            "fit": min(5, max(1, int(t.get("fit") or 1))),
            "reason": _clean(t.get("reason"), 600) or None,
            "outline": [h for h in (_clean(x, 200) for x in t.get("outline") or []) if h][:8],
            "existing_path": existing if existing.startswith("/") else None,
        })
        if len(topics) >= MAX_TOPICS:
            break
    return topics


def save(conn, industry: str, topics: list[dict], author: str = AUTHOR) -> None:
    """Zastępuje tematy portalu nowymi."""
    with conn.transaction():
        conn.execute("delete from geo.blog_topics where industry = %s", (industry,))
        for t in topics:
            conn.execute(
                """insert into geo.blog_topics (industry, title, main_keyword, keywords, volume, fit, reason, outline,
                       existing_path, author)
                   values (%(industry)s, %(title)s, %(main_keyword)s, %(keywords)s, %(volume)s, %(fit)s, %(reason)s,
                       %(outline)s, %(existing_path)s, %(author)s)""",
                {**t, "industry": industry, "author": author[:80]})
    conn.commit()


def load_file(conn, path: str) -> dict:
    """Wczytuje tematy z pliku: {portal: {"questions": [...], "topics": [{title, numbers, fit, ...}]}}."""
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    saved = {}
    for industry, entry in data.items():
        topics = topics_from(entry["topics"], entry["questions"])
        save(conn, industry, topics)
        saved[industry] = len(topics)
    return saved

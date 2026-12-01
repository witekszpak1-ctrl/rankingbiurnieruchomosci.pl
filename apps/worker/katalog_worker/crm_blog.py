"""Tematy z panelu SEO -> "Pytania na bloga" do bloga w CRM Witka (życzenie właściciela z 1.12.2026).

Witek: "lecieć po kolei z koksem od tych najbardziej popularnych". Tematy strony (geo.blog_topics) idą od największej
liczby wyszukiwań do Content Studio -> Blog w CRM (witekcrm.com) i od razu do "Do napisania", na koniec kolejki, w tej
samej kolejności (queue: true). Tematy, na które jest już wpis na blogu (existing_path /blog...), pomijamy.
Zmiana z 1.12.2026: Witek sam wybiera tematy, więc domyślnie idą tylko do Propozycji (queue: false, CRM nie przerzuca
wtedy najlepszych do kolejki); w CRM zatwierdza te, które mają być napisane. --queue zostawia dawne zachowanie.

API: POST /api/webhooks/blog-studio/ideas z nagłówkiem Authorization: Bearer <klucz>, najwyżej 40 pomysłów na żądanie.
Klucz ("Klucz dla Claude Code" w CRM: Content Studio -> Ustawienia -> Blog) czytamy tylko ze zmiennej środowiskowej
CRM_BLOG_STUDIO_KEY. Nie trafia do logów, komunikatów ani plików. ref "geo-topic-<id>" chroni przed ponownym dodaniem.

Opcja queue działa dopiero po wdrożeniu CRM (commit b96a7ea w witek-crm). Starszy CRM przyjmie pomysły, ale nie wstawi
ich do kolejki, więc najpierw wysyłamy po jednym temacie (próba): gdy CRM nie potwierdzi kolejki, przerywamy od razu.
"""

from __future__ import annotations

import os
from collections.abc import Callable

import httpx

CRM_IDEAS_URL = "https://witekcrm.com/api/webhooks/blog-studio/ideas"
KEY_ENV = "CRM_BLOG_STUDIO_KEY"
MAX_PER_REQUEST = 40
# Strona w panelu SEO -> strona bloga w CRM. Magnolia nie ma bloga w CRM.
CRM_SITES = {"witek": "witek_pl", "prime": "samui_en"}


class CrmError(RuntimeError):
    """Błąd wysyłki do CRM. Komunikat nigdy nie zawiera klucza."""


class CrmQueueMissing(CrmError):
    """CRM przyjął pomysły, ale nie wstawił ich do kolejki: najpierw trzeba wdrożyć CRM."""


def crm_site(site: str) -> str:
    if site not in CRM_SITES:
        if site == "magnolia":
            raise CrmError("Magnolia nie ma bloga w CRM (CRM ma witek_pl i samui_en), jej tematy zostają w panelu")
        raise CrmError(f"nieznana strona: {site} (do CRM: {', '.join(CRM_SITES)})")
    return CRM_SITES[site]


def is_blog_path(path: str | None) -> bool:
    return bool(path) and str(path).startswith("/blog")


def load_topics(conn, site: str) -> tuple[list[dict], list[dict]]:
    """(do wysłania od najpopularniejszych, pominięte bo wpis już jest)."""
    rows = conn.execute(
        """select id, title, main_keyword, keywords, volume, fit, reason, outline, existing_path from geo.blog_topics
            where industry = %s order by volume desc, fit desc, id""",
        (site,)).fetchall()
    conn.commit()
    send = [dict(r) for r in rows if not is_blog_path(r["existing_path"])]
    have = [dict(r) for r in rows if is_blog_path(r["existing_path"])]
    return send, have


def _text(value, limit: int) -> str:
    return " ".join(str(value or "").split())[:limit]


def to_idea(topic: dict, site: str) -> dict:
    """Pomysł w formacie CRM (limity z ideaInputSchema w witek-crm)."""
    volume = int(topic["volume"] or 0)
    keywords = [k for k in (_text(k, 200) for k in topic.get("keywords") or []) if k and len(k) <= 80]
    idea = {
        "ref": f"geo-topic-{topic['id']}",
        "title": _text(topic["title"], 200),
        "focusKeyword": _text(topic["main_keyword"], 120) or None,
        "keywords": list(dict.fromkeys(keywords))[:20],
        "searchVolume": volume,
        "potential": min(5, max(1, int(topic.get("fit") or 1))),
        "why": _text(topic.get("reason"), 3000) or None,
        "outline": [h for h in (_text(x, 300) for x in topic.get("outline") or []) if h][:20],
        "sites": [crm_site(site)],
        "notes": f"Temat z badania fraz w Google (aistats), {volume} wyszukiwań miesięcznie",
    }
    return {k: v for k, v in idea.items() if v is not None}


def plan(conn, site: str) -> dict:
    """Tryb próbny: ile tematów i w jakiej kolejności pójdzie (bez wysyłki)."""
    crm_site(site)
    send, have = load_topics(conn, site)
    return {
        "strona": site,
        "do_crm": len(send),
        "pominiete_wpis_jest": [{"tytul": t["title"], "wpis": t["existing_path"]} for t in have],
        "kolejnosc": [{"nr": i, "wyszukiwan": int(t["volume"]), "tytul": t["title"], "ref": f"geo-topic-{t['id']}"}
                      for i, t in enumerate(send, 1)],
        "dry_run": True,
    }


Post = Callable[..., httpx.Response]


def send(conn, site: str, *, key: str | None = None, post: Post | None = None, batch: str | None = None,
         queue: bool = False) -> dict:
    """Wysyła tematy strony do CRM po kolei. Domyślnie tylko do Propozycji (queue: false): Witek sam wybiera, które
    pisać (decyzja z 1.12.2026). queue=True wstawia od razu do "Do napisania". Przerywa, gdy CRM zrobi co innego."""
    target = crm_site(site)
    key = key if key is not None else os.environ.get(KEY_ENV, "")
    key = key.strip()
    if not key:
        raise CrmError(f"brak klucza CRM: ustaw zmienną {KEY_ENV} w terminalu (klucz z CRM: Content Studio -> "
                       "Ustawienia -> Blog -> Klucz dla Claude Code)")
    post = post or httpx.post
    topics, have = load_topics(conn, site)
    ideas = [to_idea(t, site) for t in topics]
    batch = batch or f"badanie-fraz-{site}"
    report: dict = {"strona": site, "crm": target, "tematow": len(ideas), "pominiete_wpis_jest": len(have),
                    "dodane": 0, "w_kolejce": 0, "pominiete_przez_crm": [], "kody": []}
    start, confirmed = 0, False
    while start < len(ideas):
        # Po jednym temacie, dopóki CRM raz nie potwierdzi kolejki (próba), potem po 40, w tej samej kolejności.
        size = MAX_PER_REQUEST if confirmed else 1
        part, start = ideas[start:start + size], start + size
        try:
            resp = post(CRM_IDEAS_URL, json={"batch": batch, "queue": queue, "ideas": part},
                        headers={"Authorization": f"Bearer {key}"}, timeout=60)
        except httpx.HTTPError as exc:
            raise CrmError(f"CRM nie odpowiada ({type(exc).__name__}); dodane do tej pory: {report['dodane']}") from None
        if resp.status_code in (401, 403):
            raise CrmError("CRM odrzucił klucz (401/403): sprawdź CRM_BLOG_STUDIO_KEY")
        if resp.status_code not in (200, 201):
            try:
                detail = str(resp.json().get("error") or "")[:300]
            except ValueError:
                detail = ""
            raise CrmError(f"CRM: HTTP {resp.status_code} {detail}; dodane do tej pory: {report['dodane']}".strip())
        data = resp.json()
        created = [i["code"] for i in data.get("ideas") or [] if i.get("code")]
        queued = set(data.get("queued") or [])
        report["dodane"] += len(created)
        report["w_kolejce"] += len([c for c in created if c in queued])
        report["kody"] += created
        report["pominiete_przez_crm"] += data.get("skipped") or []
        missing = [c for c in created if c not in queued]
        if queue and missing:
            raise CrmQueueMissing(
                f"CRM dodał {len(created)} pomysł(y) ({', '.join(created)}), ale nie wstawił ich do kolejki: opcja queue "
                "działa dopiero po wdrożeniu CRM (commit b96a7ea w witek-crm). Wdróż CRM i uruchom ponownie; ten "
                f"pomysł przesuń ręcznie do \"Do napisania\" ({', '.join(missing)}).")
        extra = [c for c in created if c in queued]
        if not queue and extra:
            raise CrmQueueMissing(
                f"CRM sam wstawił do kolejki: {', '.join(extra)}. Opcja queue: false (tylko Propozycje) działa dopiero po "
                "wdrożeniu CRM. Wdróż CRM i uruchom ponownie; ten pomysł cofnij ręcznie do Propozycji.")
        confirmed = confirmed or bool(created)
    return report

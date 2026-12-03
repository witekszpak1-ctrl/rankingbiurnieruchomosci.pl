"""Przegląd stron firm: czy strona firmy jest słaba, stara albo zepsuta (decyzja właściciela z 3.12.2026).

Przebieg:
1. `katalog site-review shoot` - robot otwiera stronę główną w prawdziwej przeglądarce (Playwright, Chromium), robi
   2 screeny (komputer: pierwsze 2 ekrany, telefon: pierwszy ekran) i darmowe pomiary (kłódka, mieszczenie się na
   telefonie, kontakt widoczny od razu, rok w stopce, silnik strony). Zapis: tabela site_reviews (etap "shot"),
   screeny w site_review_shots i paczka dla Claude Code w kolejce (queue/pending/[<branża>/]site-review/).
2. Sesja Claude Code ocenia screeny według stałej listy (packages/site-review/ocena.md) i zapisuje wynik w
   queue/results/[<branża>/]site-review/<domena>-<przebieg>.json.
3. `katalog import` (co godzinę na serwerze) wczytuje oceny: etap "rated", ocena 1-10, grupa, wady, akapit do firmy.
4. Właściciel w panelu (/admin/firms) zmienia etap: wybrana do nowej strony, pominięta, zaproponowana...

Bez płatnych usług: robot używa tylko przeglądarki na serwerze, ocena idzie w ramach subskrypcji Claude Code.
"""

from __future__ import annotations

import json
import os
import re
import secrets
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path

from psycopg.types.json import Jsonb

REVIEW_TYPE = "site-review"
STAGES = ("shot", "rated", "failed", "selected", "package", "built", "offered", "skipped")
VERDICTS = ("broken", "replace", "improve", "good")
# Grupa musi pasować do oceny: dzięki temu sortowanie po ocenie i filtr po grupie mówią to samo.
VERDICT_SCORES = {"broken": range(1, 4), "replace": range(1, 5), "improve": range(5, 7), "good": range(7, 11)}

DESKTOP = {"width": 1280, "height": 800}
DESKTOP_SHOT_HEIGHT = 1600  # 2 ekrany: Claude dostaje obraz zmniejszony do 1568 px, dłuższy traci szczegóły
MOBILE = {"width": 390, "height": 844}
NAV_TIMEOUT_MS = 30_000
SETTLE_MS = 1_500
JPEG_QUALITY = 70

_COOKIE_RE = re.compile(
    r"^\s*(akceptuj(ę)?( wszystkie)?|zaakceptuj( wszystkie)?|zgadzam się|zgoda|rozumiem|accept( all)?|allow all|"
    r"ok|zamknij)\s*$",
    re.I,
)

# Pomiary w przeglądarce. Tylko odczyt strony, bez klikania i bez wysyłania formularzy.
MEASURE_JS = r"""
() => {
  const vw = window.innerWidth, vh = window.innerHeight;
  const doc = document.documentElement;
  const body = document.body;
  const text = (body && body.innerText) || '';
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const st = getComputedStyle(el);
    return st.visibility !== 'hidden' && st.display !== 'none' && Number(st.opacity) > 0.05;
  };
  const inFold = (el) => { const r = el.getBoundingClientRect(); return visible(el) && r.top < vh && r.bottom > 0; };
  const links = [...document.querySelectorAll('a[href]')];
  const tel = links.filter(a => (a.getAttribute('href') || '').trim().toLowerCase().startsWith('tel:'));
  const mail = links.filter(a => (a.getAttribute('href') || '').trim().toLowerCase().startsWith('mailto:'));
  const wa = links.filter(a => /wa\.me\/|api\.whatsapp\.com|whatsapp:\/\//i.test(a.href));
  const forms = [...document.querySelectorAll('form')].filter(f => f.querySelector('input:not([type=hidden]):not([type=search]), textarea'));
  const ctaRe = /kontakt|zadzwo[nń]|napisz|um[oó]w|wyce[nń]|zapytaj|skontaktuj|formularz|bezp[lł]atn|darmow|rezerw|zam[oó]w/i;
  const ctas = [...document.querySelectorAll('a, button, input[type=submit]')]
    .filter(el => ctaRe.test(((el.innerText || el.value || '') + '').trim().slice(0, 80)));
  const years = [...text.matchAll(/(?:©|copyright|\(c\))\s*(?:[^\d\n]{0,40})?(?:(?:19|20)\d{2}\s*[-–]\s*)?((?:19|20)\d{2})/gi)]
    .map(m => Number(m[1])).filter(y => y > 1995 && y < 2100);
  const generator = (document.querySelector('meta[name="generator"]') || {}).content || null;
  const viewport = (document.querySelector('meta[name="viewport"]') || {}).content || null;
  const scripts = [...document.scripts].map(s => s.src || '').filter(Boolean).join(' ');
  const styles = [...document.querySelectorAll('link[rel="stylesheet"]')].map(l => l.href || '').join(' ');
  const assets = (scripts + ' ' + styles).toLowerCase();
  const gen = (generator || '').toLowerCase();
  const markers = {
    wix: /wixstatic|wix\.com|parastorage/.test(assets) || gen.includes('wix'),
    carrd: /carrd\.co/.test(assets) || location.hostname.endsWith('carrd.co'),
    webflow: !!document.querySelector('html[data-wf-page], html[data-wf-site]') || gen.includes('webflow'),
    squarespace: /squarespace/.test(assets) || gen.includes('squarespace'),
    jimdo: /jimdo/.test(assets) || gen.includes('jimdo'),
    wordpress: /wp-content|wp-includes/.test(assets) || gen.includes('wordpress'),
    joomla: /\/media\/jui\/|\/components\/com_/.test(assets) || gen.includes('joomla'),
    shopify: /cdn\.shopify/.test(assets),
    weebly: /weebly/.test(assets) || gen.includes('weebly'),
    tilda: /tildacdn/.test(assets),
    elementor: /elementor/.test(assets),
    divi: /\/divi\//.test(assets),
  };
  const nav = performance.getEntriesByType('navigation')[0];
  const imgs = [...document.images];
  return {
    final_url: location.href,
    title: (document.title || '').slice(0, 200),
    lang: doc.getAttribute('lang') || null,
    has_description: !!(document.querySelector('meta[name="description"]') || {}).content,
    viewport_meta: viewport ? viewport.slice(0, 200) : null,
    page_height: Math.round(doc.scrollHeight),
    page_width: Math.round(doc.scrollWidth),
    overflow_x: doc.scrollWidth > vw + 8,
    body_font_px: body ? parseFloat(getComputedStyle(body).fontSize) || null : null,
    words: text.split(/\s+/).filter(Boolean).length,
    tel_links: tel.length,
    tel_in_fold: tel.some(inFold),
    mail_links: mail.length,
    whatsapp_links: wa.length,
    forms: forms.length,
    cta_count: ctas.length,
    cta_in_fold: ctas.some(inFold) || tel.some(inFold) || wa.some(inFold),
    copyright_year: years.length ? Math.max(...years) : null,
    generator: generator ? generator.slice(0, 120) : null,
    builders: Object.keys(markers).filter(k => markers[k]),
    jquery: (window.jQuery && window.jQuery.fn && window.jQuery.fn.jquery) || null,
    flash: document.querySelectorAll('object[type*="flash"], embed[src$=".swf"], object[data$=".swf"]').length,
    nested_tables: document.querySelectorAll('table table').length,
    marquee: document.querySelectorAll('marquee, blink').length,
    images: imgs.length,
    broken_images: imgs.filter(i => i.complete && i.naturalWidth === 0 && (i.currentSrc || i.src)).length,
    load_ms: nav ? Math.round(nav.loadEventEnd || nav.domContentLoadedEventEnd || 0) : null,
    transfer_kb: nav && nav.transferSize ? Math.round(nav.transferSize / 1024) : null,
  };
}
"""


@dataclass
class ShotResult:
    ok: bool
    url: str
    desktop: bytes | None = None
    mobile: bytes | None = None
    metrics: dict = field(default_factory=dict)
    error: str | None = None
    error_kind: str | None = None  # dns, connection, ssl, http, timeout, blocked, other


def classify_error(message: str, status: int | None = None) -> str:
    """Rodzaj błędu otwarcia strony. Odróżnia stronę, która nie działa (dns, connection, ssl, http), od kłopotu po
    stronie robota albo blokady botów (timeout, blocked), których nie wolno zgłaszać jako zepsutej strony."""
    if status is not None:
        if status in (401, 403, 429, 503):
            return "blocked"
        if status >= 400:
            return "http"
    m = (message or "").upper()
    if "ERR_NAME_NOT_RESOLVED" in m or "ERR_NAME_RESOLUTION" in m or "DNS" in m:
        return "dns"
    if "ERR_CERT" in m or "SSL" in m:
        return "ssl"
    if any(k in m for k in ("ERR_CONNECTION_REFUSED", "ERR_CONNECTION_RESET", "ERR_CONNECTION_CLOSED",
                            "ERR_ADDRESS_UNREACHABLE", "ERR_EMPTY_RESPONSE", "ERR_CONNECTION_TIMED_OUT")):
        return "connection"
    if "TIMEOUT" in m:
        return "timeout"
    return "other"


BROKEN_KINDS = {"dns", "connection", "ssl", "http"}

ERROR_LABELS = {
    "dns": "domena nie działa (brak adresu w DNS)",
    "connection": "serwer strony nie odpowiada",
    "ssl": "nieważny certyfikat (przeglądarka ostrzega odwiedzających)",
    "http": "strona zwraca błąd",
    "timeout": "strona ładuje się dłużej niż 30 s",
    "blocked": "strona blokuje robota (nie oceniamy)",
    "other": "nie udało się otworzyć strony",
}


def _accept_cookies(page) -> bool:
    """Klika widoczny przycisk zgody na ciasteczka, żeby baner nie zasłaniał strony na screenie. Bez innych kliknięć."""
    try:
        button = page.get_by_role("button", name=_COOKIE_RE).first
        if button.count() and button.is_visible(timeout=500):
            button.click(timeout=1_500)
            page.wait_for_timeout(400)
            return True
    except Exception:  # noqa: BLE001 - baner jest opcjonalny, jego brak nie jest błędem
        return False
    return False


def _launch(playwright):
    executable = os.environ.get("SCREENSHOT_BROWSER") or None  # np. Chromium z obrazu robota
    return playwright.chromium.launch(
        executable_path=executable,
        args=["--no-sandbox", "--disable-dev-shm-usage"],
    )


def _open(context, url: str) -> tuple[object, int | None, bool]:
    page = context.new_page()
    response = page.goto(url, wait_until="load", timeout=NAV_TIMEOUT_MS)
    status = response.status if response else None
    page.wait_for_timeout(SETTLE_MS)
    clicked = _accept_cookies(page)
    try:  # obrazki ładowane przy przewijaniu: krótki zjazd w dół i powrót, żeby drugi ekran nie był pusty
        page.evaluate("window.scrollTo(0, 900)")
        page.wait_for_timeout(500)
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(300)
    except Exception:  # noqa: BLE001
        pass
    return page, status, clicked


def shoot(browser, url: str, user_agent: str) -> ShotResult:
    """Dwa screeny i pomiary jednej strony. Nie rzuca wyjątków: błąd wraca w ShotResult."""
    desktop_ctx = browser.new_context(viewport=DESKTOP, user_agent=user_agent, locale="pl-PL", ignore_https_errors=False)
    mobile_ctx = browser.new_context(
        viewport=MOBILE, device_scale_factor=2, is_mobile=True, has_touch=True,
        user_agent=f"{user_agent} Mobile", locale="pl-PL",
    )
    try:
        try:
            page, status, clicked = _open(desktop_ctx, url)
        except Exception as exc:  # noqa: BLE001
            message = str(exc).splitlines()[0][:400]
            return ShotResult(False, url, error=message, error_kind=classify_error(message))
        if status is not None and status >= 400:
            return ShotResult(False, url, error=f"HTTP {status}", error_kind=classify_error("", status),
                              metrics={"http_status": status})
        desktop_metrics = page.evaluate(MEASURE_JS)
        height = max(1, min(DESKTOP_SHOT_HEIGHT, int(desktop_metrics.get("page_height") or DESKTOP["height"])))
        desktop = page.screenshot(type="jpeg", quality=JPEG_QUALITY, full_page=True,
                                  clip={"x": 0, "y": 0, "width": DESKTOP["width"], "height": height})
        final_url = desktop_metrics.get("final_url") or url
        mobile = None
        mobile_metrics: dict = {}
        try:
            mpage, _, mclicked = _open(mobile_ctx, final_url)
            mobile_metrics = mpage.evaluate(MEASURE_JS)
            mobile_metrics["cookie_clicked"] = mclicked
            mobile = mpage.screenshot(type="jpeg", quality=JPEG_QUALITY)
        except Exception as exc:  # noqa: BLE001 - bez widoku z telefonu ocena i tak ma sens
            mobile_metrics = {"error": str(exc).splitlines()[0][:200]}
        metrics = summarize_metrics(desktop_metrics, mobile_metrics, status, clicked)
        return ShotResult(True, final_url, desktop=desktop, mobile=mobile, metrics=metrics)
    finally:
        desktop_ctx.close()
        mobile_ctx.close()


def summarize_metrics(desktop: dict, mobile: dict, status: int | None, cookie_clicked: bool) -> dict:
    """Pomiary z obu widoków w jednym słowniku (zapis w bazie, paczka dla Claude Code, panel)."""
    final_url = str(desktop.get("final_url") or "")
    viewport_meta = desktop.get("viewport_meta") or mobile.get("viewport_meta")
    return {
        "http_status": status,
        "https": final_url.startswith("https://"),
        "final_url": final_url[:300],
        "title": desktop.get("title"),
        "lang": desktop.get("lang"),
        "has_description": bool(desktop.get("has_description")),
        "load_ms": desktop.get("load_ms"),
        "transfer_kb": desktop.get("transfer_kb"),
        "page_height": desktop.get("page_height"),
        "words": desktop.get("words"),
        "mobile_viewport_meta": bool(viewport_meta and "width=device-width" in viewport_meta.replace(" ", "").lower()),
        "mobile_overflow_x": bool(mobile.get("overflow_x")) if mobile and "error" not in mobile else None,
        "mobile_page_width": mobile.get("page_width") if mobile else None,
        "mobile_font_px": mobile.get("body_font_px") if mobile else None,
        "mobile_error": mobile.get("error") if mobile else None,
        "tel_links": desktop.get("tel_links", 0),
        "mail_links": desktop.get("mail_links", 0),
        "whatsapp_links": desktop.get("whatsapp_links", 0),
        "forms": desktop.get("forms", 0),
        "cta_count": desktop.get("cta_count", 0),
        "contact_in_fold_desktop": bool(desktop.get("cta_in_fold") or desktop.get("tel_in_fold")),
        "contact_in_fold_mobile": bool(mobile.get("cta_in_fold") or mobile.get("tel_in_fold")) if mobile else None,
        "copyright_year": desktop.get("copyright_year"),
        "generator": desktop.get("generator"),
        "builders": desktop.get("builders") or [],
        "jquery": desktop.get("jquery"),
        "flash": desktop.get("flash", 0),
        "nested_tables": desktop.get("nested_tables", 0),
        "marquee": desktop.get("marquee", 0),
        "images": desktop.get("images", 0),
        "broken_images": desktop.get("broken_images", 0),
        "cookie_clicked": bool(cookie_clicked),
    }


def metric_notes(metrics: dict, year: int | None = None) -> list[str]:
    """Pomiary prostym językiem (dla Claude Code w paczce i dla właściciela w panelu)."""
    year = year or datetime.now(timezone.utc).year
    notes: list[str] = []
    if metrics.get("https") is False:
        notes.append("brak kłódki (strona bez bezpiecznego połączenia)")
    if metrics.get("mobile_viewport_meta") is False:
        notes.append("strona nie jest przygotowana pod telefon (brak ustawienia szerokości ekranu)")
    if metrics.get("mobile_overflow_x"):
        notes.append(f"na telefonie strona wychodzi poza ekran (szerokość {metrics.get('mobile_page_width')} px przy 390 px)")
    font = metrics.get("mobile_font_px")
    if isinstance(font, (int, float)) and font < 13:
        notes.append(f"mały tekst na telefonie ({font:g} px)")
    if not metrics.get("tel_links"):
        notes.append("numer telefonu nie jest klikalny")
    if metrics.get("contact_in_fold_mobile") is False:
        notes.append("na telefonie bez przycisku kontaktu na pierwszym ekranie")
    if metrics.get("contact_in_fold_desktop") is False:
        notes.append("na komputerze bez przycisku kontaktu na pierwszym ekranie")
    if not metrics.get("forms"):
        notes.append("brak formularza kontaktowego na stronie głównej")
    copyright_year = metrics.get("copyright_year")
    if isinstance(copyright_year, int) and copyright_year <= year - 3:
        notes.append(f"w stopce rok {copyright_year}")
    load = metrics.get("load_ms")
    if isinstance(load, (int, float)) and load > 6_000:
        notes.append(f"wolne ładowanie ({load / 1000:.1f} s)".replace(".", ","))
    if metrics.get("flash"):
        notes.append("elementy Flash (nie działają w dzisiejszych przeglądarkach)")
    if metrics.get("nested_tables"):
        notes.append("układ strony na tabelach (technika sprzed lat)")
    if metrics.get("marquee"):
        notes.append("przewijane napisy (marquee)")
    if metrics.get("broken_images"):
        notes.append(f"niewczytane obrazki: {metrics.get('broken_images')}")
    jquery = str(metrics.get("jquery") or "")
    if jquery.startswith("1."):
        notes.append(f"stara biblioteka jQuery {jquery}")
    builders = [b for b in metrics.get("builders") or [] if b in {"wix", "carrd", "jimdo", "weebly", "squarespace", "tilda"}]
    if builders:
        notes.append("strona z kreatora: " + ", ".join(builders))
    if not metrics.get("has_description"):
        notes.append("brak opisu strony dla Google")
    return notes


# ----------------------------------------------------------------------------- wybór firm i zapis


def pick_domains(conn, vertical_id: str, limit: int, city: str | None = None, host: str | None = None,
                 again: bool = False, retry_failed: bool = False) -> list[dict]:
    """Strony firm z katalogu (wpis nieodrzucony) do przeglądu: jedna domena na firmę, najpierw firmy na stronie.
    Bez --again tylko strony jeszcze nieprzeglądane; z --retry-failed także nieotwarte (najwyżej 3 próby, co dobę)."""
    return conn.execute(
        """
        with firms as (
          select distinct on (b.id) b.id as brand_id, b.name as brand, d.id as domain_id, d.host,
                 coalesce(nullif(d.canonical_url, ''), 'https://' || d.host || '/') as url,
                 c.name as city, l.status as listing_status
          from listings l
          join brands b on b.id = l.brand_id
          join cities c on c.id = l.city_id
          join domains d on d.brand_id = b.id and d.classification = 'official'
          where l.vertical_id = %(v)s and l.status not in ('rejected', 'removed')
            and (%(city)s::text is null or c.slug = %(city)s)
            and (%(host)s::text is null or d.host = %(host)s)
          order by b.id, (l.status = 'published') desc, d.verification_score desc nulls last, d.created_at
        )
        select f.* from firms f
        left join site_reviews r on r.domain_id = f.domain_id
        where r.domain_id is null
           or %(again)s
           or (%(retry)s and r.stage = 'failed' and r.attempts < 3 and r.updated_at < now() - interval '20 hours')
        order by (f.listing_status = 'published') desc, f.city, f.brand
        limit %(limit)s
        """,
        {"v": vertical_id, "city": city, "host": host, "again": again, "retry": retry_failed, "limit": limit},
    ).fetchall()


def has_table(conn) -> bool:
    return bool(conn.execute("select to_regclass('site_reviews') is not null as ok").fetchone()["ok"])


def save_shot(conn, vertical_id: str, domain_id: str, shot: ShotResult, shot_id: str) -> str:
    """Zapisuje przebieg w site_reviews (nowy przegląd zeruje poprzednią ocenę) i screeny. Zwraca etap."""
    broken = not shot.ok and shot.error_kind in BROKEN_KINDS
    stage = "shot" if shot.ok else "failed"
    verdict = "broken" if broken else None
    error = None if shot.ok else f"{ERROR_LABELS.get(shot.error_kind or 'other', '')}: {shot.error or ''}"[:500]
    metrics = dict(shot.metrics)
    if shot.ok:
        metrics["notes"] = metric_notes(shot.metrics)  # panel pokazuje te same zdania, co dostaje Claude Code
    else:
        metrics["error_kind"] = shot.error_kind
    conn.execute(
        """
        insert into site_reviews (domain_id, vertical_id, stage, verdict, score, metrics, url, shot_id, error, attempts,
                                  shot_at, rated_by, rated_at, updated_at)
        values (%(d)s, %(v)s, %(stage)s, %(verdict)s, %(score)s, %(metrics)s, %(url)s, %(shot_id)s, %(error)s, 1,
                now(), %(by)s, %(rated_at)s, now())
        on conflict (domain_id) do update set
          vertical_id = excluded.vertical_id, stage = excluded.stage, verdict = excluded.verdict, score = excluded.score,
          looks_like = null, defects = '[]'::jsonb, strengths = '[]'::jsonb, summary = null, pitch = null,
          metrics = excluded.metrics, url = excluded.url, shot_id = excluded.shot_id, error = excluded.error,
          attempts = case when excluded.stage = 'failed' and site_reviews.stage = 'failed'
                          then site_reviews.attempts + 1 else 1 end,
          shot_at = excluded.shot_at, rated_by = excluded.rated_by, rated_at = excluded.rated_at, updated_at = now()
        """,
        {
            "d": domain_id, "v": vertical_id, "stage": stage, "verdict": verdict, "score": 1 if broken else None,
            "metrics": Jsonb(metrics), "url": shot.url[:500], "shot_id": shot_id, "error": error,
            "by": "robot" if broken else None, "rated_at": datetime.now(timezone.utc) if broken else None,
        },
    )
    conn.execute("delete from site_review_shots where domain_id = %s", (domain_id,))
    for kind, image in (("desktop", shot.desktop), ("mobile", shot.mobile)):
        if image:
            conn.execute(
                "insert into site_review_shots (domain_id, kind, image) values (%s, %s, %s)",
                (domain_id, kind, image),
            )
    return stage


def pending_dir(queue_dir: Path, queue_vertical: str | None) -> Path:
    base = queue_dir / "pending" / queue_vertical if queue_vertical else queue_dir / "pending"
    return base / REVIEW_TYPE


def results_dir(queue_dir: Path, queue_vertical: str | None) -> Path:
    base = queue_dir / "results" / queue_vertical if queue_vertical else queue_dir / "results"
    return base / REVIEW_TYPE


def write_bundle(folder: Path, row: dict, shot: ShotResult, shot_id: str, vertical_name: str) -> Path:
    """Paczka dla Claude Code: JSON z danymi i pomiarami oraz 2 screeny obok (te same nazwy z dopiskiem)."""
    folder.mkdir(parents=True, exist_ok=True)
    stem = f"{row['domain_id']}-{shot_id}"
    images = {}
    for kind, image in (("desktop", shot.desktop), ("mobile", shot.mobile)):
        if image:
            name = f"{stem}-{kind}.jpg"
            (folder / name).write_bytes(image)
            images[kind] = name
    bundle = {
        "type": REVIEW_TYPE,
        "version": 1,
        "domain_id": str(row["domain_id"]),
        "shot_id": shot_id,
        "firm": row["brand"],
        "city": row["city"],
        "branch": vertical_name,
        "url": shot.url,
        "images": images,
        "metrics": shot.metrics,
        "metric_notes": metric_notes(shot.metrics),
        "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "result_file": f"{stem}.json",
    }
    path = folder / f"{stem}.json"
    path.write_text(json.dumps(bundle, ensure_ascii=False, indent=2), encoding="utf-8")
    return path


def stage_shoot(conn, vertical_id: str, vertical_name: str, queue_dir: Path, queue_vertical: str | None,
                user_agent: str, limit: int = 50, city: str | None = None, host: str | None = None,
                again: bool = False, retry_failed: bool = False, browser_factory=None) -> dict:
    """Screeny i pomiary dla kolejnych stron. Każda strona zapisuje się od razu (przerwanie nie gubi zrobionych)."""
    if not has_table(conn):
        return {"error": "brak tabeli site_reviews: najpierw katalog migrate (migracja 0026_site_reviews)"}
    rows = pick_domains(conn, vertical_id, limit, city=city, host=host, again=again, retry_failed=retry_failed)
    counts = {"picked": len(rows), "shot": 0, "failed": 0, "broken": 0}
    if not rows:
        return counts
    folder = pending_dir(queue_dir, queue_vertical)
    if browser_factory is None:
        from playwright.sync_api import sync_playwright  # tylko na serwerze z przeglądarką

        manager = sync_playwright()
        playwright = manager.start()
        browser = _launch(playwright)
    else:
        manager, browser = None, browser_factory()
    try:
        for row in rows:
            shot_id = secrets.token_hex(4)
            try:
                shot = shoot(browser, row["url"], user_agent)
            except Exception as exc:  # noqa: BLE001 - jedna strona nie zatrzymuje przebiegu
                message = str(exc).splitlines()[0][:400] if str(exc) else type(exc).__name__
                shot = ShotResult(False, row["url"], error=message, error_kind="other")
            stage = save_shot(conn, vertical_id, str(row["domain_id"]), shot, shot_id)
            if shot.ok:
                write_bundle(folder, row, shot, shot_id, vertical_name)
            conn.commit()
            counts[stage] += 1
            if not shot.ok and shot.error_kind in BROKEN_KINDS:
                counts["broken"] += 1
    finally:
        browser.close()
        if manager is not None:
            playwright.stop()
    return counts


# ----------------------------------------------------------------------------- wynik Claude Code


def _text_list(value, max_items: int, max_len: int) -> list[str] | None:
    if not isinstance(value, list) or not all(isinstance(v, str) for v in value):
        return None
    items = [v.strip() for v in value if v.strip()]
    if len(items) > max_items or any(len(v) > max_len for v in items):
        return None
    return items


def validate_review(bundle: dict, result: dict) -> list[str]:
    """Błędy wyniku oceny (pusta lista = poprawny). Bez bazy: używa tego `katalog site-review validate` w sesji."""
    errors: list[str] = []
    if not isinstance(result, dict):
        return ["wynik musi być obiektem JSON"]
    if str(result.get("domain_id")) != str(bundle.get("domain_id")):
        errors.append("domain_id nie zgadza się z paczką")
    if str(result.get("shot_id")) != str(bundle.get("shot_id")):
        errors.append("shot_id nie zgadza się z paczką")
    score = result.get("score")
    if not isinstance(score, int) or isinstance(score, bool) or not 1 <= score <= 10:
        errors.append("score: liczba całkowita 1-10")
    verdict = result.get("verdict")
    if verdict not in VERDICTS:
        errors.append(f"verdict: jedno z {', '.join(VERDICTS)}")
    elif isinstance(score, int) and score not in VERDICT_SCORES[verdict]:
        band = VERDICT_SCORES[verdict]
        errors.append(f"verdict {verdict} wymaga oceny {band.start}-{band.stop - 1}")
    looks = result.get("looks_like")
    if looks is not None and (not isinstance(looks, int) or not 1995 <= looks <= 2100):
        errors.append("looks_like: rok (np. 2014) albo null")
    defects = _text_list(result.get("defects"), 5, 200)
    if defects is None:
        errors.append("defects: lista do 5 zdań, każde do 200 znaków")
    elif verdict in ("broken", "replace", "improve") and len(defects) < 2:
        errors.append("defects: przy słabej stronie co najmniej 2 konkretne wady")
    if _text_list(result.get("strengths", []), 3, 200) is None:
        errors.append("strengths: lista do 3 zdań, każde do 200 znaków")
    summary = result.get("summary")
    if not isinstance(summary, str) or not summary.strip() or len(summary) > 600:
        errors.append("summary: 1-2 zdania, do 600 znaków")
    pitch = result.get("pitch")
    if pitch is not None and (not isinstance(pitch, str) or len(pitch) > 900):
        errors.append("pitch: tekst do 900 znaków albo null")
    for key in ("summary", "pitch"):
        value = result.get(key)
        if isinstance(value, str) and ("—" in value or "–" in value):
            errors.append(f"{key}: bez długiego myślnika, tylko zwykły łącznik -")
    for item in (defects or []):
        if "—" in item or "–" in item:
            errors.append("defects: bez długiego myślnika, tylko zwykły łącznik -")
            break
    return errors


def stage_import(conn, vertical_id: str, queue_dir: Path, queue_vertical: str | None) -> dict:
    """Wczytuje oceny Claude Code dla stron z etapu "shot". Zły wynik zostawia stronę w etapie "shot" z opisem błędu."""
    if not has_table(conn):
        return {"skipped": "brak tabeli site_reviews"}
    counts = {"rated": 0, "invalid": 0, "waiting": 0}
    results = results_dir(queue_dir, queue_vertical)
    pending = pending_dir(queue_dir, queue_vertical)
    rows = conn.execute(
        "select domain_id, shot_id from site_reviews where vertical_id = %s and stage = 'shot' and shot_id is not null",
        (vertical_id,),
    ).fetchall()
    for row in rows:
        stem = f"{row['domain_id']}-{row['shot_id']}"
        path = results / f"{stem}.json"
        if not path.exists():
            counts["waiting"] += 1
            continue
        bundle_path = pending / f"{stem}.json"
        bundle = {"domain_id": str(row["domain_id"]), "shot_id": row["shot_id"]}
        if bundle_path.exists():
            try:
                bundle = json.loads(bundle_path.read_text(encoding="utf-8"))
            except json.JSONDecodeError:
                pass
        try:
            result = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            result = None
        errors = validate_review(bundle, result) if result is not None else ["wynik nie jest poprawnym JSON"]
        if errors:
            conn.execute(
                "update site_reviews set error = %s, updated_at = now() where domain_id = %s and stage = 'shot'",
                (("ocena odrzucona: " + "; ".join(errors))[:500], row["domain_id"]),
            )
            counts["invalid"] += 1
            conn.commit()
            continue
        conn.execute(
            """
            update site_reviews set stage = 'rated', verdict = %(verdict)s, score = %(score)s, looks_like = %(looks)s,
                   defects = %(defects)s, strengths = %(strengths)s, summary = %(summary)s, pitch = %(pitch)s,
                   rated_by = %(by)s, rated_at = now(), error = null, updated_at = now()
            where domain_id = %(d)s and stage = 'shot' and shot_id = %(shot)s
            """,
            {
                "verdict": result["verdict"], "score": result["score"], "looks": result.get("looks_like"),
                "defects": Jsonb([d.strip() for d in result["defects"] if d.strip()]),
                "strengths": Jsonb([s.strip() for s in result.get("strengths") or [] if s.strip()]),
                "summary": result["summary"].strip(), "pitch": (result.get("pitch") or "").strip() or None,
                "by": str(result.get("rated_by") or "claude-code")[:100], "d": row["domain_id"], "shot": row["shot_id"],
            },
        )
        conn.commit()
        counts["rated"] += 1
    return counts


def status(conn, vertical_id: str) -> dict:
    """Ile stron w którym etapie i grupie (do raportu w terminalu)."""
    if not has_table(conn):
        return {"error": "brak tabeli site_reviews"}
    stages = conn.execute(
        "select stage, count(*)::int as n from site_reviews where vertical_id = %s group by 1 order by 1", (vertical_id,)
    ).fetchall()
    verdicts = conn.execute(
        "select coalesce(verdict, 'brak') as verdict, count(*)::int as n from site_reviews where vertical_id = %s "
        "group by 1 order by 1",
        (vertical_id,),
    ).fetchall()
    return {"stages": {r["stage"]: r["n"] for r in stages}, "verdicts": {r["verdict"]: r["n"] for r in verdicts}}

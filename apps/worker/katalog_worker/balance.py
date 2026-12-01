"""Saldo LiteScrape: próbka do geo.provider_balance (darmowe /api/keys/status) i e-mail, gdy saldo się kończy.

E-mail idzie przez zwykłą skrzynkę SMTP (tę samą co w CRM), gdy w środowisku są SMTP_HOST, SMTP_USER, SMTP_PASSWORD
i ALERT_EMAIL (SMTP_PORT domyślnie 465, połączenie szyfrowane), najwyżej raz na dobę. Nadawca to ALERT_FROM
(przy Amazon SES login to klucz, nie adres), a bez niego SMTP_USER.
Progi są te same co w panelu (apps/geo/lib/litescrape-status.ts).
"""

from __future__ import annotations

import os
import smtplib
from datetime import datetime, timezone
from email.message import EmailMessage

LOW_CALLS = 20_000
LOW_DAYS = 3
DATAFORSEO_LOW_USD = 3.0  # ok. dwa tygodnie pomiaru ChatGPT


def evaluate(remaining: int, status: str, older: tuple[int, datetime] | None, now: datetime) -> tuple[bool, float | None]:
    """(czy ostrzegać, na ile dni starczy). `older`: wcześniejsza próbka (saldo, czas) sprzed co najmniej 6 godzin."""
    days = None
    if older:
        hours = (now - older[1]).total_seconds() / 3600
        used = older[0] - remaining
        if hours > 0 and used > 0:
            days = remaining / (used / hours * 24)
    low = status != "active" or remaining < LOW_CALLS or (days is not None and days < LOW_DAYS)
    return low, days


def send_email(subject: str, text: str, smtp_factory=smtplib.SMTP_SSL) -> bool:
    host, user, password, to = (os.environ.get(n, "").strip() for n in ("SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "ALERT_EMAIL"))
    if not (host and user and password and to):
        return False
    message = EmailMessage()
    sender = os.environ.get("ALERT_FROM", "").strip() or user
    message["From"], message["To"], message["Subject"] = f"Rankingi <{sender}>", to, subject
    message.set_content(text)
    try:
        with smtp_factory(host, int(os.environ.get("SMTP_PORT") or 465), timeout=30) as smtp:
            smtp.login(user, password)
            smtp.send_message(message)
    except (OSError, ValueError, smtplib.SMTPException):
        return False
    return True


def check(conn, client, send=send_email) -> dict:
    """Zapisuje próbkę salda; przy małym saldzie wysyła jeden e-mail na dobę."""
    info = client.key_status()
    remaining = int(info.get("remaining_calls") or 0)
    status = str(info.get("status") or "")
    now = datetime.now(timezone.utc)
    row = conn.execute(
        "select remaining, checked_at from geo.provider_balance where service = 'litescrape' "
        "and checked_at between now() - interval '48 hours' and now() - interval '6 hours' order by checked_at limit 1"
    ).fetchone()
    low, days = evaluate(remaining, status, (row["remaining"], row["checked_at"]) if row else None, now)
    alerted = False
    if low:
        recent = conn.execute(
            "select 1 from geo.provider_balance where service = 'litescrape' and alerted "
            "and checked_at > now() - interval '24 hours' limit 1"
        ).fetchone()
        if not recent:
            left = "" if days is None else f" Przy obecnym tempie starczy na ok. {days:.1f} dnia."
            alerted = send("Kończy się saldo LiteScrape",
                           f"Zostało {remaining} zapytań LiteScrape (stan klucza: {status or 'nieznany'}).{left}\n"
                           "Doładuj konto w LiteScrape. Podgląd: https://aistats.pl/admin/koszty\n")
    conn.execute("insert into geo.provider_balance (service, remaining, status, alerted) values ('litescrape', %s, %s, %s)",
                 (remaining, status, alerted))
    conn.commit()
    return {"remaining": remaining, "status": status, "low": low, "email_sent": alerted}


def check_dataforseo(conn, client) -> dict:
    """Saldo DataForSEO (darmowe zapytanie o konto): próbka do panelu. Nie wysyła e-maili."""
    from .dataforseo import COST_STANDARD_USD

    money = (client.user_data() or {}).get("money") or {}
    usd = float(money.get("balance") or 0)
    low = usd < DATAFORSEO_LOW_USD
    conn.execute(
        "insert into geo.provider_balance (service, remaining, status, alerted, amount_usd) "
        "values ('dataforseo', %s, %s, false, %s)",
        (max(0, int(usd / COST_STANDARD_USD)), "low" if low else "ok", round(usd, 4)))
    conn.commit()
    return {"balance_usd": round(usd, 4), "low": low}

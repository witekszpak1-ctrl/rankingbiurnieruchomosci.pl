import smtplib
from datetime import datetime, timedelta, timezone
from pathlib import Path

from katalog_worker.balance import check_dataforseo, evaluate, send_email

NOW = datetime(2026, 11, 29, 16, 0, tzinfo=timezone.utc)
GEO_DIR = Path(__file__).resolve().parents[3] / "db" / "geo"
VARS = ("SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "ALERT_EMAIL", "ALERT_FROM")


def test_low_balance_and_days_left():
    assert evaluate(100_000, "active", None, NOW) == (False, None)
    assert evaluate(10_000, "active", None, NOW)[0]
    low, days = evaluate(50_000, "active", (80_000, NOW - timedelta(hours=24)), NOW)
    assert low and round(days, 2) == 1.67
    assert evaluate(100_000, "disabled", None, NOW)[0]
    # po doładowaniu nie liczymy ujemnego tempa
    assert evaluate(200_000, "active", (10_000, NOW - timedelta(hours=12)), NOW) == (False, None)


class FakeSmtp:
    sent = []
    senders = []

    def __init__(self, host, port, timeout):
        self.where = (host, port)

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def login(self, user, password):
        if password == "zle":
            raise smtplib.SMTPAuthenticationError(535, b"no")

    def send_message(self, message):
        FakeSmtp.sent.append((self.where, message["To"], message["Subject"]))
        FakeSmtp.senders.append(message["From"])


def test_email_needs_configuration_and_goes_through_smtp(monkeypatch):
    for name in VARS:
        monkeypatch.delenv(name, raising=False)
    assert send_email("t", "x", smtp_factory=FakeSmtp) is False
    monkeypatch.setenv("SMTP_HOST", "smtp.example.com")
    monkeypatch.setenv("SMTP_USER", "nadawca@example.com")
    monkeypatch.setenv("SMTP_PASSWORD", "test-haslo")
    monkeypatch.setenv("ALERT_EMAIL", "odbiorca@example.com")
    assert send_email("temat", "treść", smtp_factory=FakeSmtp) is True
    assert FakeSmtp.sent == [(("smtp.example.com", 465), "odbiorca@example.com", "temat")]
    assert FakeSmtp.senders[-1] == "Rankingi <nadawca@example.com>"
    monkeypatch.setenv("ALERT_FROM", "info@example.com")
    assert send_email("temat", "treść", smtp_factory=FakeSmtp) is True
    assert FakeSmtp.senders[-1] == "Rankingi <info@example.com>"
    monkeypatch.setenv("SMTP_PASSWORD", "zle")
    assert send_email("temat", "treść", smtp_factory=FakeSmtp) is False


def test_db_dataforseo_balance_is_recorded(db):
    for name in ("0001_core.sql", "0002_measurements.sql", "0003_worker_grants.sql", "0010_panel_robot.sql",
                 "0013_pomiar_ranking.sql", "0014_frazy.sql"):
        db.execute((GEO_DIR / name).read_text(encoding="utf-8"))
    db.commit()

    class Dfs:
        def __init__(self, usd):
            self.usd = usd

        def user_data(self):
            return {"money": {"balance": self.usd}}

    assert check_dataforseo(db, Dfs(40.0)) == {"balance_usd": 40.0, "low": False}
    assert check_dataforseo(db, Dfs(-0.08))["low"] is True
    rows = db.execute("select remaining, amount_usd, status from geo.provider_balance where service = 'dataforseo' order by id").fetchall()
    assert [(r["remaining"], float(r["amount_usd"]), r["status"]) for r in rows] == [(33333, 40.0, "ok"), (0, -0.08, "low")]

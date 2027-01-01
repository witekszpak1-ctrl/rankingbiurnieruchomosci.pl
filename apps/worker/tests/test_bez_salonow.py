"""Kliniki: wpis, którego opis mówi o salonie kosmetycznym, nie trafia na portal (publication.exclude_description)."""

import re

import pytest
from test_multi_vertical import enable_publish, make_ready_listing, ra_ctx  # noqa: F401

from katalog_worker.pipeline import stage_publish_ready
from katalog_worker.verticals import load_vertical

PATTERN = load_vertical("estetyka").publication.exclude_description


@pytest.mark.parametrize("text,excluded", [
    ("to warszawski salon kosmetyczny na Woli", True),
    ("jest salonem urody z gabinetem lekarza", True),
    ("klinika z salonem fryzjerskim", False),
    ("prowadzi też salon optyczny", False),
    ("gabinet kosmetologii i medycyny estetycznej", False),
])
def test_pattern(text, excluded):
    assert bool(re.search(PATTERN, text, re.I)) is excluded


def test_publish_ready_skips_salons(ra_ctx, monkeypatch):  # noqa: F811
    conn = ra_ctx.repo.conn
    enable_publish(conn, "auto_publish_rachunkowe")
    conn.execute("insert into settings (key, value) values ('publish_require_checks_rachunkowe', 'false')")
    salon = make_ready_listing(ra_ctx, "salon.pl", "526025121")
    clinic = make_ready_listing(ra_ctx, "klinika.pl", "526025122")
    conn.execute("update descriptions set body = 'To salon kosmetyczny' where brand_id = "
                 "(select brand_id from listings where id = %s)", (salon,))
    conn.commit()
    monkeypatch.setattr(ra_ctx.vertical.publication, "exclude_description", PATTERN)
    assert stage_publish_ready(ra_ctx) == {"published": 1}
    status = {str(r["id"]): r["status"] for r in conn.execute("select id, status from listings").fetchall()}
    assert (status[salon], status[clinic]) == ("verified", "published")

"""Kontrola po przebiegu (guard), odtworzenie zgubionych zadań i ponowna publikacja w nowych branżach."""

from test_checks_gate import _set_status
from test_multi_vertical import enable_publish, make_ready_listing, mark_checked, ra_ctx, re_ctx  # noqa: F401 (fixtury)

from katalog_worker.pipeline import stage_publish_ready


def test_republish_keeps_slug_when_city_unchanged(ra_ctx):
    enable_publish(ra_ctx.repo.conn, "auto_publish_rachunkowe")
    listing = make_ready_listing(ra_ctx, "ra-wraca.pl", "526025130")
    ra_ctx.repo.conn.execute("update listings set slug = 'stary-slug' where id = %s", (listing,))
    _set_status(ra_ctx, listing, "verified")  # wycofany przez właściciela, slug zostaje w wierszu
    mark_checked(ra_ctx, listing)
    assert stage_publish_ready(ra_ctx) == {"published": 1}
    row = ra_ctx.repo.conn.execute("select status, slug from listings where id = %s", (listing,)).fetchone()
    assert row == {"status": "published", "slug": "stary-slug"}


def test_guard_state_is_per_vertical_and_never_holds_publication(re_ctx, ra_ctx):
    from katalog_worker.guard import run_guard

    enable_publish(ra_ctx.repo.conn, "auto_publish_rachunkowe")
    listing = make_ready_listing(ra_ctx, "ra-guard.pl", "526025131")
    mark_checked(ra_ctx, listing)
    repo = ra_ctx.repo
    out = run_guard(repo, vertical=ra_ctx.queue_vertical, vertical_id=ra_ctx.vertical_id)
    assert out["ok"] and out["brands"] == 0  # pierwszy przebieg zapisuje stan wyjściowy
    assert repo.setting("guard_snapshot:rachunkowe", None) is not None and repo.setting("guard_snapshot", None) is None
    assert stage_publish_ready(ra_ctx) == {"published": 1}
    # Dawna zapisana blokada niczego już nie wstrzymuje, a przebieg kontroli ją czyści.
    repo.set_setting("guard_block:rachunkowe", {"at": "x", "problems": ["test"]})
    repo.conn.commit()
    second = make_ready_listing(ra_ctx, "ra-guard2.pl", "526025132")
    mark_checked(ra_ctx, second)
    assert stage_publish_ready(ra_ctx) == {"published": 1}
    run_guard(repo, vertical=ra_ctx.queue_vertical, vertical_id=ra_ctx.vertical_id)
    assert repo.setting("guard_block:rachunkowe", None) is None


def test_requeue_lost_touches_only_own_vertical(re_ctx, ra_ctx, tmp_path):
    from katalog_worker.pipeline import stage_requeue_lost

    ids = {}
    for ctx, host, nip in ((re_ctx, "re-kolejka.pl", "526025133"), (ra_ctx, "ra-kolejka.pl", "526025134")):
        listing = make_ready_listing(ctx, host, nip)
        brand = ctx.repo.conn.execute("select brand_id from listings where id = %s", (listing,)).fetchone()["brand_id"]
        ids[host] = ctx.repo.conn.execute(
            "insert into queue_items (type, brand_id, bundle_path, bundle_sha256) values ('describe', %s, %s, 'x') returning id",
            (brand, str(tmp_path / "brak" / f"{host}.json")),
        ).fetchone()["id"]
    ra_ctx.repo.conn.commit()
    assert stage_requeue_lost(ra_ctx) == {"requeued_lost": 1}

    def state(host):
        return ra_ctx.repo.conn.execute("select status from queue_items where id = %s", (ids[host],)).fetchone()["status"]

    assert state("ra-kolejka.pl") == "failed" and state("re-kolejka.pl") == "pending"

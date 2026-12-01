from __future__ import annotations

import httpx
import pytest

from katalog_worker import crm_blog as cb
from katalog_worker import seo_keywords as sk

KEY = "test-klucz-nie-prawdziwy"


class FakeConn:
    def __init__(self, rows):
        self.rows = rows

    def execute(self, sql, params):
        rows = sorted(self.rows, key=lambda r: (-r["volume"], -r["fit"], r["id"]))
        return type("R", (), {"fetchall": lambda _self: rows})()

    def commit(self):
        pass


def topic(i, volume, path=None, **over):
    return {"id": i, "title": f"Temat numer {i}", "main_keyword": f"fraza {i}", "keywords": [f"fraza {i}", "x" * 81],
            "volume": volume, "fit": 4, "reason": "Powód", "outline": ["A", " ", "B"], "existing_path": path, **over}


ROWS = [topic(1, 50), topic(2, 900), topic(3, 400, "/blog/jest"), topic(4, 400, "/koszty")] + [
    topic(10 + i, 10) for i in range(45)]


def crm(queue_works=True, calls=None, expect_queue=True):
    counter = iter(range(1, 10_000))

    def post(url, json, headers, timeout):
        assert url == cb.CRM_IDEAS_URL and headers == {"Authorization": f"Bearer {KEY}"}
        assert json["queue"] is expect_queue and json["batch"] == "badanie-fraz-witek" and len(json["ideas"]) <= 40
        if calls is not None:
            calls.append([i["ref"] for i in json["ideas"]])
        ideas = [{"code": f"BLOG-{next(counter):04d}", "title": i["title"]} for i in json["ideas"]]
        # queue_works: CRM zna opcję queue. Stary CRM ignoruje ją i sam przerzuca najlepszy pomysł do kolejki.
        if queue_works:
            queued = [i["code"] for i in ideas] if json["queue"] else []
        else:
            queued = [ideas[0]["code"]] if not json["queue"] else []
        return httpx.Response(201, json={"ok": True, "ideas": ideas, "queued": queued, "skipped": []})

    return post


def test_order_by_volume_skips_existing_blog_posts():
    p = cb.plan(FakeConn(ROWS), "witek")
    assert p["do_crm"] == 48 and p["pominiete_wpis_jest"] == [{"tytul": "Temat numer 3", "wpis": "/blog/jest"}]
    assert [k["ref"] for k in p["kolejnosc"][:3]] == ["geo-topic-2", "geo-topic-4", "geo-topic-1"]


def test_idea_fields_and_limits():
    idea = cb.to_idea(topic(7, 1234), "prime")
    assert idea["ref"] == "geo-topic-7" and idea["sites"] == ["samui_en"] and idea["searchVolume"] == 1234
    assert idea["keywords"] == ["fraza 7"] and idea["outline"] == ["A", "B"] and idea["potential"] == 4
    assert idea["notes"] == "Temat z badania fraz w Google (aistats), 1234 wyszukiwań miesięcznie"


def test_send_probe_then_batches_of_40_in_order():
    calls = []
    report = cb.send(FakeConn(ROWS), "witek", key=KEY, post=crm(calls=calls), queue=True)
    assert [len(c) for c in calls] == [1, 40, 7]
    assert calls[0] == ["geo-topic-2"] and calls[1][:2] == ["geo-topic-4", "geo-topic-1"]
    assert report["dodane"] == 48 and report["w_kolejce"] == 48


def test_old_crm_stops_after_probe():
    calls = []
    with pytest.raises(cb.CrmQueueMissing, match="wdrożeniu CRM"):
        cb.send(FakeConn(ROWS), "witek", key=KEY, post=crm(queue_works=False, calls=calls), queue=True)
    assert len(calls) == 1


def test_default_sends_only_proposals():
    calls = []
    report = cb.send(FakeConn(ROWS), "witek", key=KEY, post=crm(calls=calls, expect_queue=False))
    assert report["dodane"] == 48 and report["w_kolejce"] == 0 and [len(c) for c in calls] == [1, 40, 7]


def test_old_crm_that_auto_queues_stops_after_probe():
    calls = []
    with pytest.raises(cb.CrmQueueMissing, match="sam wstawił"):
        cb.send(FakeConn(ROWS), "witek", key=KEY, post=crm(queue_works=False, calls=calls, expect_queue=False))
    assert len(calls) == 1


def test_key_required_and_never_in_errors(monkeypatch):
    monkeypatch.delenv(cb.KEY_ENV, raising=False)
    with pytest.raises(cb.CrmError, match="CRM_BLOG_STUDIO_KEY"):
        cb.send(FakeConn(ROWS), "witek")
    post = lambda *a, **k: httpx.Response(401, json={"error": "zły klucz"})  # noqa: E731
    with pytest.raises(cb.CrmError) as exc:
        cb.send(FakeConn(ROWS), "witek", key=KEY, post=post)
    assert KEY not in str(exc.value)


def test_magnolia_has_no_crm_blog():
    with pytest.raises(cb.CrmError, match="Magnolia nie ma bloga"):
        cb.plan(FakeConn(ROWS), "magnolia")


def test_own_plan_and_market_merge():
    p = sk.own_plan("magnolia")
    assert p["zapytan"] == 24 and p["najwyzszy_koszt_usd"] == round(24 * sk.worst_cost(sk.SUGGEST_LIMIT), 2)
    row = dict(core_keyword=None, intent="informational", page_path=None)
    merged = sk.merge_markets([
        {**row, "keyword": "koh samui villa", "search_volume": 100, "difficulty": 20, "cpc_usd": 1.0, "trend": [1, 2]},
        {**row, "keyword": "koh samui villa", "search_volume": 300, "difficulty": 10, "cpc_usd": None, "trend": [5]},
        {**row, "keyword": "ban tai", "search_volume": 50, "difficulty": None, "cpc_usd": None, "trend": []}])
    assert merged[0]["keyword"] == "koh samui villa" and merged[0]["search_volume"] == 400
    assert merged[0]["difficulty"] == 20 and merged[0]["cpc_usd"] == 1.0 and merged[0]["trend"] == [1, 7]


def test_own_research_respects_budget(tmp_path):
    class Client:
        cost_usd = 0.0
        asked = 0

        def labs(self, path, body):
            assert body["language_code"] == "en"
            self.asked += 1
            self.cost_usd += 0.07
            return {"items": [{"keyword": body["keyword"], "keyword_info": {"search_volume": 10}}]}

    client = Client()
    report = sk.own_research(client, "magnolia", str(tmp_path / "f.json"), budget_usd=0.3)
    assert client.asked == 4 and report["frazy"] == 4 and "limit 0.3 USD" in report["uwagi"][0]

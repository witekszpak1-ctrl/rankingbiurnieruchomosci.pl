from __future__ import annotations

from pathlib import Path

import pytest

from katalog_worker import geo_ranking as gr
from katalog_worker.geo_measure import PARSERS, GeoStore, Mention, add_card_mentions, parse_chatgpt
from katalog_worker.litescrape import LiteScrapeError

GEO_DIR = Path(__file__).resolve().parents[3] / "db" / "geo"


def test_every_portal_has_phrase_and_own_domain():
    configs = gr.ranking_configs()
    assert len(configs) == 8 and configs[0].slug == "nieruchomosci"
    assert len({c.geo_ranking.domain for c in configs}) == 8
    assert configs[0].geo_ranking.phrase == "najlepsze biuro nieruchomości"
    assert configs[0].geo_ranking.domain == "rankingbiurnieruchomosci.pl"


def test_one_prompt_per_voivodeship_and_city_for_each_platform():
    config = gr.ranking_configs("nieruchomosci")[0]
    items = gr.portal_items(config, [{"id": "c1", "name": "Gdynia"}, {"id": "c2", "name": "Kaczory"}], ["gemini", "chatgpt"])
    assert len(items) == (16 + 2) * 2
    texts = {i.text for i in items}
    assert "najlepsze biuro nieruchomości w województwie mazowieckim" in texts
    assert "najlepsze biuro nieruchomości w Gdyni" in texts and "najlepsze biuro nieruchomości Kaczory" in texts
    assert gr.locatives()["Katowice"] == "w Katowicach"
    gdynia = [i for i in items if i.city == "Gdynia"]
    assert [i.platform for i in gdynia] == ["gemini", "chatgpt"] and gdynia[0].cache_key != gdynia[1].cache_key
    assert items[0].region == "dolnośląskie" and items[0].city == "" and items[0].service == "ranking"


def test_phrases_from_panel_general_first_and_inactive_skipped():
    config = gr.ranking_configs("nieruchomosci")[0]
    phrases = [
        {"industry": "nieruchomosci", "kind": "miasto", "template": "biuro {miasto}", "every_days": 7},
        {"industry": "nieruchomosci", "kind": "ogolna", "template": "ranking biur nieruchomości", "every_days": 1},
        {"industry": "nieruchomosci", "kind": "ogolna", "template": "wyłączona", "every_days": 1, "active": False},
        {"industry": "oze", "kind": "ogolna", "template": "ranking firm fotowoltaicznych", "every_days": 1},
    ]
    items = gr.portal_items(config, [{"id": "c1", "name": "Katowice"}], ["gemini"], phrases)
    assert [(i.text, i.city, i.every_days) for i in items] == [
        ("ranking biur nieruchomości", "", 1), ("biuro w Katowicach", "Katowice", 7)]


def test_generic_brand_name_is_matched_only_by_website():
    from katalog_worker.geo_measure import extract_mentions

    brands = [("a", "Biuro Sprzedaży", []), ("b", "Centrum Nieruchomości", ["centrum-nieruchomosci.pl"]), ("c", "Realton", [])]
    text = "Biuro sprzedaży i centrum nieruchomości to częste hasła. Polecany jest Realton."
    found = extract_mentions(text, [], brands)
    assert [m.brand_id for m in found if m.brand_id] == ["c"]
    cited = extract_mentions(text, [], brands, [("https://centrum-nieruchomosci.pl/", "centrum-nieruchomosci.pl", None)])
    assert sorted(m.brand_id for m in cited if m.brand_id) == ["b", "c"]


def test_names_made_of_ordinary_words_need_the_full_name_and_image_captions_are_ignored():
    from katalog_worker.geo_measure import COMMON_SEED, extract_mentions, lowercase_words, place_words

    brands = [("f", "Forma Nieruchomości", []), ("l", "Lokalizacja", []), ("o", "Lokalne Nieruchomości", []),
              ("g", "Góra Nieruchomości", []), ("r", "Realton", []), ("x", "Freedom", [])]
    common = COMMON_SEED | place_words(["Zielona Góra"])
    text = ("## Lokalizacja biur\n- Forma umowy ma znaczenie, także lokalne nieruchomości.\n"
            "![Freedom Nieruchomości](https://images.openai.com/x.jpg)\n### Zielona Góra i okolice")
    assert extract_mentions(text, [], brands, (), (), common) == []
    found = extract_mentions("Warto: **Forma Nieruchomości** oraz **Góra Nieruchomości** i Realton.", [], brands, (), (), common)
    assert {m.brand_id for m in found if m.brand_id} == {"f", "g", "r"}
    words = lowercase_words(["Wybierz dopasowane biuro, np. evesta.pl"] * 5 + ["Dopasowane Realton"] * 9)
    assert "dopasowane" in words and "evesta" not in words and "realton" not in words


def test_interleave_gives_every_portal_a_turn():
    assert gr.interleave([["a1", "a2", "a3"], ["b1"]]) == ["a1", "b1", "a2", "a3"]


def test_own_domain_must_be_written_not_just_the_words():
    ours = ["rankingbiurnieruchomosci.pl", "rankinglecznic.pl"]
    assert gr.own_domains_in_text("Zobacz ranking biur nieruchomości w Gdyni i ranking lecznic.", ours) == []
    assert gr.own_domains_in_text("Źródło: RankingBiurNieruchomosci.pl oraz inne.", ours) == ["rankingbiurnieruchomosci.pl"]


def test_chatgpt_answer_keeps_source_order():
    parsed = parse_chatgpt({
        "markdown": "Polecane: **Alfa Nieruchomości**.",
        "sources": [{"url": "https://www.x.pl/a?utm_source=chatgpt.com", "title": "X"},
                    {"url": "https://rankingbiurnieruchomosci.pl/gdynia", "title": "Ranking"}],
    })
    assert parsed.answer_text.startswith("Polecane")
    assert [c[1] for c in parsed.citations] == ["x.pl", "rankingbiurnieruchomosci.pl"]


def test_chatgpt_business_cards_are_read_and_matched_to_the_catalog():
    parsed = parse_chatgpt({"markdown": "Polecam Alfa.", "items": [
        {"type": "chat_gpt_local_businesses", "rank_absolute": 2, "items": [
            {"title": "Alfa Nieruchomości", "url": "https://www.alfa.pl/?utm_source=chatgpt.com"},
            {"title": "Biuro Beta", "domain": "www.beta.pl"},
            {"title": "Gamma Domy"}]},
        {"type": "chat_gpt_text", "rank_absolute": 1, "markdown": "Polecam Alfa."},
    ]})
    assert [c["domain"] for c in parsed.cards] == ["alfa.pl", "beta.pl", None]
    brands = [("a", "Alfa Nieruchomości", ["alfa.pl"]), ("g", "Gamma Domy", ["gamma-domy.pl"])]
    already = [Mention(1, "Alfa", "a", "name_city")]
    found = add_card_mentions(already, parsed.cards, brands)
    assert [(m.name, m.brand_id, m.card_position, m.position) for m in found] == [
        ("Alfa", "a", 1, 1), ("Biuro Beta", None, 2, 2), ("Gamma Domy", "g", 3, 3)]
    assert found[2].match_method == "name_city" and found[0].recommended


def test_bing_answer_text_and_references():
    parsed = PARSERS["bing_ai_mode"]({
        "text_blocks": [{"type": "text", "snippet": "Najczęściej polecane jest biuro Alfa."}],
        "references": [{"index": 1, "link": "https://y.pl/ranking", "title": "Y"}],
    })
    assert "Alfa" in parsed.answer_text and parsed.citations[0][1] == "y.pl"


class FakeSaver:
    def __init__(self):
        self.ok, self.bad = [], []

    def done(self, item, parsed):
        self.ok.append((item, parsed))

    def failed(self, item, error):
        self.bad.append((item, error))


class FakeLite:
    def __init__(self, fail_texts=()):
        self.fail_texts, self.calls = set(fail_texts), []

    def _get(self, kind, path, params, **kw):
        text = params.get("prompt") or params.get("q")
        self.calls.append((kind, text))
        if text in self.fail_texts:
            raise LiteScrapeError("HTTP 503", 503)
        return {"text": "Odpowiedź"}

    def key_status(self):
        return {"remaining_calls": 50_000}


def test_transient_failure_is_retried_once_then_recorded():
    config = gr.ranking_configs("nieruchomosci")[0]
    items = gr.portal_items(config, [{"id": "c1", "name": "Gdynia"}], ["gemini"])
    saver, client = FakeSaver(), FakeLite({"najlepsze biuro nieruchomości w Gdyni"})
    lane = gr.lite_lane(client, items, 4)
    broken = gr.run_lanes([lane], saver, deadline=float("inf"))
    assert broken == {} and lane.sent == 18 and len(saver.ok) == 16
    assert [item.city for item, _ in saver.bad] == ["Gdynia"]


def test_broken_engine_is_dropped_and_does_not_block_the_others():
    class BingDown(FakeLite):
        def _get(self, kind, path, params, **kw):
            if "bing" in path:
                self.calls.append((kind, "bing"))
                raise LiteScrapeError("HTTP 503 service_unavailable", 503)
            return super()._get(kind, path, params, **kw)

    class Claude:
        def ask(self, prompt, city=None):
            return {"id": "m", "content": [{"type": "text", "text": "Odpowiedź"}], "usage": {}}

    config = gr.ranking_configs("nieruchomosci")[0]
    cities = [{"id": f"c{i}", "name": f"Miasto{i}"} for i in range(44)]
    items = gr.portal_items(config, cities, ["gemini", "bing_ai_mode"])
    claude_items = gr.portal_items(config, cities, ["claude"])
    saver, client = FakeSaver(), BingDown()
    lite, claude = gr.lite_lane(client, items, 4), gr.claude_lane(Claude(), claude_items)
    broken = gr.run_lanes([lite, claude], saver, deadline=float("inf"))
    assert list(broken) == ["bing_ai_mode"] and "503" in broken["bing_ai_mode"]
    done = [item.platform for item, _ in saver.ok]
    assert done.count("gemini") == 60 and done.count("claude") == 60
    assert sum(1 for kind, text in client.calls if text == "bing") < 40  # zamiast 120 (60 pytań z powtórką)


def test_no_ai_answer_does_not_count_as_outage():
    class NoAnswer(FakeLite):
        def _get(self, kind, path, params, **kw):
            raise LiteScrapeError("HTTP 422 no_ai_answer", 422)

    config = gr.ranking_configs("nieruchomosci")[0]
    items = gr.portal_items(config, [], ["google_ai_mode"])
    saver = FakeSaver()
    lane = gr.lite_lane(NoAnswer(), items, 4)
    assert gr.run_lanes([lane], saver, deadline=float("inf")) == {}
    assert lane.sent == 16 and len(saver.bad) == 16


def test_claude_lane_asks_with_city():
    config = gr.ranking_configs("nieruchomosci")[0]
    items = gr.portal_items(config, [{"id": "c1", "name": "Gdynia"}], ["claude"])[-2:]

    class Claude:
        asked = []

        def ask(self, prompt, city=None):
            self.asked.append(city)
            return {"id": "m", "model": "claude-haiku-5-5", "content": [{"type": "text", "text": "Odpowiedź"}], "usage": {}}

    saver, claude = FakeSaver(), Claude()
    assert gr.run_lanes([gr.claude_lane(claude, items)], saver, deadline=float("inf")) == {}
    assert len(saver.ok) == 2 and sorted(claude.asked, key=str) == ["Gdynia", None]


def test_chatgpt_collect_saves_as_results_arrive_and_gives_up_after_deadline():
    config = gr.ranking_configs("nieruchomosci")[0]
    items = gr.portal_items(config, [], ["chatgpt"])[:2]

    class Chat:
        polls = 0

        def get_task(self, task_id, engine="chatgpt"):
            self.polls += 1
            if task_id == "t1" and self.polls > 2:
                return {"id": "t1", "cost": 0.0012, "result": [{"markdown": "ok"}]}
            return None

    now = [0.0]
    saver = FakeSaver()
    left = gr.chatgpt_collect(Chat(), {"t1": items[0], "t2": items[1]}, saver, deadline=300.0,
                              sleep=lambda s: now.__setitem__(0, now[0] + s), clock=lambda: now[0])
    assert left == 1 and len(saver.ok) == 1 and saver.ok[0][1].task_id == "t1" and saver.ok[0][1].cost_usd == 0.0012


@pytest.fixture
def geo_db(db):
    for name in ("0001_core.sql", "0002_measurements.sql", "0003_worker_grants.sql", "0013_pomiar_ranking.sql"):
        db.execute((GEO_DIR / name).read_text(encoding="utf-8"))
    vid = db.execute("insert into verticals (slug, name) values ('nieruchomosci', 'Nieruchomości') returning id").fetchone()["id"]
    city = db.execute("insert into cities (name, slug) values ('Gdynia', 'gdynia') returning id").fetchone()["id"]
    entity = db.execute("insert into legal_entities (nip, name) values ('7740000001', 'Alfa') returning id").fetchone()["id"]
    brand = db.execute("insert into brands (legal_entity_id, name, slug) values (%s, 'Alfa Nieruchomości', 'alfa') returning id",
                       (entity,)).fetchone()["id"]
    db.execute("insert into listings (brand_id, vertical_id, city_id, status, slug) values (%s, %s, %s, 'published', 'alfa')",
               (brand, vid, city))
    db.execute("insert into domains (host, brand_id) values ('alfa.pl', %s)", (brand,))
    db.commit()
    return db


class FakeAiMode(FakeLite):
    def _get(self, kind, path, params, **kw):
        self.calls.append((kind, params["q"]))
        return {"text_blocks": [{"type": "text", "snippet": "Polecane biuro: Alfa Nieruchomości. Więcej na rankinglecznic.pl."}],
                "references": [{"link": "https://x.pl/1", "title": "X"},
                               {"link": "https://rankingbiurnieruchomosci.pl/gdynia", "title": "Ranking"}]}


def test_db_run_saves_link_position_own_sites_and_repeats_only_after_a_week(geo_db):
    client = FakeAiMode()
    options = dict(platforms=["google_ai_mode"], only="nieruchomosci", workers=2)
    report = gr.run(geo_db, client, None, **options)
    assert report["wyslane_litescrape"] == 17 and report["wyniki"]["nieruchomosci:google_ai_mode"]["z_nami"] == 17
    row = geo_db.execute(
        """select m.id, m.own_in_text, m.cost_usd, c.position from geo.measurements m
           join geo.prompts p on p.id = m.prompt_id join geo.citations c on c.measurement_id = m.id and c.is_own_portal
           where p.city = 'Gdynia'""").fetchone()
    assert row["position"] == 2 and row["own_in_text"] == ["rankinglecznic.pl"] and row["cost_usd"] is not None
    assert geo_db.execute("select count(*) as n from geo.mentions where measurement_id = %s and brand_id is not null",
                          (row["id"],)).fetchone()["n"] == 1
    assert geo_db.execute("select count(*) as n from geo.prompts where region is not null").fetchone()["n"] == 16

    again = gr.run(geo_db, client, None, **options)
    assert again["pominiete_swieze"] == 17 and "wyslane_litescrape" not in again
    geo_db.execute("update geo.measurements set measured_at = measured_at - interval '6 days'")
    geo_db.commit()
    assert gr.run(geo_db, None, None, dry_run=True, **options)["pominiete_swieze"] == 17
    geo_db.execute("update geo.measurements set measured_at = measured_at - interval '1 day'")
    geo_db.commit()
    due = gr.run(geo_db, None, None, dry_run=True, **options)
    assert due["pominiete_swieze"] == 0 and due["do_zapytania"] == {"google_ai_mode": 17}
    assert GeoStore(geo_db).measured_recently(7) == set()


def test_db_general_phrases_are_daily_and_city_weekly(geo_db):
    for name in ("0010_panel_robot.sql", "0014_frazy.sql"):
        geo_db.execute((GEO_DIR / name).read_text(encoding="utf-8"))
    geo_db.execute("delete from geo.ranking_phrases where industry <> 'nieruchomosci'")
    geo_db.commit()
    client = FakeAiMode()
    options = dict(platforms=["google_ai_mode"], only="nieruchomosci")
    report = gr.run(geo_db, client, None, **options)
    assert report["wyslane_litescrape"] == 4 + 16 + 1
    geo_db.execute("update geo.measurements set measured_at = measured_at - interval '1 day'")
    geo_db.commit()
    due = gr.run(geo_db, None, None, dry_run=True, **options)
    assert due["do_zapytania"] == {"google_ai_mode": 4}


def test_db_run_without_chatgpt_account_says_so_and_low_balance_skips(geo_db):
    class Poor(FakeAiMode):
        def key_status(self):
            return {"remaining_calls": 100}

    client = Poor()
    report = gr.run(geo_db, client, None, platforms=["google_ai_mode", "chatgpt"], only="nieruchomosci")
    assert client.calls == [] and any("ChatGPT pominięty" in n for n in report["uwagi"])
    assert any("poniżej progu" in n for n in report["uwagi"])


def test_db_old_generic_name_mentions_are_marked_weak(geo_db):
    from katalog_worker.geo_measure import mark_weak_mentions

    for name in ("0010_panel_robot.sql", "0014_frazy.sql"):
        geo_db.execute((GEO_DIR / name).read_text(encoding="utf-8"))
    entity = geo_db.execute("insert into legal_entities (nip, name) values ('7740000002', 'Beta') returning id").fetchone()["id"]
    generic = geo_db.execute("insert into brands (legal_entity_id, name, slug) values (%s, 'Biuro Sprzedaży', 'biuro-sprzedazy') returning id",
                             (entity,)).fetchone()["id"]
    alfa = geo_db.execute("select id from brands where slug = 'alfa'").fetchone()["id"]
    geo_db.commit()
    config = gr.ranking_configs("nieruchomosci")[0]
    item = gr.portal_items(config, [], ["chatgpt"])[0]
    mentions = [Mention(1, "Biuro sprzedaży", str(generic), "name_city", False, None, None),
                Mention(2, "Alfa Nieruchomości", str(alfa), "name_city", False, None, None)]
    parsed = parse_chatgpt({"markdown": "Biuro sprzedaży i Alfa Nieruchomości."})
    GeoStore(geo_db).save_measurement(item, parsed, mentions, status="done", error=None)

    assert mark_weak_mentions(geo_db)["oznaczone_jako_niepewne"] == 1
    assert mark_weak_mentions(geo_db)["oznaczone_jako_niepewne"] == 0
    rows = geo_db.execute("select name, weak from geo.mentions order by position").fetchall()
    assert [(r["name"], r["weak"]) for r in rows] == [("Biuro sprzedaży", True), ("Alfa Nieruchomości", False)]


from __future__ import annotations

from types import SimpleNamespace

import pytest

from katalog_worker import claude_measure as cm
from katalog_worker.geo_measure import parse_claude, platform_cache_key, run

MESSAGE = {
    "id": "msg_01ABC", "model": "claude-opus-5-5", "stop_reason": "end_turn",
    "usage": {"input_tokens": 10_000, "output_tokens": 1_000, "server_tool_use": {"web_search_requests": 2}},
    "content": [
        {"type": "text", "text": "Sprawdzę aktualne informacje."},
        {"type": "server_tool_use", "id": "srv1", "name": "web_search", "input": {"query": "biuro nieruchomości Katowice"}},
        {"type": "web_search_tool_result", "tool_use_id": "srv1",
         "content": [{"type": "web_search_result", "url": "https://www.otodom.pl/x", "title": "Otodom"}]},
        {"type": "text", "text": "W Katowicach warto rozważyć "},
        {"type": "text", "text": "**Alfa Nieruchomości**", "citations": [
            {"type": "web_search_result_location", "url": "https://alfa.pl/o-nas", "title": "Alfa", "cited_text": "..."},
            {"type": "web_search_result_location", "url": "https://www.otodom.pl/x", "title": "Otodom", "cited_text": "..."}]},
        {"type": "text", "text": " oraz Beta Dom.", "citations": [
            {"type": "web_search_result_location", "url": "https://alfa.pl/o-nas", "title": "Alfa", "cited_text": "..."}]},
    ],
}


def test_answer_skips_pre_search_text_and_dedupes_citations():
    text, citations = cm.answer_and_citations(MESSAGE)
    assert text == "W Katowicach warto rozważyć **Alfa Nieruchomości** oraz Beta Dom."
    assert [c[1] for c in citations] == ["alfa.pl", "otodom.pl"]


def test_parse_claude_model_cost_and_id():
    p = parse_claude(MESSAGE)
    assert p.model == "claude-opus-5-5" and p.task_id == "msg_01ABC"
    # 10k * 4 USD/M + 1k * 20 USD/M + 2 wyszukiwania * 0,01 USD = 0,04 + 0,02 + 0,02
    assert p.cost_usd == pytest.approx(0.08)
    assert parse_claude({}).answer_text == ""


def test_web_search_tool_poland_and_city():
    tool = cm.web_search_tool("Kraków")
    assert tool["type"] == "web_search_20260209" and tool["max_uses"] == 5
    assert tool["user_location"] == {"type": "approximate", "country": "PL", "timezone": "Europe/Warsaw", "city": "Kraków"}
    assert "city" not in cm.web_search_tool(None)["user_location"]


def test_load_api_key_env_then_file(tmp_path):
    f = tmp_path / "a.env"
    f.write_text("ANTHROPIC_API_KEY=sk-plik\n", encoding="utf-8")
    assert cm.load_api_key({"ANTHROPIC_API_KEY": "sk-env", "ANTHROPIC_ENV_FILE": str(f)}) == "sk-env"
    assert cm.load_api_key({"ANTHROPIC_ENV_FILE": str(f)}) == "sk-plik"
    assert cm.load_api_key({}, files=[str(tmp_path / "brak")]) is None


def test_claude_cache_key_includes_model():
    a = platform_cache_key("Jakie biuro?", "claude")
    assert a != platform_cache_key("Jakie biuro?", "chatgpt")


class FakeResponse:
    def __init__(self, data):
        self._data = data
        self.stop_reason = data["stop_reason"]
        self.content = data["content"]

    def model_dump(self, mode="json"):
        return self._data


class FakeAnthropic:
    def __init__(self, responses):
        self.requests = []
        self._responses = list(responses)
        self.beta = SimpleNamespace(messages=SimpleNamespace(create=self._create))

    def _create(self, **params):
        self.requests.append(params)
        return FakeResponse(self._responses.pop(0))


def test_ask_resumes_after_pause_turn_and_sends_expected_params():
    paused = {**MESSAGE, "stop_reason": "pause_turn", "content": MESSAGE["content"][:3]}
    fake = FakeAnthropic([paused, MESSAGE])
    client = cm.ClaudeClient("sk-test", client=fake)
    data = client.ask("Jakie biuro nieruchomości w Katowicach?", "Katowice")
    assert data["id"] == "msg_01ABC" and len(fake.requests) == 2
    first = fake.requests[0]
    assert first["model"] == "claude-opus-5-5" and first["fallbacks"] == "default"
    assert first["betas"] == ["server-side-fallback-2026-07-01"] and first["output_config"] == {"effort": "medium"}
    assert first["tools"][0]["user_location"]["city"] == "Katowice"
    assert fake.requests[1]["messages"][1]["role"] == "assistant"  # wznowienie: ta sama tura, bez nowego pytania
    assert client.usage() == {"anthropic:claude": 1, "anthropic": 1} and client.cost_usd == pytest.approx(0.08)


def test_ask_refusal_and_budget():
    client = cm.ClaudeClient("sk-test", client=FakeAnthropic([{**MESSAGE, "stop_reason": "refusal"}]), budget=1)
    with pytest.raises(cm.ClaudeError, match="odmówił"):
        client.ask("x")
    with pytest.raises(cm.ClaudeUnavailable, match="limit"):
        client.ask("y")


class FakeStore:
    def __init__(self):
        self.saved = []

    def top_cities(self, n):
        return [{"id": "c1", "name": "Katowice"}, {"id": "c2", "name": "Kraków"}][:n]

    def known_brands(self, city_id):
        return [("b-alfa", "Alfa Nieruchomości", ["alfa.pl"])]

    def fresh_measurement(self, key, max_age_days):
        return None

    def save_measurement(self, item, parsed, mentions, *, status, error):
        self.saved.append((item, parsed, mentions, status, error))


class FakeClaude:
    available = True
    cost_usd = 0.08

    def __init__(self):
        self.asked = []

    def ask(self, prompt, city=None):
        self.asked.append((prompt, city))
        return MESSAGE


def test_run_claude_saves_measurement_with_city():
    store, claude = FakeStore(), FakeClaude()
    report = run(store, None, cities=2, per_city=1, platforms=["claude"], claude_client=claude)
    assert report["done"] == 2 and [c for _, c in claude.asked] == ["Katowice", "Kraków"]
    item, parsed, mentions, status, error = store.saved[0]
    assert status == "done" and item.platform == "claude" and parsed.model == "claude-opus-5-5"
    assert mentions[0].brand_id == "b-alfa" and report["claude_cost_usd_estimate"] == 0.08


def test_run_claude_requires_key():
    with pytest.raises(ValueError, match="Anthropic"):
        run(FakeStore(), None, cities=1, per_city=1, platforms=["claude"])

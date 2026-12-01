from __future__ import annotations

import json

import httpx
import pytest

from katalog_worker.dataforseo import (
    Credentials, DataForSeoClient, DataForSeoError, DataForSeoUnavailable, chatgpt_task, load_credentials,
    parse_env_file,
)

CREDS = Credentials("konto@example.com", "tajne-haslo")


def client_with(handler, **kw) -> DataForSeoClient:
    http = httpx.Client(transport=httpx.MockTransport(handler))
    return DataForSeoClient(CREDS, http=http, sleep=lambda s: None, **kw)


def ok(tasks, cost=0.0) -> httpx.Response:
    return httpx.Response(200, json={"status_code": 20000, "status_message": "Ok.", "cost": cost, "tasks": tasks})


# ----------------------------------------------------------------------------- dane dostępowe

def test_parse_env_file_comments_quotes_export():
    text = "# konto\nexport DATAFORSEO_LOGIN = \"a@b.pl\"\nDATAFORSEO_PASSWORD='x=y'\n\nzle\n"
    assert parse_env_file(text) == {"DATAFORSEO_LOGIN": "a@b.pl", "DATAFORSEO_PASSWORD": "x=y"}


def test_load_credentials_env_first_then_file(tmp_path):
    f = tmp_path / "dfs.env"
    f.write_text("DATAFORSEO_LOGIN=plik@b.pl\nDATAFORSEO_PASSWORD=p2\n", encoding="utf-8")
    env = {"DATAFORSEO_LOGIN": "env@b.pl", "DATAFORSEO_PASSWORD": "p1", "DATAFORSEO_ENV_FILE": str(f)}
    assert load_credentials(env) == Credentials("env@b.pl", "p1")
    assert load_credentials({"DATAFORSEO_ENV_FILE": str(f)}) == Credentials("plik@b.pl", "p2")
    assert load_credentials({}, files=[str(tmp_path / "brak.env"), str(f)]) == Credentials("plik@b.pl", "p2")
    assert load_credentials({}, files=[str(tmp_path / "brak.env")]) is None


def test_password_never_in_repr():
    assert "tajne-haslo" not in repr(CREDS) and "tajne-haslo" not in str(CREDS)


def test_chatgpt_task_defaults_and_encoding():
    task = chatgpt_task("  rabat 10% + darmowa wycena  ", tag="k" * 300)
    assert task["keyword"] == "rabat 10%25 %2B darmowa wycena"
    assert task["location_code"] == 2616 and task["language_code"] == "pl" and task["force_web_search"] is True
    assert len(task["tag"]) == 255
    assert len(chatgpt_task("x" * 5000)["keyword"]) == 2000


# ----------------------------------------------------------------------------- klient

def test_user_data_uses_basic_auth_and_returns_money():
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["auth"] = request.headers["authorization"]
        seen["path"] = request.url.path
        return ok([{"status_code": 20000, "result": [{"login": "konto@example.com", "money": {"balance": 1.0, "total": 1.0}}]}])

    user = client_with(handler).user_data()
    assert user["money"]["balance"] == 1.0
    assert seen["path"] == "/v3/appendix/user_data" and seen["auth"].startswith("Basic ")


def test_bad_credentials_disable_client():
    c = client_with(lambda r: httpx.Response(401, json={"status_code": 40100, "status_message": "Unauthorized"}))
    with pytest.raises(DataForSeoUnavailable, match="login albo hasło"):
        c.user_data()
    assert not c.available
    with pytest.raises(DataForSeoUnavailable):
        c.post_tasks([chatgpt_task("x")])


def test_no_funds_code_disables_client():
    c = client_with(lambda r: httpx.Response(200, json={"status_code": 40200, "status_message": "Payment Required.",
                                                         "tasks": []}))
    with pytest.raises(DataForSeoUnavailable, match="brak środków"):
        c.post_tasks([chatgpt_task("x")])
    assert c.disabled and "tajne-haslo" not in c.disabled


def test_post_tasks_counts_and_budget():
    bodies = []

    def handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content)
        bodies.append((request.url.path, body))
        return ok([{"id": f"id{n}", "status_code": 20100, "cost": 0.0012} for n, _ in enumerate(body)], cost=0.0012 * len(body))

    c = client_with(handler, budget=3)
    posted = c.post_tasks([chatgpt_task("a"), chatgpt_task("b")])
    assert [t["id"] for t in posted] == ["id0", "id1"]
    assert bodies[0][0] == "/v3/ai_optimization/chat_gpt/llm_scraper/task_post" and bodies[0][1][0]["keyword"] == "a"
    assert c.usage() == {"dataforseo:chatgpt": 2, "dataforseo": 2} and round(c.cost_usd, 4) == 0.0024
    with pytest.raises(DataForSeoUnavailable, match="limit"):
        c.post_tasks([chatgpt_task("c"), chatgpt_task("d")])  # 2 + 2 > 3
    with pytest.raises(ValueError):
        client_with(handler).post_tasks([chatgpt_task("x")] * 101)


def test_get_task_pending_then_done_and_wait_for():
    state = {"n": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        state["n"] += 1
        if request.url.path.endswith("/a") and state["n"] == 1:
            return ok([{"id": "a", "status_code": 40602, "status_message": "Task In Queue."}])
        if request.url.path.endswith("/b"):
            return ok([{"id": "b", "status_code": 40501, "status_message": "Invalid Field."}])
        return ok([{"id": "a", "status_code": 20000, "cost": 0, "result": [{"markdown": "Odpowiedź"}]}])

    c = client_with(handler)
    assert c.get_task("a") is None  # w kolejce
    ticks = iter(range(0, 10_000, 10))
    done = c.wait_for(["a", "b"], timeout_s=100, poll_s=1, clock=lambda: next(ticks))
    assert done["a"]["result"][0]["markdown"] == "Odpowiedź"
    assert isinstance(done["b"], DataForSeoError) and not isinstance(done["b"], DataForSeoUnavailable)


def test_wait_for_timeout_leaves_pending_out():
    c = client_with(lambda r: ok([{"id": "a", "status_code": 40602, "status_message": "Task In Queue."}]))
    ticks = iter([0, 50, 120, 200])
    assert c.wait_for(["a"], timeout_s=100, poll_s=1, clock=lambda: next(ticks)) == {}


def test_live_retries_server_error_then_counts_cost():
    calls = {"n": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        if calls["n"] == 1:
            return httpx.Response(503, text="busy")
        assert request.url.path == "/v3/ai_optimization/chat_gpt/llm_scraper/live/advanced"
        return ok([{"id": "l1", "status_code": 20000, "cost": 0.004, "result": [{"markdown": "x", "model": "gpt-4o"}]}])

    c = client_with(handler)
    task = c.live(chatgpt_task("pytanie"))
    assert task["id"] == "l1" and calls["n"] == 2 and c.usage()["dataforseo"] == 1 and c.cost_usd == 0.004


def test_missing_credentials_rejected():
    with pytest.raises(DataForSeoError):
        DataForSeoClient(Credentials("", ""))

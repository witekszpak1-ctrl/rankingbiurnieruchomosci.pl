"""LiteScrape: klient (klucz, licznik, wyłączenie), Mapy z opiniami, wyszukiwarka z kolejnymi stronami i pobieranie
stron z zapasem na własny fetcher. Odpowiedzi w kształcie ze specyfikacji OpenAPI LiteScrape."""

import httpx
import pytest

from katalog_worker.fetch import FetchResult
from katalog_worker.google_maps import fetch_place
from katalog_worker.litescrape import (
    LiteScrapeClient, LiteScrapeError, LiteScrapeFetcher, LiteScrapeUnavailable, config_from_value, robots_token, worth_paying,
)
from katalog_worker.search import FallbackSearch, LiteScrapeSearch, SearchError, make_provider
from katalog_worker.search.base import SearchResult

KEY = "ls_test_key_123456"


def client_for(handler, **kw) -> LiteScrapeClient:
    return LiteScrapeClient(KEY, http=httpx.Client(transport=httpx.MockTransport(handler)), sleep=lambda s: None, **kw)


def test_config_from_panel_has_priority_and_sane_bounds():
    cfg = config_from_value({"apiKey": " abc ", "searchResults": 25, "useFetch": False}, "env")
    assert (cfg.api_key, cfg.search_results, cfg.search_pages, cfg.use_fetch, cfg.use_maps) == ("abc", 25, 3, False, True)
    assert config_from_value({}, "env").api_key == "env"
    assert config_from_value(None, None).api_key is None
    assert config_from_value({"searchResults": 5000}).search_results == 300
    assert config_from_value({"searchResults": "x"}).search_pages == 3


def test_client_sends_bearer_counts_only_successes_and_never_leaks_key():
    seen = []

    def handler(request):
        seen.append(request)
        if "fail" in str(request.url):
            return httpx.Response(503, json={"error_code": "service_unavailable"})
        return httpx.Response(200, json={"local_results": []})

    client = client_for(handler)
    client.maps_search("Alfa biuro nieruchomości Gdynia")
    with pytest.raises(LiteScrapeError) as err:
        client.maps_search("fail")
    assert KEY not in str(err.value)
    assert seen[0].headers["Authorization"] == f"Bearer {KEY}"
    assert KEY not in str(seen[0].url)
    assert client.calls["maps"] == 1 and client.usage() == {"litescrape:maps": 1, "litescrape": 1}


def test_bad_key_or_no_balance_disables_client_for_the_run():
    calls = []

    def handler(request):
        calls.append(1)
        return httpx.Response(402, json={"error_code": "allowance_exhausted"})

    client = client_for(handler)
    with pytest.raises(LiteScrapeUnavailable):
        client.search("biuro nieruchomości Gdynia")
    assert not client.available and "salda" in client.disabled
    with pytest.raises(LiteScrapeUnavailable):
        client.search("biuro nieruchomości Sopot")
    assert len(calls) == 1


def test_monthly_budget_stops_before_sending():
    client = client_for(lambda r: httpx.Response(200, json={}), budget=1)
    client.maps_search("a")
    with pytest.raises(LiteScrapeUnavailable):
        client.maps_search("b")
    assert client.total == 1


def maps_handler(reviews_status=200):
    def handler(request):
        path = request.url.path
        if path == "/api/google/maps":
            assert request.url.params["type"] == "search" and request.url.params["hl"] == "pl"
            return httpx.Response(200, json={"local_results": [
                {"title": "Inna firma", "place_id": "other", "website": "https://inna.pl/", "rating": 3.1, "reviews": 4},
                {"title": "Przykład Nieruchomości", "place_id": "ours", "website": "https://www.przyklad.pl/kontakt",
                 "rating": 4.7, "reviews": 31},
            ]})
        assert path == "/api/google/reviews" and request.url.params["place_id"] == "ours"
        assert request.url.params["num"] == "50"
        if reviews_status != 200:
            return httpx.Response(reviews_status, json={"error_code": "service_unavailable"})
        return httpx.Response(200, json={"place_info": {"rating": 4.7, "reviews": 31}, "reviews": [
            {"rating": 5, "snippet": "Bardzo pomocni (tłum.)", "extracted_snippet": {"original": "Bardzo pomocni."},
             "user": {"name": "Anna K."}, "date": "miesiąc temu", "iso_date": "2026-10-20T10:00:00Z",
             "response": {"snippet": "Dziękujemy!", "iso_date": "2026-10-21T08:00:00Z"}},
            {"rating": 4, "snippet": None, "user": {"name": "Bez treści"}},
            {"rating": 9, "snippet": "Zła ocena"},
        ]})
    return handler


def test_place_matched_by_domain_with_full_reviews_and_owner_reply():
    client = client_for(maps_handler())
    result = fetch_place(client, "Przykład Nieruchomości", "Wrocław", "https://przyklad.pl/", lambda n: False)
    assert (result.place_id, result.rating, result.rating_count, result.status) == ("ours", 4.7, 31, "ok")
    assert "query_place_id=ours" in result.maps_url
    assert result.reviews == [{
        "author": "Anna K.", "rating": 5, "text": "Bardzo pomocni.", "relative_time": "miesiąc temu",
        "published_at": "2026-10-20T10:00:00Z", "reply": "Dziękujemy!", "reply_at": "2026-10-21T08:00:00Z",
    }]
    assert client.usage() == {"litescrape:maps": 1, "litescrape:reviews": 1, "litescrape": 2}


def test_place_not_found_and_rating_kept_when_reviews_fail():
    client = client_for(lambda r: httpx.Response(200, json={"local_results": [
        {"title": "Zupełnie inna", "place_id": "x", "website": "https://inna.pl/"}]}))
    assert fetch_place(client, "Przykład", "Wrocław", "https://przyklad.pl/", lambda n: False).status == "not_found"
    partial = fetch_place(client_for(maps_handler(503)), "Przykład", "Wrocław", "https://przyklad.pl/", lambda n: False)
    assert partial.status == "ok" and partial.rating == 4.7 and partial.reviews == []


def test_search_pages_use_token_then_stop_when_google_has_no_more():
    requests = []

    def handler(request):
        params = dict(request.url.params)
        requests.append(params)
        if "page_token" in params:
            assert set(params) == {"page_token", "timeout"}
            return httpx.Response(200, json={"organic_results": [{"link": "https://b.pl/", "title": "B"}],
                                             "pagination": {}})
        assert params["num"] == "10" and params["gl"] == "pl" and params["resolve_all_links"] == "false"
        return httpx.Response(200, json={"organic_results": [{"link": "https://a.pl/", "title": "A"}, {"link": "x"},
                                                             {"link": "https://www.google.com/goto?url=abc"},
                                                             {"link": "https://www.google.com/goto?url=def",
                                                              "displayed_link": "https://www.pbon.pl › Biura"}],
                                         "pagination": {"next_page_token": "tok2", "next": "..."}})

    provider = LiteScrapeSearch(client_for(handler))
    first = provider.search("biuro nieruchomości Gdynia")
    second = provider.search("biuro nieruchomości Gdynia (strona 2)")
    third = provider.search("biuro nieruchomości Gdynia (strona 3)")
    assert [r.url for r in first] == ["https://a.pl/", "https://www.pbon.pl/"] and first[0].rank == 1
    assert [(r.url, r.rank) for r in second] == [("https://b.pl/", 11)]
    assert third == [] and provider.skipped and len(requests) == 2


def test_auto_provider_falls_back_to_serper_after_litescrape_error():
    class Backup:
        name, cost_per_query_usd = "serper", 0.001

        def search(self, query, **kw):
            return [SearchResult("https://z.pl/", "Z", "", 1)]

    dead = LiteScrapeSearch(client_for(lambda r: httpx.Response(401, json={"error_code": "invalid_key"})))
    provider = FallbackSearch(dead, Backup())
    assert provider.name == "litescrape"
    assert [r.url for r in provider.search("q")] == ["https://z.pl/"]
    assert provider.name == "serper" and provider.switched
    with pytest.raises(SearchError):
        make_provider("litescrape", litescrape=None)


class OwnFetcher:
    def __init__(self, errors=None):
        self.urls = []
        self.errors = errors or {}

    def _wait(self, host):
        pass

    def clone(self):
        return self

    def fetch(self, url):
        self.urls.append(url)
        error = next((e for part, e in self.errors.items() if part in url), None)
        if error:
            return FetchResult(url, url, None, "", "", 0, True, error=error)
        return FetchResult(url, url, 200, "text/html", "<html>own</html>", 16, True)


def test_fetcher_pays_only_when_own_fetch_is_blocked():
    def handler(request):
        import json

        assert request.method == "POST"
        params = json.loads(request.content)
        assert params["respond_with"] == "html" and params["robots_txt"] == "KatalogBot"
        assert params["user_agent"].startswith("KatalogBot/") and params["assert_status_code"] == 200
        if "broken" in params["url"]:
            return httpx.Response(503, json={"error_code": "service_unavailable"})
        return httpx.Response(200, json={"url": "https://www.blokada.pl/", "html": "<html><body>" + "x" * 60 + "</body></html>"})

    own = OwnFetcher({"blokada": "http_403", "broken": "network:ConnectError", "brak": "http_404"})
    client = client_for(handler)
    fetcher = LiteScrapeFetcher(client, own, "KatalogBot/0.1 (+https://rankingbiurnieruchomosci.pl/bot)")
    free = fetcher.fetch("https://przyklad.pl/")
    assert free.ok and free.via == "httpx" and client.total == 0
    assert fetcher.fetch("https://brak.pl/").error == "http_404" and client.total == 0
    paid = fetcher.fetch("https://blokada.pl/")
    assert paid.ok and paid.via == "litescrape" and paid.final_url == "https://www.blokada.pl/"
    assert fetcher.fetch("https://broken.pl/").error == "network:ConnectError"
    assert robots_token("") == "KatalogBot"


def test_blocked_robots_is_worth_paying_but_dead_site_and_disallow_are_not():
    def unreachable(detail):
        return FetchResult("u", "u", None, "", "", 0, False, "robots_unreachable", detail)

    assert worth_paying(unreachable("ConnectTimeout: timed out"))
    assert worth_paying(unreachable("ConnectError: [Errno 111] Connection refused"))
    assert worth_paying(unreachable("http_503"))
    assert not worth_paying(unreachable("ConnectError: [Errno -2] Name or service not known"))
    assert not worth_paying(unreachable("ConnectError: [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed"))
    assert not worth_paying(FetchResult("u", "u", None, "", "", 0, False, "robots"))


def test_exact_place_from_place_results_is_used():
    def handler(request):
        if request.url.path == "/api/google/maps":
            return httpx.Response(200, json={"place_results": {"title": "LDK Nieruchomości", "place_id": "ldk",
                                                               "website": "https://ldknieruchomosci.pl/", "rating": 4.9,
                                                               "reviews": 0}})
        raise AssertionError("bez opinii nie ma drugiego zapytania")

    result = fetch_place(client_for(handler), "LDK Nieruchomości", "Gdynia", "https://ldknieruchomosci.pl/", lambda n: False)
    assert (result.status, result.place_id, result.rating) == ("ok", "ldk", 4.9)


def test_prefetch_runs_phrases_in_parallel_and_serves_from_memory():
    import threading

    from katalog_worker.search import PrefetchSearch

    seen, lock = [], threading.Lock()

    def handler(request):
        params = dict(request.url.params)
        with lock:
            seen.append(params.get("q") or params.get("page_token"))
        if "page_token" in params:
            return httpx.Response(200, json={"organic_results": [{"link": f"https://{params['page_token']}.pl/"}], "pagination": {}})
        tok = params["q"].split()[-1].lower()
        return httpx.Response(200, json={"organic_results": [{"link": f"https://{tok}1.pl/"}],
                                         "pagination": {"next_page_token": f"{tok}2", "next": "x"}})

    provider = PrefetchSearch(FallbackSearch(LiteScrapeSearch(client_for(handler)), None), workers=4)
    queries = [f"biuro {c}{s}" for c in ("Gdynia", "Sopot") for s in ("", " (strona 2)", " (strona 3)")]
    provider.prefetch(queries)
    assert len(seen) == 4  # dwie frazy po dwie strony, trzecich stron Google nie ma
    calls = len(seen)
    assert [r.url for r in provider.search("biuro Sopot (strona 2)")] == ["https://sopot2.pl/"]
    assert provider.search("biuro Gdynia (strona 3)") == [] and provider.skipped
    assert len(seen) == calls


def test_single_failed_query_is_skipped_not_fatal():
    calls = []

    def handler(request):
        calls.append(1)
        return httpx.Response(503, json={"error_code": "service_unavailable"})

    provider = LiteScrapeSearch(client_for(handler, max_retries=0))
    assert provider.search("biuro nieruchomości Gdynia") == []
    assert provider.search("biuro nieruchomości Gdynia (strona 2)") == [] and provider.skipped
    assert provider.query_errors == 1 and len(calls) == 1


# ----------------------------------------------------------------------------- bezpiecznik (awaria 503 z 28.11.2026)

def _always_503(request):
    return httpx.Response(503, json={"error_code": "unavailable"})


def test_breaker_trips_after_series_of_5xx_and_success_resets_counter():
    ok = {"on": False}

    def handler(request):
        return httpx.Response(200, json={"organic_results": []}) if ok["on"] else httpx.Response(503)

    client = client_for(handler, breaker_threshold=5)
    for _ in range(4):
        with pytest.raises(LiteScrapeError) as err:
            client.search("q")
        assert not isinstance(err.value, LiteScrapeUnavailable)
    assert client.available
    ok["on"] = True
    client.search("q")  # udane zapytanie zeruje licznik serii
    ok["on"] = False
    for _ in range(4):
        with pytest.raises(LiteScrapeError):
            client.search("q")
    assert client.available
    with pytest.raises(LiteScrapeUnavailable):
        client.search("q")  # piąty błąd z rzędu
    assert not client.available and client.disabled == "LiteScrape niedostępny (seria błędów 5xx)"
    with pytest.raises(LiteScrapeUnavailable):
        client.search("q")


def test_breaker_counts_network_errors_but_not_4xx():
    def boom(request):
        raise httpx.ConnectError("x")

    client = client_for(boom, breaker_threshold=2)
    with pytest.raises(LiteScrapeError):
        client.search("q")
    with pytest.raises(LiteScrapeUnavailable):
        client.search("q")
    client4 = client_for(lambda r: httpx.Response(404), breaker_threshold=2)
    for _ in range(5):
        with pytest.raises(LiteScrapeError):
            client4.search("q")
    assert client4.available


def test_breaker_is_thread_safe():
    from concurrent.futures import ThreadPoolExecutor

    client = client_for(_always_503, breaker_threshold=5)

    def call(_):
        try:
            client.search("q")
        except LiteScrapeError:
            pass

    with ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(call, range(40)))
    assert client.disabled and client.failures["search"] >= 5


class BackupSerper:
    name, cost_per_query_usd = "serper", 0.001

    def search(self, query, **kw):
        return [SearchResult("https://z.pl/", "Z", "", 1)]


def test_auto_provider_falls_back_to_serper_after_503_series():
    from katalog_worker.search import PrefetchSearch

    client = client_for(_always_503, breaker_threshold=3)
    queries = ["biuro nieruchomości Gdynia", "biuro nieruchomości Gdynia (strona 2)", "agencja Gdynia",
               "pośrednik Gdynia", "biuro Gdynia"]
    provider = PrefetchSearch(FallbackSearch(LiteScrapeSearch(client), BackupSerper()), workers=1)
    provider.prefetch(queries)
    assert provider.switched and provider.name == "serper"
    # zapytania, które padły przed wyłączeniem klienta, są powtarzane na Serperze, a nie liczone jako 0 wyników
    for query in queries:
        assert [r.url for r in provider.search(query)] == ["https://z.pl/"]
        assert query not in provider.failed_queries


def test_page_that_litescrape_cannot_open_does_not_switch_it_off():
    """503 po kilkudziesięciu sekundach: LiteScrape nie otworzył tej jednej strony (30.11.2026, ok. 46 s)."""
    now, wait = [0.0], {"s": 46.0}

    def handler(request):
        now[0] += wait["s"]
        return httpx.Response(503, json={"error_code": "service_unavailable"})

    client = client_for(handler, breaker_threshold=2, clock=lambda: now[0])
    for _ in range(5):
        with pytest.raises(LiteScrapeError):
            client.fetch("https://zablokowana.pl/")
    assert client.available and client.failures["fetch"] == 5
    wait["s"] = 0.5  # szybkie 503 to awaria usługi
    with pytest.raises(LiteScrapeError):
        client.fetch("https://zablokowana.pl/")
    with pytest.raises(LiteScrapeUnavailable):
        client.fetch("https://zablokowana.pl/")

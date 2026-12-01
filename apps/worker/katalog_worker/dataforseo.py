"""Klient DataForSEO (https://dataforseo.com): odpowiedzi ChatGPT z prawdziwego interfejsu (LLM Scraper) do pomiarów GEO.

Konto założył właściciel 1.12.2026. Dane dostępowe to login (e-mail konta) i hasło API z zakładki "API Access" w panelu
DataForSEO. Robot czyta je ze zmiennych DATAFORSEO_LOGIN i DATAFORSEO_PASSWORD, a gdy ich nie ma, z pliku KEY=VALUE
(DATAFORSEO_ENV_FILE, domyślnie /data/dataforseo.env na serwerze i ~/.dataforseo.env lokalnie). Hasło nigdy nie trafia
do logów ani komunikatów.

Kontrakt z dokumentacji (docs.dataforseo.com, stan z 1.12.2026):
- adres https://api.dataforseo.com/v3, HTTP Basic (login:hasło), treść JSON,
- POST /ai_optimization/chat_gpt/llm_scraper/task_post: tablica do 100 zadań (keyword do 2000 znaków, location_code,
  language_code, force_web_search), kolejka standardowa do 45 minut, 0,0012 USD za wynik,
- GET /ai_optimization/chat_gpt/llm_scraper/task_get/advanced/<id>: wynik (bez opłaty, przez 30 dni),
- POST /ai_optimization/chat_gpt/llm_scraper/live/advanced: jedno zadanie od ręki (do 120 s), 0,004 USD,
- result[0]: markdown (cała odpowiedź), sources[] (url, domain, title), brand_entities[], items[] (m.in.
  chat_gpt_local_businesses), model,
- GET /appendix/user_data: saldo konta (money.balance), bez opłaty,
- status_code 20000 = gotowe, 20100 = zadanie przyjęte, 40601/40602 = jeszcze w kolejce, inne 4xxxx/5xxxx = błąd.
Zły login albo hasło (HTTP 401 albo kod 401xx) i brak środków (HTTP 402 albo kod 402xx) wyłączają klienta do końca
przebiegu, tak jak w kliencie LiteScrape.
"""

from __future__ import annotations

import os
import threading
import time
from collections import Counter
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass
from pathlib import Path

import httpx

from .envfile import parse_env_file

__all__ = ["parse_env_file"]  # używane też przez testy i claude_measure

BASE_URL = "https://api.dataforseo.com/v3"
LOCATION_POLAND = 2616
LANGUAGE = "pl"
MAX_TASKS_PER_POST = 100
KEYWORD_MAX = 2000
COST_STANDARD_USD = 0.0012
COST_LIVE_USD = 0.004
PENDING_CODES = {20100, 40601, 40602}
RETRY_STATUSES = {429, 500, 502, 503, 504}
DEFAULT_ENV_FILES = ("/data/dataforseo.env", "~/.dataforseo.env")
ENGINES = {"chatgpt": "chat_gpt", "gemini": "gemini"}  # nasza platforma -> segment adresu LLM Scrapera


class DataForSeoError(RuntimeError):
    """Błąd zapytania do DataForSEO. Komunikat nigdy nie zawiera hasła."""

    def __init__(self, message: str, status: int | None = None, code: int | None = None) -> None:
        super().__init__(message)
        self.status = status
        self.code = code


class DataForSeoUnavailable(DataForSeoError):
    """Klient wyłączony do końca przebiegu (złe dane dostępowe, brak środków, limit z panelu)."""


@dataclass(frozen=True)
class Credentials:
    login: str
    password: str

    def __repr__(self) -> str:  # hasło nie trafia do logów nawet przy wypisaniu obiektu
        return f"Credentials(login={self.login!r}, password=***)"


def load_credentials(environ: Mapping[str, str] | None = None, files: Iterable[str] | None = None) -> Credentials | None:
    """Dane dostępowe: najpierw zmienne środowiska, potem pierwszy istniejący plik. None = brak konfiguracji."""
    env = os.environ if environ is None else environ
    login, password = (env.get("DATAFORSEO_LOGIN") or "").strip(), (env.get("DATAFORSEO_PASSWORD") or "").strip()
    if login and password:
        return Credentials(login, password)
    candidates = [env["DATAFORSEO_ENV_FILE"]] if env.get("DATAFORSEO_ENV_FILE") else list(files or DEFAULT_ENV_FILES)
    for raw in candidates:
        path = Path(raw).expanduser()
        try:
            values = parse_env_file(path.read_text(encoding="utf-8"))
        except OSError:
            continue
        login, password = values.get("DATAFORSEO_LOGIN", "").strip(), values.get("DATAFORSEO_PASSWORD", "").strip()
        if login and password:
            return Credentials(login, password)
    return None


def chatgpt_task(keyword: str, *, location_code: int = LOCATION_POLAND, language_code: str = LANGUAGE,
                 force_web_search: bool = True, tag: str | None = None) -> dict:
    """Jedno zadanie LLM Scrapera. Pytanie przycięte do limitu; % i + zakodowane zgodnie z dokumentacją."""
    text = keyword.strip()[:KEYWORD_MAX].replace("%", "%25").replace("+", "%2B")
    task = {"keyword": text, "location_code": location_code, "language_code": language_code,
            "force_web_search": force_web_search}
    if tag:
        task["tag"] = tag[:255]
    return task


def first_result(task: dict | None) -> dict:
    """Pierwszy element result[] zadania albo pusty słownik."""
    result = (task or {}).get("result")
    return result[0] if isinstance(result, list) and result and isinstance(result[0], dict) else {}


class DataForSeoClient:
    """Wspólny dla wątków klient z licznikiem zadań i kosztów według rodzaju (chatgpt, gemini)."""

    def __init__(
        self,
        credentials: Credentials,
        *,
        http: httpx.Client | None = None,
        base_url: str = BASE_URL,
        budget: int | None = None,
        max_retries: int = 2,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        if not credentials or not credentials.login or not credentials.password:
            raise DataForSeoError("Brak danych dostępowych DataForSEO.")
        self._auth = (credentials.login, credentials.password)
        self._http = http or httpx.Client(timeout=150.0)
        self._base = base_url.rstrip("/")
        self._budget = budget
        self._max_retries = max_retries
        self._sleep = sleep
        self._lock = threading.Lock()
        self.calls: Counter = Counter()  # rodzaj -> przyjęte płatne zadania
        self.cost_usd = 0.0
        self.disabled: str | None = None

    @property
    def total(self) -> int:
        return sum(self.calls.values())

    @property
    def available(self) -> bool:
        return self.disabled is None and (self._budget is None or self.total < self._budget)

    def usage(self) -> dict[str, int]:
        """Zużycie do licznika miesiąca (settings.api_usage): suma i podział na rodzaje."""
        out = {f"dataforseo:{kind}": n for kind, n in self.calls.items() if n}
        if out:
            out["dataforseo"] = self.total
        return out

    def _disable(self, reason: str) -> DataForSeoUnavailable:
        with self._lock:
            if self.disabled is None:
                self.disabled = reason
        return DataForSeoUnavailable(self.disabled or reason)

    def _request(self, method: str, path: str, body: list | None = None, *, timeout: float = 150.0) -> dict:
        retries = self._max_retries
        for attempt in range(retries + 1):
            try:
                response = self._http.request(method, self._base + path, json=body, auth=self._auth, timeout=timeout,
                                              headers={"Accept": "application/json"})
            except httpx.HTTPError as exc:
                if attempt < retries:
                    self._sleep(2.0**attempt)
                    continue
                raise DataForSeoError(f"DataForSEO: błąd sieci ({type(exc).__name__})") from None
            status = response.status_code
            if status == 401:
                raise self._disable("DataForSEO odrzucił login albo hasło API (sprawdź dane z zakładki API Access)")
            if status == 402:
                raise self._disable("brak środków na koncie DataForSEO")
            if status in RETRY_STATUSES and attempt < retries:
                self._sleep(2.0**attempt)
                continue
            try:
                data = response.json()
            except ValueError:
                raise DataForSeoError(f"DataForSEO: odpowiedź nie jest JSON (HTTP {status})", status) from None
            if not isinstance(data, dict):
                raise DataForSeoError(f"DataForSEO: nieoczekiwana odpowiedź (HTTP {status})", status)
            code = data.get("status_code")
            if isinstance(code, int) and code >= 40000:
                self._raise_for_code(code, str(data.get("status_message") or ""), status)
            if status != 200:
                raise DataForSeoError(f"DataForSEO: HTTP {status}", status)
            return data
        raise DataForSeoError("DataForSEO: brak odpowiedzi")  # pragma: no cover

    def _raise_for_code(self, code: int, message: str, status: int | None = None) -> None:
        text = message[:160]
        if 40100 <= code < 40200:
            raise self._disable(f"DataForSEO: konto lub dostęp ({code} {text})".strip())
        if 40200 <= code < 40300:
            raise self._disable(f"DataForSEO: brak środków ({code} {text})".strip())
        raise DataForSeoError(f"DataForSEO: {code} {text}".strip(), status, code)

    def _check_budget(self, count: int) -> None:
        with self._lock:
            if self.disabled:
                raise DataForSeoUnavailable(self.disabled)
            if self._budget is not None and self.total + count > self._budget:
                self.disabled = "osiągnięty limit zapytań DataForSEO z panelu"
                raise DataForSeoUnavailable(self.disabled)

    def _count(self, kind: str, tasks: Iterable[dict]) -> None:
        with self._lock:
            for t in tasks:
                self.calls[kind] += 1
                cost = t.get("cost")
                if isinstance(cost, (int, float)):
                    self.cost_usd += float(cost)

    def labs(self, path: str, body: dict) -> dict:
        """Jedno płatne zadanie DataForSEO Labs (live). Zwraca pierwszy wynik, koszt dolicza do licznika."""
        self._check_budget(1)
        data = self._request("POST", path, [body])
        task = (data.get("tasks") or [None])[0]
        if not isinstance(task, dict):
            raise DataForSeoError("DataForSEO: brak zadania w odpowiedzi")
        self._count("labs", [task])
        code = task.get("status_code")
        if code != 20000:
            self._raise_for_code(int(code or 0), str(task.get("status_message") or ""))
        return first_result(task)

    # ------------------------------------------------------------------ bez opłat

    def user_data(self) -> dict:
        """Dane konta: login, saldo (money.balance) i limity. Bez opłaty."""
        return first_result((self._request("GET", "/appendix/user_data").get("tasks") or [{}])[0])

    def languages(self, engine: str = "chatgpt") -> list[dict]:
        """Języki obsługiwane przez LLM Scraper danej platformy. Bez opłaty."""
        data = self._request("GET", f"/ai_optimization/{ENGINES[engine]}/llm_scraper/languages")
        result = ((data.get("tasks") or [{}])[0] or {}).get("result")
        return [r for r in result if isinstance(r, dict)] if isinstance(result, list) else []

    # ------------------------------------------------------------------ płatne

    def post_tasks(self, tasks: list[dict], engine: str = "chatgpt") -> list[dict]:
        """Kolejka standardowa: przyjęte zadania (id, status_code, cost, tag). Najwyżej 100 na jedno zapytanie."""
        if not tasks:
            return []
        if len(tasks) > MAX_TASKS_PER_POST:
            raise ValueError(f"Najwyżej {MAX_TASKS_PER_POST} zadań na jedno zapytanie.")
        self._check_budget(len(tasks))
        data = self._request("POST", f"/ai_optimization/{ENGINES[engine]}/llm_scraper/task_post", tasks)
        out = [t for t in data.get("tasks") or [] if isinstance(t, dict)]
        self._count(engine, [t for t in out if t.get("status_code") in PENDING_CODES or t.get("status_code") == 20000])
        return out

    def get_task(self, task_id: str, engine: str = "chatgpt") -> dict | None:
        """Wynik zadania z kolejki standardowej. None = jeszcze w kolejce. Bez opłaty."""
        data = self._request("GET", f"/ai_optimization/{ENGINES[engine]}/llm_scraper/task_get/advanced/{task_id}")
        task = (data.get("tasks") or [None])[0]
        if not isinstance(task, dict):
            raise DataForSeoError("DataForSEO: brak zadania w odpowiedzi")
        code = task.get("status_code")
        if code in PENDING_CODES:
            return None
        if isinstance(code, int) and code >= 40000:
            self._raise_for_code(code, str(task.get("status_message") or ""))
        return task

    def live(self, task: dict, engine: str = "chatgpt") -> dict:
        """Jedno zadanie od ręki (drożej, do 120 s). Zwraca zadanie z wynikiem."""
        self._check_budget(1)
        data = self._request("POST", f"/ai_optimization/{ENGINES[engine]}/llm_scraper/live/advanced", [task])
        out = (data.get("tasks") or [None])[0]
        if not isinstance(out, dict):
            raise DataForSeoError("DataForSEO: brak zadania w odpowiedzi")
        code = out.get("status_code")
        if isinstance(code, int) and code >= 40000:
            self._raise_for_code(code, str(out.get("status_message") or ""))
        self._count(engine, [out])
        return out

    def wait_for(self, task_ids: list[str], engine: str = "chatgpt", *, timeout_s: float = 3000.0,
                 poll_s: float = 30.0, clock: Callable[[], float] = time.monotonic) -> dict[str, dict | DataForSeoError]:
        """Czeka na zadania z kolejki (domyślnie do 50 minut). Wynik: id -> zadanie albo błąd; brak id = nie zdążyło."""
        pending = list(dict.fromkeys(task_ids))
        done: dict[str, dict | DataForSeoError] = {}
        deadline = clock() + timeout_s
        while pending:
            still = []
            for task_id in pending:
                try:
                    task = self.get_task(task_id, engine)
                except DataForSeoUnavailable:
                    raise
                except DataForSeoError as exc:
                    done[task_id] = exc
                    continue
                if task is None:
                    still.append(task_id)
                else:
                    done[task_id] = task
            pending = still
            if not pending or clock() >= deadline:
                break
            self._sleep(poll_s)
        return done


def open_client(environ: Mapping[str, str] | None = None, budget: int | None = None) -> DataForSeoClient | None:
    creds = load_credentials(environ)
    return DataForSeoClient(creds, budget=budget) if creds else None

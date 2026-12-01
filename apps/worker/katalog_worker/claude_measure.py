"""Pomiar odpowiedzi Claude przez API Anthropic (konto właściciela, decyzja z 1.12.2026) do schematu geo.

Claude nie ma publicznego "interfejsu do zeskrobania" jak ChatGPT w DataForSEO, więc mierzymy odpowiedź modelu przez API
z narzędziem wyszukiwania w sieci (web_search, lokalizacja: Polska i miasto z pytania). W bazie to platforma "claude",
tryb "api". Model: claude-haiku-5-5 (wybór właściciela z 1.12.2026: najtańszy, mieści się w kredytach API), najwyżej
jedno wyszukiwanie na pytanie. Ten model nie ma zapasowego modelu przy odmowie; faktycznie użyty model trafia do
geo.measurements.model.

Klucz: zmienna ANTHROPIC_API_KEY, a gdy jej nie ma, plik KEY=VALUE (ANTHROPIC_ENV_FILE, domyślnie /data/anthropic.env
na serwerze i ~/.anthropic.env lokalnie). Klucz nigdy nie trafia do logów ani komunikatów.

Koszt jednej odpowiedzi to tokeny (Haiku 5.5: 0,10 USD za milion wejściowych, 0,50 USD za milion wyjściowych) plus
10 USD za 1000 wyszukiwań; szacunek liczy estimate_cost_usd z pola usage odpowiedzi.
"""

from __future__ import annotations

import os
import re
import threading
from collections import Counter
from collections.abc import Iterable, Mapping
from pathlib import Path

from .envfile import parse_env_file

MODEL = "claude-haiku-5-5"
EFFORT = "low"
MAX_TOKENS = 4000
MAX_SEARCHES = 1
MAX_CONTINUATIONS = 3  # wznowienia po pause_turn
DEFAULT_ENV_FILES = ("/data/anthropic.env", "~/.anthropic.env")
# USD za milion tokenów i za jedno wyszukiwanie (cennik z 1.12.2026)
# Pamięci podręcznej nie włączamy; stawki odczytu i zapisu (0,1x i 1,25x wejścia) są tu tylko dla szacunku.
PRICE_INPUT, PRICE_OUTPUT, PRICE_CACHE_READ, PRICE_CACHE_WRITE = 0.10, 0.50, 0.01, 0.125
PRICE_SEARCH = 0.01


class ClaudeError(RuntimeError):
    """Błąd pomiaru Claude. Komunikat nigdy nie zawiera klucza."""


class ClaudeUnavailable(ClaudeError):
    """Klient wyłączony do końca przebiegu (zły klucz, brak uprawnień albo środków, limit z panelu)."""


def load_api_key(environ: Mapping[str, str] | None = None, files: Iterable[str] | None = None) -> str | None:
    env = os.environ if environ is None else environ
    key = (env.get("ANTHROPIC_API_KEY") or "").strip()
    if key:
        return key
    candidates = [env["ANTHROPIC_ENV_FILE"]] if env.get("ANTHROPIC_ENV_FILE") else list(files or DEFAULT_ENV_FILES)
    for raw in candidates:
        try:
            values = parse_env_file(Path(raw).expanduser().read_text(encoding="utf-8"))
        except OSError:
            continue
        key = values.get("ANTHROPIC_API_KEY", "").strip()
        if key:
            return key
    return None


def web_search_tool(city: str | None) -> dict:
    location = {"type": "approximate", "country": "PL", "timezone": "Europe/Warsaw"}
    if city:
        location["city"] = city
    return {"type": "web_search_20250305", "name": "web_search", "max_uses": MAX_SEARCHES, "user_location": location}


def estimate_cost_usd(usage: Mapping | None) -> float | None:
    """Szacunkowy koszt odpowiedzi z pola usage (tokeny i wyszukiwania)."""
    if not isinstance(usage, Mapping):
        return None

    def n(key: str) -> int:
        value = usage.get(key)
        return int(value) if isinstance(value, (int, float)) else 0

    server = usage.get("server_tool_use") if isinstance(usage.get("server_tool_use"), Mapping) else {}
    searches = server.get("web_search_requests") if isinstance(server.get("web_search_requests"), (int, float)) else 0
    cost = (n("input_tokens") * PRICE_INPUT + n("output_tokens") * PRICE_OUTPUT
            + n("cache_read_input_tokens") * PRICE_CACHE_READ + n("cache_creation_input_tokens") * PRICE_CACHE_WRITE) / 1e6
    return round(cost + searches * PRICE_SEARCH, 6)


def _blocks(message: Mapping) -> list[Mapping]:
    return [b for b in message.get("content") or [] if isinstance(b, Mapping)]


def answer_and_citations(message: Mapping) -> tuple[str, list[tuple[str, str, str | None]]]:
    """Odpowiedź końcowa (teksty po ostatnim wyniku wyszukiwania, a bez wyszukiwania wszystkie teksty) i cytowane
    źródła z cytowań web_search_result_location w kolejności, bez powtórzeń."""
    from .geo_measure import domain_of

    blocks = _blocks(message)
    last_tool = max((i for i, b in enumerate(blocks) if str(b.get("type", "")).endswith("tool_result")
                     or b.get("type") == "server_tool_use"), default=-1)
    texts = [b for b in blocks[last_tool + 1:] if b.get("type") == "text"] or [b for b in blocks if b.get("type") == "text"]
    answer = "".join(str(b.get("text") or "") for b in texts).strip()
    answer = re.sub(r"\n{3,}", "\n\n", answer)
    citations: list[tuple[str, str, str | None]] = []
    seen: set[str] = set()
    for b in blocks:
        if b.get("type") != "text":
            continue
        for c in b.get("citations") or []:
            if not isinstance(c, Mapping):
                continue
            url = c.get("url")
            if isinstance(url, str) and url.startswith("http") and url not in seen:
                domain = domain_of(url)
                if domain:
                    seen.add(url)
                    title = c.get("title") if isinstance(c.get("title"), str) else None
                    citations.append((url, domain, title.strip()[:300] if title else None))
    return answer, citations


class ClaudeClient:
    """Pomiar jednym zapytaniem (z wznowieniem po pause_turn). Licznik zapytań i szacunkowych kosztów."""

    def __init__(self, api_key: str, *, budget: int | None = None, client=None) -> None:
        if not api_key:
            raise ClaudeError("Brak klucza API Anthropic.")
        if client is None:
            import anthropic

            client = anthropic.Anthropic(api_key=api_key, max_retries=2, timeout=600.0)
        self._client = client
        self._budget = budget
        self.calls: Counter = Counter()
        self.cost_usd = 0.0
        self.disabled: str | None = None
        self._lock = threading.Lock()  # pomiar pyta w kilku wątkach naraz

    @property
    def total(self) -> int:
        return sum(self.calls.values())

    @property
    def available(self) -> bool:
        return self.disabled is None and (self._budget is None or self.total < self._budget)

    def usage(self) -> dict[str, int]:
        return {"anthropic:claude": self.total, "anthropic": self.total} if self.total else {}

    def ask(self, prompt: str, city: str | None = None) -> dict:
        """Zwraca odpowiedź jako słownik (model_dump). Przy złym kluczu albo braku środków wyłącza klienta."""
        import anthropic

        if self.disabled:
            raise ClaudeUnavailable(self.disabled)
        if self._budget is not None and self.total >= self._budget:
            self.disabled = "osiągnięty limit zapytań Claude z panelu"
            raise ClaudeUnavailable(self.disabled)
        messages: list[dict] = [{"role": "user", "content": prompt}]
        params = dict(model=MODEL, max_tokens=MAX_TOKENS, output_config={"effort": EFFORT},
                      tools=[web_search_tool(city)])
        try:
            response = self._client.messages.create(messages=messages, **params)
            for _ in range(MAX_CONTINUATIONS):
                if response.stop_reason != "pause_turn":
                    break
                messages = [messages[0], {"role": "assistant", "content": response.content}]
                response = self._client.messages.create(messages=messages, **params)
        except anthropic.AuthenticationError:
            self.disabled = "Anthropic odrzucił klucz API (sprawdź ANTHROPIC_API_KEY)"
            raise ClaudeUnavailable(self.disabled) from None
        except anthropic.PermissionDeniedError:
            self.disabled = "klucz API Anthropic bez uprawnień do tego modelu albo narzędzia"
            raise ClaudeUnavailable(self.disabled) from None
        except anthropic.BadRequestError as exc:
            message = str(getattr(exc, "message", "") or "")
            if "credit balance" in message.lower() or "billing" in message.lower():
                self.disabled = "brak środków na koncie Anthropic"
                raise ClaudeUnavailable(self.disabled) from None
            raise ClaudeError(f"Claude: błędne zapytanie ({message[:160]})") from None
        except anthropic.RateLimitError:
            raise ClaudeError("Claude: limit zapytań (spróbuj później)") from None
        except anthropic.APIStatusError as exc:
            raise ClaudeError(f"Claude: HTTP {exc.status_code}") from None
        except anthropic.APIConnectionError:
            raise ClaudeError("Claude: błąd połączenia") from None
        data = response.model_dump(mode="json")
        cost = estimate_cost_usd(data.get("usage"))
        with self._lock:
            self.calls["claude"] += 1
            if cost:
                self.cost_usd += cost
        if data.get("stop_reason") == "refusal":
            raise ClaudeError("Claude odmówił odpowiedzi (refusal)")
        return data


def open_client(environ: Mapping[str, str] | None = None, budget: int | None = None) -> ClaudeClient | None:
    key = load_api_key(environ)
    return ClaudeClient(key, budget=budget) if key else None

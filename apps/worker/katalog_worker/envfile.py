"""Odczyt plików KEY=VALUE z danymi dostępowymi (np. /data/dataforseo.env, /data/anthropic.env). Bez zależności."""

from __future__ import annotations


def parse_env_file(text: str) -> dict[str, str]:
    """Puste wiersze i komentarze (#) pomijane, przedrostek export i cudzysłowy wokół wartości zdejmowane."""
    out: dict[str, str] = {}
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        if key.startswith("export "):
            key = key[len("export "):].strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
            value = value[1:-1]
        out[key] = value
    return out

"""Wczytuje liczby wyszukiwań (apps/worker/scripts/flyilo_wolumeny.py) do lib/dane/pytania-flyilo.json.

    python3 scripts/flyilo-wolumeny-import.py wolumeny.json

v = wyszukiwania na miesiąc, d = trudność. Suma tematu (volume) liczy bliskie odmiany tej samej frazy raz, bo Google
podaje dla nich jedną wspólną liczbę ("program dla mechanika" i "programy dla mechaników").

Średnia z roku myli przy KSeF: szczyt był na początku 2026 (start obowiązku), a teraz pyta o to kilka razy mniej osób.
Gdy średnia z ostatnich 3 miesięcy jest ponad dwa razy niższa od rocznej, bierzemy ją (miesiące w pliku są od najnowszego).
"""

import json
import re
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "lib/dane/pytania-flyilo.json"


def current(row: dict) -> int:
    recent = row["m"][:3]
    if len(recent) == 3 and sum(recent) / 3 < row["v"] / 2:
        n = sum(recent) / 3
        return round(n / 10) * 10 if n >= 5 else 0
    return row["v"]


def stems(phrase: str) -> frozenset:
    return frozenset(w[:4] for w in re.findall(r"\w+", phrase.lower()) if len(w) > 2)


def topic_volume(phrases: list[dict], months: dict[str, list]) -> int:
    seen, total = set(), 0
    for p in phrases:
        v = p.get("v") or 0
        if not v:
            continue
        # Te same liczby we wszystkich miesiącach = ta sama grupa w Google; przy małych liczbach zgadza się to przypadkiem.
        m = tuple(months.get(p["k"], ()))
        key = (v, m) if v >= 50 and m else (v, stems(p["k"]))
        if key not in seen:
            seen.add(key)
            total += v
    return total


def main() -> None:
    result = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    data = json.loads(DATA.read_text(encoding="utf-8"))
    rows = {r["k"]: r for r in result["rows"]}
    months = {k: r["m"] for k, r in rows.items()}
    used = lowered = 0
    for t in data["topics"]:
        for p in t["phrases"]:
            r = rows.get(p["k"].lower())
            if r is None:
                continue
            used += 1
            v = current(r)
            lowered += v != r["v"]
            p.pop("v", None)
            if v:  # dziś nikt już nie pyta = kreska
                p["v"] = v
            if r["d"] is not None:
                p["d"] = r["d"]
        t["phrases"].sort(key=lambda p: (-p.get("v", -1), -p.get("q", 0), len(p["k"])))
        t["volume"] = topic_volume(t["phrases"], months)
    data["volumesAt"] = result["checked_at"][:10]
    DATA.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    known = [p for t in data["topics"] for p in t["phrases"] if p.get("v") is not None]
    print(f"dopisane {used} z {len(rows)}, po ostatnich 3 miesiącach {lowered}, z liczbą {len(known)}, w tym powyżej zera {sum(p['v'] > 0 for p in known)}")


if __name__ == "__main__":
    main()

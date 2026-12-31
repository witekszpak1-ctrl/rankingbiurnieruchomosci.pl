"""Opisy dla wszystkich portali: ścieżki kolejki per branża, instrukcje sesji (daily.md, DAILY_ALL.md), workflow import,
nested ścieżki w queue_sync.sh. Bez sieci i bazy."""

import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest
import yaml

from katalog_worker.bundle import build_describe_bundle, write_bundle
from katalog_worker.pipeline import Context
from katalog_worker.verticals import load_vertical, verticals_dir

REPO = Path(__file__).resolve().parents[3]
LONG_DASHES = (chr(0x2013), chr(0x2014))
OTHERS = ["rachunkowe", "oze", "remonty", "budowlane", "warsztaty", "przeprowadzki", "weterynarze"]
# Pakiety gotowe, ale jeszcze bez automatu: nie ma ich w DAILY_ALL.md ani w harmonogramie, dopóki portal nie ruszy.
PREPARED = ["estetyka"]
ALL = ["nieruchomosci", *OTHERS]


def _ctx(slug: str, queue: Path = Path("queue")) -> Context:
    return Context(repo=None, vertical=load_vertical(slug), snapshots_dir=Path("."), queue_dir=queue)  # type: ignore[arg-type]


# ------------------------------------------------------------------ ścieżki w kodzie


@pytest.mark.parametrize("slug", ALL)
def test_queue_paths_per_vertical(slug, tmp_path):
    ctx = _ctx(slug, tmp_path)
    bundle = build_describe_bundle(vertical=slug, firm_id="firm-1", name="Firma", city="Wrocław", pages=[])
    path = write_bundle(bundle, ctx.queue_dir, ctx.queue_vertical)
    if slug == "nieruchomosci":
        assert ctx.queue_vertical is None
        assert path == tmp_path / "pending" / "describe" / "firm-1.json"
        assert ctx.results_dir() == tmp_path / "results"
    else:
        assert ctx.queue_vertical == slug
        assert path == tmp_path / "pending" / slug / "describe" / "firm-1.json"
        assert ctx.results_dir() == tmp_path / "results" / slug
        # wyniki i pominięte tam, gdzie czyta je stage_import (results / typ oraz results / skipped / typ)
        assert ctx.results_dir() / "describe" / "firm-1.json" == tmp_path / "results" / slug / "describe" / "firm-1.json"
        assert ctx.results_dir() / "skipped" / "describe" == tmp_path / "results" / slug / "skipped" / "describe"


# ------------------------------------------------------------------ instrukcje sesji


@pytest.mark.parametrize("slug", OTHERS + PREPARED)
def test_daily_md_paths_and_flags(slug):
    text = (verticals_dir() / slug / "prompts" / "daily.md").read_text(encoding="utf-8")
    assert f"--vertical {slug}" in text
    assert f"queue/pending/{slug}/describe/" in text
    assert f"queue/results/{slug}/describe/" in text
    assert f"queue/results/{slug}/skipped/describe/" in text
    assert f"packages/verticals/{slug}/prompts/describe.md" in text
    assert f"inputs[vertical]={slug}" in text and "import.yml" in text
    assert f"auto_publish_{slug}" in text
    # ścieżki kolejki nieruchomości (bez katalogu branży) mogą wystąpić tylko jako ostrzeżenie
    for bad in ("queue/pending/describe/", "queue/results/describe/", "queue/results/skipped/describe/"):
        for line in text.splitlines():
            if bad in line:
                assert "NIE" in line or "Nie używaj" in line, line
    assert not any(d in text for d in LONG_DASHES)


@pytest.mark.parametrize("slug", OTHERS + PREPARED)
def test_describe_md_paths_match_code(slug):
    text = (verticals_dir() / slug / "prompts" / "describe.md").read_text(encoding="utf-8")
    assert f"queue/pending/{slug}/describe/*.json" in text
    assert f"queue/results/{slug}/describe/<firm_id>.json" in text
    assert "nieruchomo" not in text.lower() and "pośredni" not in text.lower()
    assert not any(d in text for d in LONG_DASHES)


def test_industry_specific_guardrails():
    vet = (verticals_dir() / "weterynarze" / "prompts" / "describe.md").read_text(encoding="utf-8")
    assert "Nie oceniasz jakości leczenia" in vet
    acc = (verticals_dir() / "rachunkowe" / "prompts" / "describe.md").read_text(encoding="utf-8")
    assert "Nie obiecujesz skutków podatkowych" in acc
    aes = (verticals_dir() / "estetyka" / "prompts" / "describe.md").read_text(encoding="utf-8")
    assert "Nie oceniasz jakości leczenia" in aes


def test_prepared_packs_are_not_automated():
    """Pakiet bez zgody na zbieranie danych nie może trafić do harmonogramu ani do zbiorczego przebiegu."""
    daily = (verticals_dir() / "DAILY_ALL.md").read_text(encoding="utf-8")
    scheduled = (REPO / ".github" / "workflows" / "collect-scheduled.yml").read_text(encoding="utf-8")
    for slug in PREPARED:
        assert slug not in daily and slug not in scheduled
        assert "\ngeo_ranking" not in (verticals_dir() / slug / "vertical.yaml").read_text(encoding="utf-8")


def test_realestate_daily_unchanged_paths():
    text = (verticals_dir() / "nieruchomosci" / "prompts" / "daily.md").read_text(encoding="utf-8")
    assert "queue/pending/describe/*.json" in text and "queue/results/skipped/describe/" in text


def test_daily_all_covers_every_vertical():
    text = (verticals_dir() / "DAILY_ALL.md").read_text(encoding="utf-8")
    for slug in OTHERS:
        assert f"`{slug}`" in text
    assert "nieruchomosci/prompts/daily.md" in text
    assert "inputs[vertical]=<slug>" in text and "import.yml/dispatches" in text
    assert "pipeline.yml/dispatches" in text and "offers.yml" in text
    assert "300" in text
    assert not any(d in text for d in LONG_DASHES)


# ------------------------------------------------------------------ workflowy


def _workflow(name: str) -> dict:
    data = yaml.safe_load((REPO / ".github" / "workflows" / name).read_text(encoding="utf-8"))
    data["on"] = data.pop(True, data.get("on"))  # YAML czyta klucz "on" jako True
    return data


@pytest.mark.parametrize("path", sorted((REPO / ".github" / "workflows").glob("*.yml")), ids=lambda p: p.name)
def test_workflows_parse(path):
    assert isinstance(yaml.safe_load(path.read_text(encoding="utf-8")), dict)


def test_import_workflow_covers_all_verticals():
    wf = _workflow("import.yml")
    options = wf["on"]["workflow_dispatch"]["inputs"]["vertical"]["options"]
    assert set(ALL) <= set(options) and "all" in options
    assert wf["on"]["schedule"]
    assert wf["concurrency"]["group"] == "katalog-import"  # własna kolejka: wspólna z pipeline anulowała oczekujący import
    env = wf["jobs"]["run"]["env"]
    assert "|| 'all'" in env["VERTICAL"] and set(env["ALL_VERTICALS"].split()) == set(ALL)
    text = (REPO / ".github" / "workflows" / "import.yml").read_text(encoding="utf-8")
    assert 'katalog import --vertical "$v"' in text and 'katalog publish-ready --vertical "$v"' in text


def test_import_workflow_fetches_logos_and_reviews_before_publishing_new_verticals():
    text = (REPO / ".github" / "workflows" / "import.yml").read_text(encoding="utf-8")
    contacts = 'katalog contacts --only-new --ready-only --limit 150 --vertical "$v"'
    reviews = 'katalog google-reviews --ready-only --limit 150 --vertical "$v"'
    publish = 'katalog publish-ready --vertical "$v"'
    guard = 'katalog guard --vertical "$v"'
    assert text.index(contacts) < text.index(reviews) < text.index(guard) < text.index(publish)
    assert "requeue-lost" not in text  # wyścig z trwającym zbieraniem (zob. collect-sample.yml)
    sample = (REPO / ".github" / "workflows" / "collect-sample.yml").read_text(encoding="utf-8")
    assert sample.index("queue_sync.sh pull") < sample.index('katalog requeue-lost --vertical "$VERTICAL"') < sample.index("katalog bundle")
    assert text.index('if [ "$v" != "nieruchomosci" ]') < text.index(contacts)
    for line in text.splitlines():
        if "katalog contacts" in line or "katalog google-reviews" in line:
            assert "timeout 10m" in line and "|| echo" in line  # błąd nie zatrzymuje pętli
    env = _workflow("import.yml")["jobs"]["run"]["env"]
    assert int(env["LITESCRAPE_RUN_BUDGET"]) <= 2000 and env["LITESCRAPE_BUDGET_FILE"]
    # Wyłącznik pobierania: przy "1" import tylko wgrywa opisy i publikuje (bez płatnych zapytań).
    assert env["SCRAPING_PAUSED"] in ("0", "1")
    assert text.index('if [ "$SCRAPING_PAUSED" = "1" ]') < text.index(contacts)


# ------------------------------------------------------------------ queue_sync.sh (zagnieżdżone ścieżki)


@pytest.mark.skipif(shutil.which("git") is None, reason="brak gita")
def test_queue_sync_handles_nested_vertical_paths(tmp_path):
    def run(args, cwd, env=None, check=True):
        return subprocess.run(args, cwd=cwd, env=env, check=check, capture_output=True, text=True)

    remote = tmp_path / "remote.git"
    run(["git", "init", "--bare", "-q", str(remote)], tmp_path)
    work = tmp_path / "work"
    (work / "scripts").mkdir(parents=True)
    shutil.copy(REPO / "scripts" / "queue_sync.sh", work / "scripts" / "queue_sync.sh")
    run(["git", "init", "-q"], work)
    (work / "README").write_text("x", encoding="utf-8")  # skrypt czyści katalog roboczy, więc commit nie może być pusty
    run(["git", "add", "-A"], work)
    run(["git", "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "x"], work)
    env = {"PATH": __import__("os").environ["PATH"], "HOME": str(tmp_path), "QUEUE_REMOTE": str(remote)}
    files = [
        "pending/describe/a.json",
        "pending/oze/describe/b.json",
        "results/oze/describe/b.json",
        "results/oze/skipped/describe/c.json",
        "results/describe/a.json",
    ]
    for rel in files:
        p = work / "queue" / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps({"f": rel}), encoding="utf-8")
    for cmd in ("push-pending", "push-results"):
        run(["bash", "scripts/queue_sync.sh", cmd], work, env)
    shutil.rmtree(work / "queue")
    run(["bash", "scripts/queue_sync.sh", "pull"], work, env)
    for rel in files:
        assert (work / "queue" / rel).is_file(), rel

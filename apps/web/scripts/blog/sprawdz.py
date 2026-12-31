"""Kontrola wpisów z content/blog: python3 sprawdz.py <portal> [slug ...]. Zasady: docs/blog.md, sekcja o wpisach w plikach."""
import collections, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CITIES = Path("/mnt/project-files/blogi-rankingi/miasta-linki.json")
portal, only = sys.argv[1], set(sys.argv[2:])
d = ROOT / "content/blog" / portal
cities = json.loads(CITIES.read_text())[portal] if CITIES.exists() else None
posts, bad = {}, 0
for f in sorted(d.glob("*.md")):
    m = re.match(r"---\n(.*?)\n---\n(.*)$", f.read_text(encoding="utf-8"), re.S)
    posts[f.stem] = (dict((a.strip(), b.strip()) for a, _, b in (x.partition(":") for x in m[1].split("\n"))), m[2].strip()) if m else ({}, "")
live = re.findall(r'^  "([^"]+)"', (ROOT / "lib/blog-live.ts").read_text(), re.M) if portal == "nieruchomosci" else []
ok_paths = {"/ranking", "/metodologia", "/miasta", "/blog", "/dla-firm", "/"} | {f"/blog/{s}" for s in [*posts, *live]} | {f"/{c}" for c in cities or []}
if portal == "nieruchomosci":
    ok_paths |= {"/poradnik/ile-bierze-biuro-nieruchomosci", "/poradnik/jak-sprawdzic-biuro-nieruchomosci", "/poradnik/biura-z-jawnym-cennikiem", "/raporty/prowizje-biur-nieruchomosci-2026", "/oferty"}
plain = lambda s: re.sub(r"\]\([^)]*\)|[\[\]*#|>]", " ", s)
words = lambda s: len(re.findall(r"[^\W_][\w,.%-]*", plain(s)))
stem = lambda s: {w[:5] for w in re.findall(r"\w{4,}", s.lower())}
sentences = collections.defaultdict(set)
for slug, (_, b) in posts.items():
    for s in re.split(r"(?<=[.?!])\s+|\n", re.sub(r"\[\[.*?\]\]", "", b)):
        if len(s.split()) >= 11 and not s.startswith("|"):
            sentences[re.sub(r"\W+", " ", s.lower()).strip()].add(slug)
h2s = collections.Counter(h for _, b in posts.values() for h in set(re.findall(r"^## (.+)$", b, re.M)) if h != "Najczęstsze pytania")
for slug, (m, b) in posts.items():
    if only and slug not in only:
        continue
    E = []
    for k in ("title", "h1", "description", "category", "keyword", "published"):
        if not m.get(k):
            E.append(f"brak pola {k}")
    if not m or E:
        print(slug, E or "brak nagłówka"); bad += 1; continue
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug) or len(slug) > 75: E.append("zły slug")
    if m["category"] not in ("Dane", "Porównania", "Poradnik"): E.append("zła kategoria")
    if not 30 <= len(m["title"]) <= 65: E.append(f"title {len(m['title'])} znaków (30-65)")
    if not 130 <= len(m["description"]) <= 160: E.append(f"description {len(m['description'])} znaków (130-160)")
    L = b.split("\n\n")
    if not (L[0].startswith("## ") and L[0].strip().endswith("?")): E.append("pierwsza linia nie jest pytaniem ##")
    w = len(L[1].split()) if len(L) > 1 else 0
    if not 32 <= w <= 65 or L[1][:1] in "|#->[": E.append(f"odpowiedź pod pytaniem: {w} słów (35-60)")
    first = re.split(r"(?<=[^\d][.?!])\s", L[1])[0].split() if len(L) > 1 else []
    if not 6 <= len(first) <= 26: E.append(f"pierwsze zdanie odpowiedzi: {len(first)} słów (8-22)")
    for name, t in (("title", m["title"]), ("h1", m["h1"]), ("description", m["description"]), ("odpowiedź", L[0] + " " + (L[1] if len(L) > 1 else ""))):
        miss = stem(m["keyword"]) - stem(t)
        if len(miss) > len(stem(m["keyword"])) / 3: E.append(f"fraza „{m['keyword']}” słabo widoczna w: {name}")
    t = [x.start() for x in re.finditer(r"^\|[ :|-]+\|\s*$", b, re.M)]
    if len(t) < 4: E.append(f"tabel {len(t)}, min 4")
    i = [x.start() for x in re.finditer(r"^## ", b, re.M)]
    if not t or len(i) < 2 or t[0] > i[1]: E.append("brak tabeli w pierwszej sekcji")
    if any(l.count("|") > 6 for l in b.split("\n") if l.startswith("|")): E.append("tabela ma więcej niż 5 kolumn")
    h = [x for x in re.findall(r"^## (.+)$", b, re.M) if x != "Najczęstsze pytania"]
    q = sum(x.strip().endswith("?") for x in h) / max(1, len(h))
    if not .55 <= q <= .95 : E.append(f"nagłówki-pytania {q:.0%} (60-85%)")
    if len(h) < 5: E.append(f"nagłówków h2 {len(h)}, min 5")
    if "## Najczęstsze pytania" not in b: E.append("brak „## Najczęstsze pytania”")
    else:
        n = len(re.findall(r"^### .+\?$", re.split(r"^## (?!Najcz)", b.split("## Najczęstsze pytania")[1], flags=re.M)[0], re.M))
        if not 3 <= n <= 7: E.append(f"pytań w FAQ {n} (3-7)")
    n = words(b)
    if not 1000 <= n <= 2600: E.append(f"{n} słów (1100-2300)")
    links = re.findall(r"\]\(([^)]+)\)", b)
    ins, outs = [x for x in links if x.startswith("/")], [x for x in links if not x.startswith("/")]
    if not 2 <= len(ins) <= 3: E.append(f"linków wewnętrznych {len(ins)} (2-3)")
    if not 1 <= len(outs) <= 2: E.append(f"linków zewnętrznych {len(outs)} (1-2)")
    E += [f"zły adres {x}" for x in ins if x not in ok_paths] + [f"adres bez https: {x}" for x in outs if not x.startswith("https://")]
    full = " ".join(m.values()) + b
    if re.search("[–—]", full): E.append("długi myślnik")
    if re.search(r"dashboard", full, re.I): E.append("słowo dashboard")
    if re.search(r'(?<!\()"[A-Za-zŻŹĆŁŚÓżźćłśó]', b): E.append("cudzysłów prosty zamiast „ ”")
    if portal == "estetyka" and "[[ranking" in b: E.append("w klinikach nie wolno wstawiać rankingu")
    dup = sorted({", ".join(sorted(v - {slug})) for k, v in sentences.items() if slug in v and len(v) > 1})
    if dup: E.append(f"te same zdania co w: {'; '.join(dup)[:200]}")
    rep = [x for x in h if h2s[x] > 1]
    if rep: E.append(f"nagłówek powtórzony w innym wpisie: {rep[:3]}")
    bad += bool(E)
    print(slug, f"[{n} słów]", "OK" if not E else E)
print(f"{len(posts)} wpisów, do poprawy: {bad}")
sys.exit(bool(bad))

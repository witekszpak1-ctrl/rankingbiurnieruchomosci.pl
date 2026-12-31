"""Zestawienia do wpisów bloga z eksportu (eksport.sql): python3 fakty.py firmy.jsonl <katalog wynikowy> <cechy.json>.

Zapisuje fakty-<portal>.md: liczby zbiorcze z progami z docs/blog.md. Nie wypisuje nazw firm.
"""
import collections, datetime, json, re, statistics as st, sys
from pathlib import Path

NOW = datetime.date(2026, 12, 31)
src, out, traits_file = sys.argv[1], Path(sys.argv[2]), sys.argv[3]
FIRMS = [json.loads(l) for l in open(src, encoding="utf-8")]
LABELS = {k: {t["key"]: t["label"] for t in v} for k, v in json.load(open(traits_file))["t"].items()}
voi_src = Path(__file__).resolve().parents[2].joinpath("lib/voivodeships.ts").read_text(encoding="utf-8")
VOI = {}
for m in re.finditer(r'^\s+"?([a-ząćęłńóśźż-]+)"?: \[(.*?)\]', voi_src, re.M | re.S):
    for c in re.findall(r'"([^"]+)"', m.group(2)):
        VOI[c] = m.group(1)

def pl(x, d=2):
    return "-" if x is None else f"{x:.{d}f}".replace(".", ",")

def share(n, d):
    return "-" if not d else f"{round(100 * n / d)}%"

def years(f):
    return (NOW - datetime.date.fromisoformat(f["d"])).days / 365.25 if f["d"] and f["rej"] else None

def rated(fs):
    return [f for f in fs if f["r"] is not None and (f["k"] or 0) >= 10]

def priced(f):
    return bool(f["pr"] or f["pi"] or f["pu"] not in (None, "", "false"))

def row(name, fs):
    r, y = rated(fs), [years(f) for f in fs if years(f) is not None]
    ops = sum(f["k"] or 0 for f in fs)
    return f"| {name} | {len(fs)} | {len(r)} | {pl(st.mean(f['r'] for f in r)) if len(r) >= 5 else 'mało danych'} | {share(sum(f['r'] >= 4.8 for f in r), len(r)) if len(r) >= 5 else '-'} | {ops} | {pl(st.median(y), 1) if len(y) >= 10 else 'mało danych'} | {share(sum(priced(f) for f in fs), len(fs))} |"

HEAD = "| {} | firm | z oceną od 10 opinii | średnia ocena | odsetek z 4,8+ | suma opinii | mediana stażu (lata) | jawny cennik |\n|---|---|---|---|---|---|---|---|"

for v in sorted({f["v"] for f in FIRMS}):
    F = [f for f in FIRMS if f["v"] == v]
    o = [f"# Fakty z katalogu: {v} (stan na 31.12.2026)", "", "Liczby dotyczą firm w NASZYM katalogu (z własną stroną), nie całego rynku. Ocena miasta porównywalna od 10 firm z co najmniej 10 opiniami; od 5 do 9 podawaj tylko z dopiskiem o małej próbie.", ""]
    def group(key, label, least):
        g = collections.defaultdict(list)
        for f in F:
            g[key(f)].append(f)
        o.append(f"\n## {label}\n\n" + HEAD.format(label.split(" ")[0]))
        o.append(row("Polska razem", F))
        for name, fs in sorted(g.items(), key=lambda x: -len(x[1])):
            if len(fs) >= least:
                o.append(row(name, fs))
    group(lambda f: f"{f['c']} ({f['cs']})", "Miasta (w nawiasie slug do linku; od 5 firm)", 5)
    group(lambda f: VOI.get(f["c"], "(miasto bez przypisanego województwa)"), "Województwa", 5)
    R = rated(F)
    o.append(f"\n## Oceny Google\n\nFirm z jakąkolwiek oceną: {sum(f['r'] is not None for f in F)} z {len(F)}. Z co najmniej 10 opiniami: {len(R)}. Mediana liczby opinii (firmy z oceną): {pl(st.median([f['k'] or 0 for f in F if f['r'] is not None]), 0)}.")
    o.append("\n| liczba opinii | firm | średnia ocena | odsetek z oceną 5,0 | odsetek 4,8+ | odsetek poniżej 4,0 |\n|---|---|---|---|---|---|")
    for lo, hi in ((1, 9), (10, 29), (30, 99), (100, 299), (300, 10**9)):
        g = [f for f in F if f["r"] is not None and lo <= (f["k"] or 0) <= hi]
        if len(g) >= 5:
            o.append(f"| {lo}-{hi if hi < 10**9 else 'więcej'} | {len(g)} | {pl(st.mean(f['r'] for f in g))} | {share(sum(f['r'] >= 5 for f in g), len(g))} | {share(sum(f['r'] >= 4.8 for f in g), len(g))} | {share(sum(f['r'] < 4 for f in g), len(g))} |")
    o.append("\n| ocena (od 10 opinii) | firm | udział |\n|---|---|---|")
    for lo, hi, name in ((5, 6, "5,0"), (4.8, 5, "4,8-4,9"), (4.5, 4.8, "4,5-4,7"), (4, 4.5, "4,0-4,4"), (0, 4, "poniżej 4,0")):
        n = sum(lo <= f["r"] < hi for f in R)
        o.append(f"| {name} | {n} | {share(n, len(R))} |")
    Y = [(years(f), f) for f in F if years(f) is not None]
    o.append(f"\n## Staż (data wpisu do KRS albo rejestracji VAT, firmy potwierdzone w rejestrze: {len(Y)} z {len(F)})\n")
    if len(Y) >= 10:
        ys = [y for y, _ in Y]
        o.append(f"Mediana {pl(st.median(ys), 1)} roku/lat; najstarszy wpis {min(f['d'] for _, f in Y)}, najnowszy {max(f['d'] for _, f in Y)}.\n\n| staż | firm | udział | średnia ocena (od 10 opinii) | jawny cennik |\n|---|---|---|---|---|")
        for lo, hi, name in ((0, 3, "do 3 lat"), (3, 5, "3-5 lat"), (5, 10, "5-10 lat"), (10, 20, "10-20 lat"), (20, 99, "20 lat i więcej")):
            g = [f for y, f in Y if lo <= y < hi]
            r = rated(g)
            o.append(f"| {name} | {len(g)} | {share(len(g), len(Y))} | {pl(st.mean(f['r'] for f in r)) + f' (n={len(r)})' if len(r) >= 5 else 'mało danych'} | {share(sum(priced(f) for f in g), len(g))} |")
    S = [f for f in F if f["odcz"]]
    o.append(f"\n## Co firmy podają na stronie (odczytane strony: {len(S)})\n\nBrak informacji na stronie nie znaczy, że firma tego nie robi.\n\n| informacja | firm | udział | średnia ocena firm z tą informacją (od 10 opinii) | średnia bez niej |\n|---|---|---|---|---|")
    cnt = collections.Counter(t for f in S for t in (f["t"] or []))
    for k, n in cnt.most_common():
        a, b = rated([f for f in S if k in (f["t"] or [])]), rated([f for f in S if k not in (f["t"] or [])])
        o.append(f"| {LABELS[v].get(k, k)} | {n} | {share(n, len(S))} | {pl(st.mean(f['r'] for f in a)) + f' (n={len(a)})' if len(a) >= 10 else 'mało danych'} | {pl(st.mean(f['r'] for f in b)) + f' (n={len(b)})' if len(b) >= 10 else 'mało danych'} |")
    big = [c for c, n in collections.Counter(f["c"] for f in S).most_common(6) if n >= 10]
    if big:
        o.append("\nTo samo w największych miastach (odsetek firm):\n\n| informacja | " + " | ".join(big) + " |\n|---" * 1 + "|---" * len(big) + "|")
        for k, _ in cnt.most_common():
            o.append(f"| {LABELS[v].get(k, k)} | " + " | ".join(share(sum(k in (f["t"] or []) for f in S if f["c"] == c), sum(f["c"] == c for f in S)) for c in big) + " |")
    P, NP = [f for f in F if priced(f)], [f for f in F if not priced(f)]
    o.append(f"\n## Jawne ceny\n\nFirm z ceną albo cennikiem na stronie: {len(P)} z {len(F)} ({share(len(P), len(F))}). Średnia ocena (od 10 opinii): z cennikiem {pl(st.mean([f['r'] for f in rated(P)])) if len(rated(P)) >= 10 else 'mało danych'} (n={len(rated(P))}), bez {pl(st.mean([f['r'] for f in rated(NP)])) if len(rated(NP)) >= 10 else 'mało danych'} (n={len(rated(NP))}).")
    o.append("\nPozycje z cenników (firma X = numer porządkowy; ceny deklarowane na stronie; nie przypisuj ich do nazw). Jednostki: pln = kwota, pln_per_month = zł miesięcznie, percent = procent, other = za jednostkę z opisu. VAT: net/gross/unknown.\n")
    if v != "nieruchomosci":
        for i, f in enumerate(P, 1):
            items = [f"{s}: {a:g}" + (f"-{b:g}" if b else "") + f" [{un}, {tax}, {d}]" for s, un, a, b, tax, d in (f["pi"] or []) if a is not None]
            rows = [f"{x.get('label')}: {x.get('price')}" for x in (f["pr"] or [])][:14]
            if items or rows:
                o.append(f"- firma {i} ({f['c']}): " + "; ".join(items + (["CENNIK: "] if rows else []) + rows))
    else:
        for name, rx in (("sprzedaż (procent)", r"sprzeda|pośrednictw|kompleks"), ("zarządzanie najmem (procent)", r"zarządz"), ("wynajem, znalezienie najemcy (procent czynszu)", r"najemc|wynaj|najem")):
            vals = []
            for f in F:
                a = [p[2] for p in (f["pi"] or []) if p[1] == "percent" and p[2] and re.search(rx, p[0], re.I) and (name[0] != "s" or not re.search("naj", p[0], re.I)) and (name[0] != "w" or not re.search("zarządz", p[0], re.I))]
                if a:
                    vals.append(min(a))
            if len(vals) >= 3:
                q = st.quantiles(vals, n=4) if len(vals) >= 8 else None
                o.append(f"- {name}: cenników {len(vals)}, mediana najniższych stawek {pl(st.median(vals))}%, zakres {pl(min(vals))}-{pl(max(vals))}%" + (f", połowa między {pl(q[0])}% a {pl(q[2])}%" if q else ""))
    forms = collections.Counter(f["f"] for f in F if f["f"])
    if forms:
        o.append(f"\nForma prawna (gdzie znana): {dict(forms.most_common(6))}")
    sv = collections.Counter(s.lower() for f in F for s in {x for x in (f["u"] or [])})
    o.append("\n## Najczęściej wymieniane usługi (dosłowne nazwy, bez łączenia synonimów)\n\n" + ", ".join(f"{s} ({n})" for s, n in sv.most_common(40)))
    out.joinpath(f"fakty-{v}.md").write_text("\n".join(o) + "\n", encoding="utf-8")
    print(v, len("\n".join(o)))

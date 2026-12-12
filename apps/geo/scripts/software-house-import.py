"""Czyści wynik badania software house (apps/worker/scripts/software_house.py) i zapisuje dane zakładki AI Stats.

    python3 apps/geo/scripts/software-house-import.py WYNIK.json apps/geo/lib/dane/software-house.json

- odrzuca szum: inne znaczenia (giełda, definicje, krzyżówki), strony konkretnych instytucji (parafia, urząd),
  obce rynki, logowanie;
- frazy z nazwą gotowego programu (Zoho, HubSpot, Asari...) przenosi do grupy "Gotowe programy (konkurencja)";
- skleja warianty z identyczną historią (DataForSEO liczy je jako jedno wyszukiwanie), zostawia najkrótszy;
- wygładza pojedynczy skok w danych Google (miesiąc ponad 10x mediany pozostałych) do mediany, z adnotacją.
"""
import json
import re
import statistics
import sys

NOISE = re.compile(r"\b(stock|nyse|wse|definition|meaning|what is|czym jest|co to|krzyżówk\w*|pkd|parafi\w*|urz[ąe]d\w*|"
                   r"gminy?|szkoł\w*|przedszkol\w*|karachi|lahore|uk|usa|india|jobs|login|logowanie|honda|toyota|"
                   r"niedostępna|pusta|drawskie|ciekawe|po angielsku|filmikami|krótkimi|tv|apteka|kościoł\w*|"
                   r"wikipedia|biała strona|straszne|pierwsza polska|fb|facebook|darmow\w*|za darmo|free|chomikuj|pdf|ppt|wypracowanie|referat)\b")
BRANDS = re.compile(r"\b(zoho|hubspot|asari|livespace|salesforce|pipedrive|bitrix\w*|softr|sugar\w*|firmao|teamleader|"
                    r"monday|wix|comarch|optima|sap|dynamics|microsoft|odoo|freshsales|raynet|sellizer|zendesk|"
                    r"insightly|keap|nethunt|vtiger|suitecrm|istar|wordpress|webwave|shoper|shopify|canva|"
                    r"google sites|home\.pl|livespace|esti|galactica|domy\.pl|ebiuro|imo|3e)\b")
BRANDS_GROUP = "Gotowe programy (konkurencja)"


def clean_months(months):
    vals = [m["v"] for m in months]
    out, fixed = [], []
    for i, m in enumerate(months):
        others = vals[:i] + vals[i + 1:]
        med = statistics.median(others) if others else 0
        if med > 0 and m["v"] > 10 * med:
            out.append({"m": m["m"], "v": int(med)})
            fixed.append(m["m"])
        else:
            out.append(m)
    if len(fixed) != 1:  # kilka wysokich miesięcy to trend, nie błąd danych
        return months, []
    return out, fixed


PLATFORMS = re.compile(r"(^|\.)(youtube\.com|facebook\.com|wikipedia\.org|olx\.pl|canva\.com|play\.google\.com|microsoft\.com|"
                       r"oracle\.com|linkedin\.com|instagram\.com|pinterest\.com|quora\.com|reddit\.com|msn\.com|"
                       r"gov\.pl|google\.com)$")
DOMAIN = re.compile(r"^[a-z0-9.-]+\.[a-z]{2,}$")


def common_window(keywords):
    """Miesiące, które ma każda fraza (DataForSEO oddaje część fraz z miesiącem później)."""
    sets = [set(m["m"] for m in k["months"]) for k in keywords if k["months"]]
    return sorted(set.intersection(*sets)) if sets else []


def clean_serp(serp):
    out = []
    for s in serp:
        if NOISE.search(s["keyword"]):
            continue
        seen, results = set(), []
        for r in s["results"]:
            dom = r["domain"].strip().lower()
            if not DOMAIN.match(dom) or dom in seen:
                continue
            seen.add(dom)
            results.append({**r, "domain": dom})
        out.append({"keyword": s["keyword"], "results": results})
    return out


def main(src, dst):
    d = json.load(open(src, encoding="utf-8"))
    window = set(common_window(d["keywords"]))
    for k in d["keywords"]:
        k["months"] = [m for m in k["months"] if m["m"] in window]
    seen, rows, smoothed = {}, [], 0
    for k in d["keywords"]:
        kw = k["keyword"]
        if NOISE.search(kw):
            continue
        k = dict(k)
        if BRANDS.search(kw):
            k["group"] = BRANDS_GROUP
        k["months"], fixed = clean_months(k["months"])
        if fixed:
            smoothed += 1
            k["smoothed"] = fixed
        sig = (k["group"], k["volume"], tuple(m["v"] for m in k["months"]))
        if sig in seen and k["volume"] >= 100:  # wariant tej samej frazy (te same liczby co miesiąc)
            seen[sig]["variants"] = seen[sig].get("variants", 1) + 1
            if len(kw) < len(seen[sig]["keyword"]):
                seen[sig]["keyword"] = kw
            continue
        seen[sig] = k
        rows.append(k)
    rows.sort(key=lambda r: -r["volume"])
    groups = [g for g in d["groups"] if any(r["group"] == g for r in rows)] + [BRANDS_GROUP]
    notes = list(d.get("notes") or [])
    if smoothed:
        notes.append(f"{smoothed} fraz miało jednorazowy skok w danych Google (ponad 10x normy), wygładzony do mediany")
    competitors = [c for c in d["competitors"] if not PLATFORMS.search(c["domain"])]
    out = {**d, "groups": groups, "competitors": competitors, "serp": clean_serp(d["serp"]), "keywords": rows, "notes": notes, "raw_count": len(d["keywords"])}
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(len(d["keywords"]), "->", len(rows), "fraz; wygładzone:", smoothed)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])

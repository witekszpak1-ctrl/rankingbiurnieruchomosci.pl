#!/usr/bin/env python3
"""Z pobranych stron ofert REALNET (flyilo-zrzuty.sh, pliki .html) robi oferty-pelne.json.

Użycie: python3 parse.py ../demo-realnet/oferty.json /tmp/rn1/out /tmp/rn2/out
"""
import sys, re, json, html, pathlib

ROOT = pathlib.Path(__file__).resolve().parent
LISTA = json.loads(pathlib.Path(sys.argv[1]).read_text())
pliki = [p for d in sys.argv[2:] for p in pathlib.Path(d).glob("*.html")]
CUT = ["Zapraszam do kontaktu", "Zapraszamy do kontaktu", "Zapraszamy do naszego biura", "Zapraszamy do biura", "Polecamy i zapraszamy", "POTRZEBNY KREDYT", "Biuro Nieruchomości REALNET Marek Ciszewski",
       "Pośrednik: Marek", "tel. 600 785 785", "Należymy do"]


def txt(x):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", x))).strip()


def opis_html(raw):
    raw = re.sub(r"<(script|style)[^>]*>.*?</\1>", "", raw, flags=re.S | re.I)
    raw = re.sub(r"<br\s*/?>", "\n", raw, flags=re.I)
    raw = re.sub(r"</(p|div|li|h\d)>", "\n\n", raw, flags=re.I)
    t = html.unescape(re.sub(r"<[^>]+>", "", raw)).replace("\xa0", " ")
    cut = min([t.find(c) for c in CUT if c in t] or [len(t)])
    t = t[:cut]
    bloki = []
    for b in re.split(r"\n\s*\n", t):
        lines = [re.sub(r"[ \t]+", " ", l).strip() for l in b.split("\n")]
        lines = [l for l in lines if l and l != "-"]
        if not lines:
            continue
        h, para, ul = "", [], []
        def flush_p():
            nonlocal h
            if para:
                h += "<p>" + "<br>".join(html.escape(x) for x in para) + "</p>"
                para.clear()
        def flush_ul():
            nonlocal h
            if ul:
                h += "<ul>" + "".join(f"<li>{html.escape(x)}</li>" for x in ul) + "</ul>"
                ul.clear()
        for i, l in enumerate(lines):
            if l.startswith("-"):
                flush_p()
                ul.append(l.lstrip("- ").rstrip(","))
                continue
            flush_ul()
            nxt = lines[i + 1] if i + 1 < len(lines) else ""
            if len(l) < 50 and (l.endswith(":") or nxt.startswith("-")):
                flush_p()
                h += f"<p><b>{html.escape(l.rstrip(':'))}</b></p>"
            else:
                para.append(l)
        flush_p(); flush_ul()
        bloki.append(h)
    return "".join(bloki)


MAPA = {}
for p_ in pliki:
    m_ = re.search(r'offer-media".*?/katalog/foto/(\d+)l_', p_.read_text(encoding="utf-8", errors="replace"), re.S)
    if m_:
        MAPA[m_.group(1)] = p_
out = []
for o in LISTA:
    m = re.search(r",(\d+),o\.html", o["u"])
    oid = m.group(1)
    f = MAPA.get(oid)
    if not f:
        print("brak pliku", oid, file=sys.stderr)
        continue
    s = re.sub(r"\s+", " ", f.read_text(encoding="utf-8", errors="replace"))
    tytul = txt(re.search(r'itemDetail">.*?<h2>(.*?)</h2>', s).group(1))
    det = {}
    for sek in re.findall(r'offer-details-header">([^<]*)</h3> <div class="offer-details-body"> <ul>(.*?)</ul>', s):
        det[txt(sek[0])] = [(txt(k).rstrip(":"), txt(v).replace(" m 2", " m²").replace("/ m 2", "/ m²")) for k, v in re.findall(r"<li><b>(.*?)</b><span>(.*?)</span></li>", sek[1])]
    tr = re.search(r'offer-info-type"> <span>Transakcja:</span> <h3>(.*?)</h3>', s)
    kat = re.search(r'class="categories"><a [^>]*>(.*?)</a>', s)
    mies = re.search(r"Miejscowość: <a [^>]*><b>(.*?)</b>", s)
    dodano = re.search(r"Dodano: <b>(.*?)</b>", s)
    raw = re.search(r'id="tabs-1"[^>]*>(.*?)<div id="galleryContainer"', s)
    zdj = []
    for z in re.findall(r'href="(https://biurorealnet\.pl/katalog/foto/[^"]+)" rel="imageset"', s):
        if z not in zdj:
            zdj.append(z)
    glowne = re.search(r'offer-media".*?<img src="(https://biurorealnet\.pl/katalog/foto/[^"]+)"', s)
    if glowne:
        g = glowne.group(1).replace(f"/{oid}l_", f"/{oid}_")
        zdj = [glowne.group(1)] + [z for z in zdj if z != g]
    rec = {"id": oid, "tytul": tytul, "transakcja": txt(tr.group(1)) if tr else "", "kategoria": txt(kat.group(1)) if kat else "",
           "miasto": txt(mies.group(1)) if mies else o.get("miasto"), "dodano": dodano.group(1) if dodano else "",
           "szczegoly": det, "opis": opis_html(raw.group(1)) if raw else "", "zdjecia": zdj, "img": o.get("img")}
    out.append(rec)

(ROOT / "oferty-pelne.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(len(out), "ofert")

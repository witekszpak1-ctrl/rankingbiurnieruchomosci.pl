#!/usr/bin/env python3
"""Demo REALNET w stylu 4 "Szukaj i działaj" (public/demo/realnet.html + public/demo/realnet/).

Styl 4 = Konkret (szeryf + grotesk, jasne tło, karty z miękkim cieniem, szklany nagłówek)
plus zmiany pod wygodę klienta:
  - wyszukiwarka w nagłówku (kupno/wynajem, rodzaj, cena do) z liczbą pasujących ofert na żywo,
  - kafle rodzajów z liczbą ofert, karty ofert z ceną na początku,
  - lista ofert z filtrami-chipami, sortowaniem i adresem z parametrami (?tr=&typ=&max=),
  - podstrona oferty: najważniejsze liczby na górze, przyklejony boks z ceną i formularzem,
  - pasek "Zadzwoń" na telefonie, który chowa się przy przewijaniu w dół.

Użycie: python3 parse.py ../demo-realnet/oferty.json /tmp/rn1/out /tmp/rn2/out && python3 build.py
"""
import json, pathlib, html, re

ROOT = pathlib.Path(__file__).resolve().parent
PUB = ROOT.parents[1] / "public/demo"
OUT = PUB / "realnet.html"
SUB = PUB / "realnet"
img = json.loads((ROOT / "obrazy.json").read_text()).get("obrazy", {})
LISTA = json.loads((ROOT.parent / "demo-realnet/oferty.json").read_text())
PELNE = {o["id"]: o for o in json.loads((ROOT / "oferty-pelne.json").read_text())}
SLUG = "biuro-nieruchomosci-realnet-marek-ciszew"


def svg(d, w=1.8):
    return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>'


I = {
    "PHONE": svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
    "MENU": svg('<path d="M4 8h16M4 16h16"/>', 2),
    "X": svg('<path d="M6 6l12 12M18 6 6 18"/>', 2),
    "ARROW": svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 2),
    "SEARCH": svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', 2),
    "CHECK": svg('<path d="M4 12.5l5 5L20 6.5"/>', 2.4),
    "PIN": svg('<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'),
    "AREA": svg('<path d="M4 4h6M4 4v6M20 20h-6M20 20v-6M4 4l6 6M20 20l-6-6"/>'),
    "ROOMS": svg('<path d="M3 20V9l9-5 9 5v11"/><path d="M3 20h18M9 20v-6h6v6"/>'),
    "PLOT": svg('<path d="M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3z"/><path d="M9 4v13M15 7v13"/>'),
    "MAIL": svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
    "BADGE": svg('<circle cx="12" cy="9" r="5"/><path d="m9 13-2 8 5-3 5 3-2-8"/>'),
}
ICO = {
    "domy": svg('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
    "mieszkania": svg('<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1"/>'),
    "dzialki": I["PLOT"],
    "lokale": svg('<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M5 13v8h14v-8M10 21v-5h4v5"/>'),
}
TYPY = [("domy", "Domy"), ("mieszkania", "Mieszkania"), ("dzialki", "Działki"), ("lokale", "Lokale")]


def esc(s):
    return html.escape(s or "", quote=True)


def liczba(s):
    s = re.sub(r"[^\d,.]", "", (s or "").split("zł")[0]).replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return 0.0


def typ_k(o):
    k = (o.get("kategoria") or "").lower()
    if k.startswith("mieszk"): return "mieszkania"
    if k.startswith("dzia"): return "dzialki"
    if k.startswith("lokal") or "biur" in k or "usług" in k: return "lokale"
    return "domy"


def det(o, *klucze):
    for sek in o["szczegoly"].values():
        for k, v in sek:
            if k in klucze:
                return v
    return ""


def tytul(o):
    t = re.sub(r"\s+", " ", o["tytul"]).strip(" .,")
    t = re.sub(r"(\d)m2\b", r"\1 m²", t)
    return t


def krotki(o):
    """Krótki tytuł na kartę: rodzaj + miejsce, bez liczb, które karta i tak pokazuje."""
    t0 = re.sub(r"\b(ul|os|gm|pl|pow)\.\s*", lambda m: m.group(1) + "§", tytul(o))
    t0 = re.sub(r"\s*(NOWA CENA|OKAZJA)!?", "", t0, flags=re.I)
    cz = [c.strip(" -") for c in re.split(r",\s*|\.\s+", t0) if c.strip(" -.")]
    znane = {"Dom", "Domy", "Mieszkanie", "Działka", "Działki", "Lokal", "Kamienica", "Budynek", "Pensjonat"}
    pierwszy = cz[0].split()[0] if cz and cz[0].split()[0] in znane else {"domy": "Dom", "mieszkania": "Mieszkanie", "dzialki": "Działka", "lokale": "Lokal"}[o["typ"]]
    reszta = [c for c in cz[1:] if not re.search(r"\d+\s*(m|a\b)|pok|piętro|sypialn|łazien|balkon|garaż|budynek gosp|biurowo|handlowo|usługow", c, re.I)]
    if cz and cz[0].split()[0] not in znane and not re.search(r"\d", cz[0]):
        reszta = [cz[0]] + reszta
    if not reszta:
        reszta = [o["miasto"]]
    t = ", ".join([pierwszy] + reszta).replace("§", ". ").replace(". ,", ".,").strip(" ,.")
    return t if len(t) <= 70 else t[:68].rsplit(" ", 1)[0] + "…"


def m2(v):
    return re.sub(r"\s*m\s*²?$", " m²", v.strip()) if v else ""


# Oferty w kolejności z ich strony (najnowsze na górze), tylko te z pełnymi danymi
OF = []
for x in LISTA:
    oid = re.search(r",(\d+),o\.html", x["u"]).group(1)
    if oid in PELNE and oid not in [o["id"] for o in OF]:
        o = dict(PELNE[oid])
        o["cena_n"] = liczba(det(o, "Cena") or x.get("cena"))
        o["tr"] = "wynajem" if "wynaj" in (o.get("transakcja") or "").lower() else "kupno"
        o["typ"] = typ_k(o)
        o["pow"] = m2(det(o, "Powierzchnia użytk.", "Powierzchnia"))
        o["dz"] = m2(det(o, "Powierzchnia działki"))
        o["pok"] = det(o, "Liczba pokoi")
        o["img"] = x.get("img") or (o["zdjecia"][0] if o["zdjecia"] else "")
        OF.append(o)
N = len(OF)
CNT = {k: sum(1 for o in OF if o["typ"] == k) for k, _ in TYPY}


def cena_txt(o):
    if o["cena_n"] < 10:
        return "Cena na zapytanie"
    c = f"{round(o['cena_n']):,}".replace(",", " ") + " zł"
    return c + (" / mc" if o["tr"] == "wynajem" else "")


def karta(o, pref="", lazy=True):
    fakty = ""
    if o["pow"] and o["typ"] != "dzialki":
        fakty += f'<span>{I["AREA"]}{esc(o["pow"])}</span>'
    if o["dz"]:
        fakty += f'<span>{I["PLOT"]}działka {esc(o["dz"])}</span>'
    if o["pok"]:
        fakty += f'<span>{I["ROOMS"]}{esc(o["pok"])} pok.</span>'
    fakty += f'<span>{I["PIN"]}{esc(o["miasto"])}</span>'
    tag = "Wynajem" if o["tr"] == "wynajem" else {"domy": "Dom", "mieszkania": "Mieszkanie", "dzialki": "Działka", "lokale": "Lokal"}[o["typ"]]
    return (
        f'<a class="offer" href="{pref}oferta-{o["id"]}.html" data-tr="{o["tr"]}" data-typ="{o["typ"]}" data-cena="{round(o["cena_n"])}" data-nr="{o["id"]}">'
        f'<div class="ph"><img src="{esc(o["img"])}" alt="{esc(tytul(o))}"{" loading=lazy" if lazy else ""} referrerpolicy="no-referrer" width="800" height="500">'
        f'<span class="tag{" n" if o["tr"] == "wynajem" else ""}">{tag}</span></div>'
        f'<div class="bd"><p class="price">{esc(cena_txt(o))}</p><h3>{esc(krotki(o))}</h3><div class="facts">{fakty}</div></div></a>'
    )


def form(src, label="Proszę o telefon", btn="b-acc", rodzaj=False, msg=None):
    h = (f'<form class="f" action="/api/lead" method="post"><input type="hidden" name="slug" value="{SLUG}"><input type="hidden" name="back" value="/s/{SLUG}">'
         f'<input type="hidden" name="source" value="{src}"><input class="hp" tabindex="-1" autocomplete="off" name="website" aria-hidden="true">')
    if msg:
        h += f'<input type="hidden" name="message" value="{esc(msg)}">'
    if rodzaj:
        h += ('<label class="fld"><span>Co chcesz sprzedać?</span><select name="message"><option>Dom</option><option>Mieszkanie</option>'
              '<option>Działkę</option><option>Lokal lub budynek usługowy</option><option>Chcę wynająć nieruchomość</option></select></label>')
    h += (f'<div class="row2"><label class="fld"><span>Imię</span><input name="name" autocomplete="name" maxlength="120" placeholder="Anna"></label>'
          f'<label class="fld"><span>Telefon</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="40" placeholder="600 100 200"></label></div>'
          f'<button class="b {btn} b-full" type="submit">{label} {I["ARROW"]}</button></form>'
          f'<p class="rodo">Wysyłając formularz, zgadzasz się na kontakt w sprawie zapytania. Administratorem danych jest Biuro Nieruchomości REALNET, szczegóły w <a href="/s/{SLUG}/polityka-prywatnosci">polityce prywatności</a>.</p>')
    return h


# ---------- Strona główna ----------
cats = "".join(
    f'<a class="cat" href="realnet/oferty.html?typ={k}"><span class="ic">{ICO[k]}</span><span><b>{n}</b><small>{CNT[k]} {"oferta" if CNT[k] == 1 else ("oferty" if 2 <= CNT[k] % 10 <= 4 and not 12 <= CNT[k] % 100 <= 14 else "ofert")}</small></span></a>'
    for k, n in TYPY if CNT[k])
WYROZ = sorted(OF, key=lambda o: o.get("dodano") or "", reverse=True)[:6]
oferty = "".join(karta(o, "realnet/") for o in WYROZ)
ceny = [o["cena_n"] for o in OF if o["cena_n"] > 10 and o["tr"] == "kupno"]

TICKS = [
    ("0 zł z góry", "Nie pobieramy opłat na start. Prowizja należy się dopiero po transakcji."),
    ("Ogłoszenie tam, gdzie szukają kupujący", "Duże portale i serwisy z Ponidzia: busko.com.pl, pinczow24.pl, staszow24.pl i inne."),
    ("Dokumenty i notariusz", "Pomagamy skompletować dokumenty i prowadzimy sprawę aż do aktu notarialnego."),
    ("Kredyt dla kupującego", "Współpracujemy z doradcami kredytowymi, więc kupujący szybciej dostaje finansowanie."),
]
ticks = "".join(f'<li>{I["CHECK"]}<div><b>{esc(t)}</b><span>{esc(x)}</span></div></li>' for t, x in TICKS)
KROKI = [
    ("Rozmowa", "Dzwonisz albo zostawiasz numer. Ustalamy, czy chcesz sprzedać, kupić, wynająć czy zamienić."),
    ("Oględziny i oferta", "Oglądamy nieruchomość, robimy zdjęcia i przygotowujemy rzetelne ogłoszenie."),
    ("Promocja i prezentacje", "Ogłoszenie trafia na portale, a my pokazujemy nieruchomość zainteresowanym."),
    ("Umowa u notariusza", "Prowadzimy rozmowy do końca. Prowizja dopiero po podpisaniu umowy."),
]
kroki = "".join(f'<li class="step"><h3>{esc(t)}</h3><p>{esc(x)}</p></li>' for t, x in KROKI)
ZONES = ["Busko-Zdrój", "Solec-Zdrój", "Nowy Korczyn", "Pacanów", "Stopnica", "Wiślica", "Gnojno", "Tuczępy", "Chmielnik",
         "Pińczów", "Jędrzejów", "Staszów", "Kazimierza Wielka"]
zones = "".join(f"<span>{z}</span>" for z in ZONES)
FAQ = [
    ("Ile kosztuje współpraca z biurem?", "Nie pobieramy żadnych opłat z góry. Prowizja należy się tylko wtedy, gdy transakcja zostanie sfinalizowana. Jej wysokość podamy w rozmowie."),
    ("Gdzie pojawi się ogłoszenie mojej nieruchomości?", "Na dużych portalach, takich jak Otodom, Gratka, Morizon czy Adresowo, oraz na portalach regionalnych: busko.com.pl, pinczow24.pl, kazimierza24.pl, jedrzejow.info, staszow24.pl, chmielnik24.pl i w Ponidzie.TV."),
    ("Czy pomożecie z dokumentami?", "Tak. Pomagamy skompletować dokumenty potrzebne do transakcji i współpracujemy z notariuszami oraz prawnikami."),
    ("Na jakim obszarze działacie?", "Głównie w Busku-Zdroju i powiecie buskim, a także w powiatach pińczowskim, jędrzejowskim, staszowskim i kazimierskim."),
    ("Czy mogę przyjść do biura bez umawiania?", "Biuro jest przy ul. Batorego 4, naprzeciwko Banku Spółdzielczego. Dla pewności zadzwoń wcześniej pod 600 785 785."),
]
faq = "".join(f'<details{" open" if i == 0 else ""}><summary>{esc(q)}<i>+</i></summary><p>{esc(a)}</p></details>' for i, (q, a) in enumerate(FAQ))
CENY_DO = [("", "Dowolna"), ("200000", "do 200 tys. zł"), ("400000", "do 400 tys. zł"), ("700000", "do 700 tys. zł"), ("1000000", "do 1 mln zł")]
opt_typ = '<option value="">Wszystkie</option>' + "".join(f'<option value="{k}">{n}</option>' for k, n in TYPY if CNT[k])
opt_cena = "".join(f'<option value="{v}">{n}</option>' for v, n in CENY_DO)
n_wyn = sum(1 for o in OF if o["tr"] == "wynajem")

MAIN = f"""
<section class="hero" aria-label="Wyszukiwarka ofert">
  <div class="hero-ph"><img src="{esc(img.get('uzdrowisko'))}" alt="Busko-Zdrój, okolice biura REALNET" fetchpriority="high" width="1600" height="1000"></div>
  <span class="lbl">Zdjęcie poglądowe</span>
  <div class="w">
    <div class="fade">
      <span class="eb">Biuro nieruchomości · Busko-Zdrój</span>
      <h1>Dom w <em>uzdrowisku</em>, działka na Ponidziu.</h1>
      <p class="lead" style="margin-top:18px">Sprzedajemy, kupujemy i wynajmujemy nieruchomości w Busku-Zdroju i okolicy od 1995 roku. Zobacz aktualne oferty albo zadzwoń.</p>
      <div class="pills"><span>Licencja nr 22057</span><span>Od 1995 roku</span><span>0 zł z góry</span></div>
    </div>
    <form class="search fade d2" id="szukaj" action="realnet/oferty.html" method="get" role="search">
      <h2>Czego <em style="color:#ffb27a">szukasz?</em></h2>
      <div class="seg" role="group" aria-label="Rodzaj transakcji"><button type="button" aria-pressed="true" data-tr="kupno">Kupno</button><button type="button" aria-pressed="false" data-tr="wynajem">Wynajem</button></div>
      <input type="hidden" name="tr" value="kupno">
      <div class="sf">
        <label><small>Rodzaj</small><select name="typ">{opt_typ}</select></label>
        <label><small>Cena</small><select name="max">{opt_cena}</select></label>
      </div>
      <button class="b b-acc b-full" type="submit">{I["SEARCH"]}<span id="ile">Pokaż oferty</span></button>
      <p class="hint">albo zadzwoń: <a href="tel:+48600785785" style="color:#fff;font-weight:600">600 785 785</a></p>
    </form>
    <div class="glass fade d3"><div><b>{N}</b><small>aktualnych ofert</small></div><i></i><div><b><em>1995</em></b><small>na rynku od roku</small></div><i></i><div><b>0 zł</b><small>opłat z góry</small></div></div>
  </div>
</section>

<section aria-labelledby="h-kat">
  <div class="w">
    <span class="eb">Oferty</span>
    <h2 class="h2" id="h-kat">Co Cię <em>interesuje?</em></h2>
    <div class="cats">{cats}</div>
  </div>
</section>

<section class="offers" id="oferty" aria-labelledby="h-of">
  <div class="w">
    <span class="eb">Najnowsze</span>
    <h2 class="h2" id="h-of">Świeże <em>oferty</em></h2>
    <p class="lead">Ostatnio dodane domy, mieszkania i działki. Każda oferta ma pełny opis i galerię zdjęć.</p>
    <div class="olist">{oferty}</div>
    <div class="more"><a class="b b-ink" href="realnet/oferty.html">Zobacz wszystkie {N} ofert {I["ARROW"]}</a></div>
  </div>
</section>

<section id="sprzedaj" aria-labelledby="h-sp">
  <div class="w sell">
    <div>
      <span class="eb">Dla sprzedających</span>
      <h2 class="h2" id="h-sp">Sprzedaj <em>bez opłat</em> na start.</h2>
      <p class="lead">Przygotujemy ofertę, pokażemy nieruchomość i przeprowadzimy Cię przez formalności.</p>
      <ul class="ticks">{ticks}</ul>
    </div>
    <div class="card">
      <h3>Oddzwonimy <em>dziś</em></h3>
      <p class="sub">Zostaw numer, porozmawiamy o Twojej nieruchomości.</p>
      {form("sprzedaj", "Zamów rozmowę", rodzaj=True)}
    </div>
  </div>
</section>

<section class="offers" aria-labelledby="h-kr">
  <div class="w">
    <span class="eb">Jak pracujemy</span>
    <h2 class="h2" id="h-kr">Cztery <em>proste</em> kroki</h2>
    <ol class="steps">{kroki}</ol>
  </div>
</section>

<section id="o-biurze" aria-labelledby="h-ob">
  <div class="w about">
    <div class="photo"><img src="{esc(img.get('ponidzie'))}" alt="Ponidzie, okolice Buska-Zdroju" loading="lazy" width="1200" height="900"><span class="lbl">Zdjęcie poglądowe</span>
      <div class="st"><b>od 1995</b><small>na rynku nieruchomości</small></div></div>
    <div class="txt">
      <span class="eb">O biurze</span>
      <h2 class="h2" id="h-ob">Znamy <em>Ponidzie</em></h2>
      <p class="lead">Biuro Nieruchomości REALNET prowadzi Marek Ciszewski, licencjonowany pośrednik (licencja nr 22057).</p>
      <p style="margin-top:14px">Działamy w Busku-Zdroju i okolicznych gminach. Pośredniczymy w sprzedaży, kupnie, wynajmie i zamianie domów, mieszkań, działek i lokali. Należymy do Małopolskiego Stowarzyszenia Pośredników w Obrocie Nieruchomościami.</p>
      <div class="zones">{zones}</div>
    </div>
  </div>
</section>

<section class="talk" aria-labelledby="h-tk">
  <div class="w"><div class="box">
    <div><h2 id="h-tk">Szukasz czegoś, czego <em>nie ma</em> na liście?</h2><p>Powiedz, czego potrzebujesz. Damy znać, gdy pojawi się pasująca nieruchomość.</p></div>
    <div>{form("rozmowa", "Oddzwońcie do mnie", msg="Szukam nieruchomości - proszę o kontakt")}</div>
  </div></div>
</section>

<section id="pytania" aria-labelledby="h-pyt">
  <div class="w qa">
    <div><span class="eb">Pytania</span><h2 class="h2" id="h-pyt">Zanim <em>zadzwonisz</em></h2><p class="lead">Najczęstsze pytania o współpracę z biurem.</p></div>
    <div class="faq">{faq}</div>
  </div>
</section>

<section id="kontakt" class="offers" aria-labelledby="h-kon">
  <div class="w">
    <span class="eb">Kontakt</span>
    <h2 class="h2" id="h-kon">Zapraszamy <em>do biura</em></h2>
    <ul class="info">
      <li><a href="tel:+48600785785"><span class="ic">{I["PHONE"]}</span><span><small>Telefon</small><b>600 785 785</b></span></a></li>
      <li><a href="tel:+48600786786"><span class="ic">{I["PHONE"]}</span><span><small>Drugi telefon</small><b>600 786 786</b></span></a></li>
      <li><a href="mailto:biuro@realnet.pl"><span class="ic">{I["MAIL"]}</span><span><small>E-mail</small><b>biuro@realnet.pl</b></span></a></li>
      <li><div><span class="ic">{I["PIN"]}</span><span><small>Adres</small><b>ul. Batorego 4, 28-100 Busko-Zdrój</b></span></div></li>
    </ul>
  </div>
</section>
"""

SZUKAJ_JS = """<script>(function(){var O=%s,f=document.getElementById('szukaj');if(!f)return;var ile=document.getElementById('ile');
function n(){var tr=f.tr.value,t=f.typ.value,m=+f.max.value||0;return O.filter(function(o){return o[0]===tr&&(!t||o[1]===t)&&(!m||(o[2]>0&&o[2]<=m))}).length}
function up(){var k=n();ile.textContent=k?('Pokaż '+k+' '+(k===1?'ofertę':(k%%10>=2&&k%%10<=4&&(k%%100<12||k%%100>14)?'oferty':'ofert'))):'Brak ofert - zmień kryteria'}
f.querySelectorAll('.seg button').forEach(function(b){b.addEventListener('click',function(){f.querySelectorAll('.seg button').forEach(function(x){x.setAttribute('aria-pressed',x===b)});f.tr.value=b.dataset.tr;
var m=f.max;m.options[0].text='Dowolna';[].forEach.call(m.options,function(op,i){if(i)op.hidden=b.dataset.tr==='wynajem'});if(b.dataset.tr==='wynajem')m.value='';up()})});
f.addEventListener('change',up);up()})();</script>""" % json.dumps([[o["tr"], o["typ"], round(o["cena_n"])] for o in OF])

s = (ROOT / "szablon.html").read_text()
rep = {"TITLE": "REALNET Nieruchomości Busko-Zdrój - domy, mieszkania, działki", "DESC": f"Biuro Nieruchomości REALNET w Busku-Zdroju. {N} aktualnych ofert: domy, mieszkania, działki i lokale. Od 1995 roku, 0 zł z góry.",
       "P": "", "HOME": "realnet.html", "OFERTY_URL": "realnet/oferty.html", "MAIN": MAIN, "BAR_URL": "realnet/oferty.html", "BAR_LABEL": "Oferty",
       "SCRIPT": SZUKAJ_JS, "I_PHONE": I["PHONE"], "I_MENU": I["MENU"], "I_X": I["X"]}
glowna = s
for k, v in rep.items():
    glowna = glowna.replace("{{" + k + "}}", v)
glowna = glowna.replace("<head>", f'<head>\n<link rel="preload" as="image" href="{esc(img.get("uzdrowisko"))}" fetchpriority="high">', 1)
assert "{{" not in glowna, glowna[glowna.find("{{"):glowna.find("{{") + 40]
OUT.write_text(glowna)


# ---------- Podstrony ----------
def strona(tyt, opis, tresc, plik, bar_url="tel:+48600785785", bar_label="Zadzwoń", script=""):
    h = s
    rep2 = {"TITLE": tyt, "DESC": opis, "P": "../", "HOME": "../realnet.html", "OFERTY_URL": "oferty.html", "MAIN": tresc,
            "BAR_URL": bar_url, "BAR_LABEL": bar_label, "SCRIPT": script, "I_PHONE": I["PHONE"], "I_MENU": I["MENU"], "I_X": I["X"]}
    for k, v in rep2.items():
        h = h.replace("{{" + k + "}}", esc(v) if k in ("TITLE", "DESC") else v)
    assert "{{" not in h
    (SUB / plik).write_text(h)


SUB.mkdir(exist_ok=True)
for f in SUB.glob("*.html"):
    f.unlink()

for o in OF:
    tyt = tytul(o)
    zd = o["zdjecia"] or [o["img"]]
    gal = "".join(
        f'<button class="{"t" if i else ""}" type="button" data-i="{i}" aria-label="Powiększ zdjęcie {i + 1}"><img src="{esc(z)}" alt="{esc(tyt)} - zdjęcie {i + 1}" referrerpolicy="no-referrer"{"" if i == 0 else " loading=lazy"} width="1000" height="625">'
        + (f'<span class="all">Wszystkie zdjęcia ({len(zd)})</span>' if i == 0 and len(zd) > 1 else "") + "</button>"
        for i, z in enumerate(zd[:5]))
    kv = [("Cena", cena_txt(o)), ("Powierzchnia", o["pow"] if o["typ"] != "dzialki" else ""), ("Działka", o["dz"]), ("Pokoje", o["pok"]),
          ("Rok budowy", det(o, "Rok budowy")), ("Miejscowość", o["miasto"])]
    kv_h = "".join(f'<div><small>{k}</small><b>{esc(v)}</b></div>' for k, v in kv[1:] if v)[:4000]
    kv_h = "".join(f'<div><small>{k}</small><b>{esc(v)}</b></div>' for k, v in [x for x in kv[1:] if x[1]][:4])
    sek = ""
    for nazwa, pary in o["szczegoly"].items():
        pary = [(k, v) for k, v in pary if k != "Cena" and v and len(v) < 60]
        if pary:
            sek += f'<h3 class="dh">{esc(nazwa)}</h3><dl class="det">' + "".join(f"<div><dt>{esc(k)}</dt><dd>{esc(v)}</dd></div>" for k, v in pary) + "</dl>"
    cm2 = re.search(r"([\d ]+ zł / m²)", det(o, "Cena"))
    podobne = [x for x in OF if x["id"] != o["id"] and x["typ"] == o["typ"]][:3] or [x for x in OF if x["id"] != o["id"]][:3]
    eb = ("Wynajem" if o["tr"] == "wynajem" else "Sprzedaż") + " · " + dict(TYPY)[o["typ"]][:-1].replace("Dom", "Dom").replace("Mieszkani", "Mieszkanie").replace("Działk", "Działka").replace("Lokal", "Lokal")
    tresc = (
        f'<section class="op-head"><div class="w"><nav class="crumbs" aria-label="Ścieżka"><a href="../realnet.html">Strona główna</a><span>/</span><a href="oferty.html">Oferty</a><span>/</span><span>{esc(o["miasto"])}</span></nav>'
        f'<span class="eb">{esc(eb)}</span><h1>{esc(tyt)}</h1><p class="op-price"><b>{esc(cena_txt(o))}</b><a href="#formularz">Umów oglądanie {I["ARROW"]}</a></p></div></section>'
        f'<section style="padding:0"><div class="w"><div class="gal">{gal}</div></div></section>'
        f'<section style="padding-top:12px"><div class="w op-grid"><div class="op-main"><div class="kv">{kv_h}</div>'
        f'<h2>Opis <em>oferty</em></h2><div class="opis">{o["opis"]}</div>'
        + (f'<h2>Szczegóły</h2>{sek}' if sek else "") +
        f'</div><aside class="side card" id="formularz"><div class="cena">{esc(cena_txt(o))}</div>'
        + (f'<div class="m2">{esc(cm2.group(1).strip())}</div>' if cm2 else "") +
        f'<h3 style="font-size:24px;margin:20px 0 4px">Umów <em>oglądanie</em></h3>'
        + form(f"oferta-{o['id']}", "Proszę o kontakt", msg=f"Pytanie o ofertę nr {o['id']}: {tyt}")
        + f'<div class="ag">{I["PHONE"]}<span>Marek Ciszewski<br><a href="tel:+48600785785">600 785 785</a></span></div></aside></div></section>'
        + f'<section class="offers"><div class="w"><span class="eb">Zobacz też</span><h2 class="h2">Podobne <em>oferty</em></h2><div class="olist">{"".join(karta(x) for x in podobne)}</div>'
        f'<div class="more"><a class="b b-line" href="oferty.html">Wszystkie oferty {I["ARROW"]}</a></div></div></section>'
        '<div class="lb" id="lb" role="dialog" aria-label="Zdjęcia oferty"><button class="lx" type="button" aria-label="Zamknij">&times;</button><button class="lp" type="button" aria-label="Poprzednie">&lsaquo;</button><img alt="" referrerpolicy="no-referrer"><button class="ln" type="button" aria-label="Następne">&rsaquo;</button><div class="lc"></div></div>'
    )
    js = ('<script>(function(){var Z=' + json.dumps(zd) + ',i=0,lb=document.getElementById("lb"),im=lb.querySelector("img"),lc=lb.querySelector(".lc");'
          'function sh(n){i=(n+Z.length)%Z.length;im.src=Z[i];lc.textContent=(i+1)+" / "+Z.length}'
          'document.querySelectorAll(".gal button").forEach(function(b){b.addEventListener("click",function(){sh(+b.dataset.i);lb.classList.add("open");document.body.style.overflow="hidden"})});'
          'function cl(){lb.classList.remove("open");document.body.style.overflow=""}'
          'lb.querySelector(".lx").onclick=cl;lb.querySelector(".lp").onclick=function(){sh(i-1)};lb.querySelector(".ln").onclick=function(){sh(i+1)};'
          'lb.addEventListener("click",function(e){if(e.target===lb)cl()});addEventListener("keydown",function(e){if(!lb.classList.contains("open"))return;if(e.key==="Escape")cl();if(e.key==="ArrowLeft")sh(i-1);if(e.key==="ArrowRight")sh(i+1)});'
          'var x0;lb.addEventListener("touchstart",function(e){x0=e.touches[0].clientX},{passive:true});lb.addEventListener("touchend",function(e){var dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>40)sh(i+(dx<0?1:-1))})})();</script>')
    strona(f"{tyt} | REALNET Busko-Zdrój", f"{eb}, {o['miasto']}. {cena_txt(o)}. Zdjęcia, opis i kontakt z biurem REALNET.", tresc, f"oferta-{o['id']}.html",
           "#formularz", "Umów oglądanie", js)

# Lista ofert z filtrami
chips_tr = '<button class="chip" type="button" data-f="tr" data-v="" aria-pressed="true">Wszystkie</button><button class="chip" type="button" data-f="tr" data-v="kupno" aria-pressed="false">Kupno</button>' \
           + (f'<button class="chip" type="button" data-f="tr" data-v="wynajem" aria-pressed="false">Wynajem <span>{n_wyn}</span></button>' if n_wyn else "")
chips_typ = '<button class="chip" type="button" data-f="typ" data-v="" aria-pressed="true">Każdy rodzaj</button>' + "".join(
    f'<button class="chip" type="button" data-f="typ" data-v="{k}" aria-pressed="false">{n} <span>{CNT[k]}</span></button>' for k, n in TYPY if CNT[k])
lista = (
    '<section class="op-head" style="padding-bottom:0"><div class="w"><nav class="crumbs" aria-label="Ścieżka"><a href="../realnet.html">Strona główna</a><span>/</span><span>Oferty</span></nav>'
    f'<span class="eb">Oferty biura</span><h1>Wszystkie <em>oferty</em></h1><p class="lead">Domy, mieszkania, działki i lokale w Busku-Zdroju i na Ponidziu.</p>'
    f'<div class="filters"><div class="in" role="group" aria-label="Transakcja i rodzaj">{chips_tr}<i style="flex:none;width:1px;background:var(--line-2);margin:6px 4px"></i>{chips_typ}</div>'
    '<div class="sortw"><span id="licz" aria-live="polite"></span><label><span class="sr">Sortuj</span><select id="sort" aria-label="Sortowanie"><option value="nowe">Najnowsze</option><option value="tanie">Najtańsze</option><option value="drogie">Najdroższe</option></select></label></div></div>'
    f'</div></section><section class="offers" style="padding-top:30px"><div class="w"><div class="olist" id="lista">{"".join(karta(o) for o in OF)}</div>'
    '<div class="empty card" id="pusto"><h3>Brak ofert dla tych filtrów</h3><p class="sub">Zmień kryteria albo zostaw numer, a damy znać, gdy pojawi się coś pasującego.</p>'
    '<button class="b b-line" type="button" id="reset" style="margin-top:16px">Pokaż wszystkie</button></div></div></section>'
)
LISTA_JS = """<script>(function(){var q=new URLSearchParams(location.search),st={tr:q.get('tr')||'',typ:q.get('typ')||'',max:+q.get('max')||0},L=document.getElementById('lista'),K=[].slice.call(L.children),o0=K.slice();
function pl(k){return k===1?'oferta':(k%10>=2&&k%10<=4&&(k%100<12||k%100>14)?'oferty':'ofert')}
function run(){var n=0;K.forEach(function(o){var ok=(!st.tr||o.dataset.tr===st.tr)&&(!st.typ||o.dataset.typ===st.typ)&&(!st.max||(+o.dataset.cena>0&&+o.dataset.cena<=st.max));o.hidden=!ok;if(ok)n++});
document.getElementById('licz').textContent=n+' '+pl(n)+(st.max?' do '+(st.max>=1e6?st.max/1e6+' mln':st.max/1e3+' tys.')+' zł':'');document.getElementById('pusto').classList.toggle('on',!n);
document.querySelectorAll('.chip').forEach(function(c){c.setAttribute('aria-pressed',st[c.dataset.f]===c.dataset.v)});
var u=new URLSearchParams();st.tr&&u.set('tr',st.tr);st.typ&&u.set('typ',st.typ);st.max&&u.set('max',st.max);history.replaceState(null,'',u.toString()?'?'+u:location.pathname)}
document.querySelectorAll('.chip').forEach(function(c){c.addEventListener('click',function(){st[c.dataset.f]=c.dataset.v;run()})});
document.getElementById('sort').addEventListener('change',function(){var v=this.value,a=v==='nowe'?o0.slice():K.slice().sort(function(x,y){var p=+x.dataset.cena||1e12,r=+y.dataset.cena||1e12;return v==='tanie'?p-r:(+y.dataset.cena)-(+x.dataset.cena)});a.forEach(function(e){L.appendChild(e)});K=a});
document.getElementById('reset').addEventListener('click',function(){st={tr:'',typ:'',max:0};run()});run();
var pc=document.querySelector('.chip[data-f=typ][aria-pressed=true]'),box=pc&&pc.parentNode;if(box&&pc.dataset.v)box.scrollLeft=pc.offsetLeft-box.offsetWidth/2+pc.offsetWidth/2})();</script>"""
strona("Oferty - REALNET Nieruchomości Busko-Zdrój", f"{N} ofert biura REALNET: domy, mieszkania, działki i lokale w Busku-Zdroju i okolicy.", lista, "oferty.html", "../realnet.html#sprzedaj", "Sprzedaj", LISTA_JS)

print(OUT, len(glowna), "ofert:", N, CNT, "podstrony:", len(list(SUB.glob("*.html"))))
zew = [m for f in [OUT, *SUB.glob("*.html")] for m in re.findall(r'<a [^>]*href="(https?://[^"]+)"', f.read_text())]
assert not zew, f"linki zewnętrzne: {zew[:5]}"

# Zakładka "Zamów tę stronę" na każdej stronie dema (stały element)
import runpy as _r; _r.run_path(str(pathlib.Path(__file__).resolve().parent.parent / "demo-wspolne/lcp.py"))
import runpy as _r; _r.run_path(str(pathlib.Path(__file__).resolve().parent.parent / "demo-wspolne/zamow.py"))

#!/usr/bin/env python3
"""Demo Biuro Konkret, Bielsko-Biała - styl v2 (demo-wspolne/styl2.py, Witek 9.12.2026).
Kolory z marki: czerwień z logo #e01b22, białe menu (logo na białym). Oferty z ich strony (oferty-pelne.json),
zdjęcia skopiowane na nasz serwer (flyilo-stan kopiuj:domy-2), mapa adresów w zdjecia.json.
"""
import json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / "demo-wspolne"))
import styl2

SLUG = "domy-2"
Z = f"/api/zdjecia/{SLUG}/"
PELNE = json.loads((ROOT / "oferty-pelne.json").read_text())
FOTO = json.loads((ROOT / "zdjecia.json").read_text())  # adres na ich stronie -> /api/zdjecia/...

TYTULY = {
    "1145783": "Nowe 2 pokoje przy Sukienniczej 7", "1147327": "3 pokoje, salon od południa",
    "1151698": "Kawalerka z widokiem na Szyndzielnię", "1151672": "3 pokoje z garażem i miejscem postojowym",
    "1150004": "Dom z ogrodem i widokiem na góry", "1146769": "3 pokoje z balkonem, os. Kopernika",
    "1109543": "5 pokoi z balkonem i ogrodem, ul. Pułaskiego", "1136535": "Komfortowy dom w Lipowej",
    "1023570": "2 pokoje z tarasem i ogródkiem, os. Cztery Pory Roku", "1118472": "Gospodarstwo w Bielowicku",
    "1147031": "3 pokoje w odnowionej kamienicy przy Sukienniczej 7", "1108005": "Dom z klimatem na dużej działce",
    "1119102": "Dom w rejonie Błoni, ul. Jemiołowa", "1116109": "Nowy bliźniak w Straconce", "1137378": "Dom z ogrodem w Kozach",
}
KOLEJ = ["1145783", "1147327", "1151698", "1151672", "1150004", "1146769"]


def liczba(s):
    try:
        return float(re.sub(r"[^\d,.]", "", s or "").replace(",", ".") or 0)
    except ValueError:
        return 0.0


def m2(v):
    v = (v or "").replace("\xa0", " ").strip()
    return re.sub(r"\s*m(²|2)?$", " m²", v) if v else ""


OF = []
for oid in KOLEJ + [k for k in PELNE if k not in KOLEJ]:
    o = PELNE.get(oid)
    if not o:
        continue
    d = o["szczegoly"]
    zd = [FOTO[u + "_2000_2000_1_0_0.jpg"] for u in o["zdjecia"][:4] if (u + "_2000_2000_1_0_0.jpg") in FOTO]
    if not zd:
        continue
    najem = "wynajem" in o["typ"]
    c = (o["cena"] or "").replace("\xa0", " ").strip()
    cena = (c + " / mies." if najem else c) if liczba(c) >= 10 else "Cena na zapytanie"
    sp = [("Powierzchnia", m2(d.get("Powierzchnia użytkowa") or d.get("Powierzchnia")))]
    if d.get("Liczba pokoi"):
        sp.append(("Pokoje", d["Liczba pokoi"]))
    dl = list(sp)
    if d.get("Powierzchnia działki"):
        dl.append(("Działka", m2(d["Powierzchnia działki"])))
    elif d.get("Piętro"):
        dl.append(("Piętro", d["Piętro"]))
    if re.fullmatch(r"\d{4}", d.get("Rok budowy", "")):
        dl.append(("Rok budowy", d["Rok budowy"]))
    if d.get("Symbol oferty"):
        dl.append(("Symbol", d["Symbol oferty"]))
    OF.append(dict(id=oid, title=TYTULY.get(oid) or f'{o["typ"]}, {o["loc"]}', place=o["loc"], price=cena,
                   note="" if liczba(c) >= 10 else "zadzwoń, podamy cenę", tag="Wynajem" if najem else "Sprzedaż",
                   k="rent" if najem else "sale", specs=sp, dl=dl, zdjecia=zd, desc=styl2.akapity(o["opis"])))

C = dict(
    key="konkret",
    uklad=dict(hero="split-jasny", oferty="duze", uslugi="akordeon", kroki="karty", faq="srodek", kontakt="karty", ksztalt="kwadrat", tlo="cieply", wyroznij="Prowadzi biuro", kolejnosc=["oferty", "zalety", "uslugi", "kroki", "pas", "faq"]), slug=SLUG, name="Biuro Konkret", tel="+48501120170", tel_h="501 120 170", mail="biurokonkret@biurokonkret.com",
    logo=FOTO.get("https://biurokonkret.com/grafika/logo-header.png"), logo_bg="#ffffff", logo_h=46, logo_w=150,
    br="#e01b22", br_dk="#b5121a", br_tx="#c4141b", br_on_dk="#ff5a5f", br_soft="#fdeceb",
    fd="playfair-display", fb="inter", wd=600, ls="-.02em",
    title="Biuro Konkret Bielsko-Biała - nieruchomości na sprzedaż i wynajem, na zamówienie",
    desc="Biuro nieruchomości w centrum Bielska-Białej. Mieszkania i domy na sprzedaż i wynajem, szukanie na zamówienie, najem okazjonalny. Zadzwoń: 501 120 170.",
    hero=dict(img=Z + "ab17513d89b9da024325.webp", alt="Beskidy nad Bielskiem-Białą", pogladowe=True, lab="Bielsko-Biała i Beskidy",
              h1='Nieruchomości <span class="hl">na indywidualne zamówienie</span>',
              p="Biuro nieruchomości w centrum Bielska-Białej. Sprzedajemy i wynajmujemy, a czego nie ma w ofercie, znajdziemy dla Ciebie."),
    stats=[(str(len(OF)), "aktualnych ofert"), ("2657", "nr licencji pośrednika"), ("3", "licencje i certyfikaty w zespole")],
    oferty=OF, oferty_max=6, oferty_h="Aktualne oferty",
    oferty_p="Mieszkania w odnowionej kamienicy przy Sukienniczej, domy pod Bielskiem i mieszkania na wynajem.",
    tabs=[("*", "Wszystkie"), ("sale", "Sprzedaż"), ("rent", "Wynajem")],
    zalety=[("star", "Agnieszka Kowalska", "Prowadzi biuro. Pośrednik, zarządca nieruchomości i certyfikowany doradca rynku nieruchomości.", "nr 2657", "licencja pośrednika"),
            ("shield", "Zadania szczególne", "Zarządca sądowy (przymusowy) i kurator spadków nieobjętych.", "nr 292", "zarządca sądowy"),
            ("key", "Jakub Waluś", "Licencjonowany pośrednik. Oglądania, prezentacje i prowadzenie transakcji.", "nr 29397", "licencja pośrednika")],
    zalety_h="Ludzie z uprawnieniami", zalety_lab="Zespół", zalety_p="Z każdym klientem rozmawiamy osobiście i konkretnie. Za każdą umową stoją licencje i certyfikaty.",
    uslugi=[("home", "Sprzedaż", "Mieszkania, domy, działki, lokale, hale i kamienice."),
            ("key", "Wynajem", "Znajdujemy najemców dla mieszkań, domów, lokali i hal."),
            ("shield", "Najem okazjonalny", "Umowa, która lepiej chroni właściciela. Wyjaśnimy, jakie dokumenty są potrzebne."),
            ("search", "Na zamówienie", "Opisz, czego szukasz, a znajdziemy to dla Ciebie."),
            ("build", "Zarządzanie", "Licencja zarządcy. Zadbamy o Twoją nieruchomość."),
            ("chat", "Doradztwo", "Certyfikowany doradca rynku nieruchomości.")],
    uslugi_h="Wszystko przy nieruchomości", uslugi_p="Działamy w Bielsku-Białej i okolicy: od Jaworza, Kóz i Wilkowic po Jasienicę, Czernichów i Cieszyn.",
    uslugi_img=Z + "47ade9c6c3ce0198d8ba.webp", uslugi_alt="Kamienica w Bielsku-Białej", uslugi_pg=True,
    kroki=[("Rozmowa", "Dzwonisz albo zostawiasz numer. Mówisz, co chcesz sprzedać, wynająć lub kupić."),
           ("Oględziny", "Poznajemy nieruchomość albo Twoje oczekiwania i ustalamy zasady współpracy."),
           ("Oferta i prezentacje", "Przygotowujemy ogłoszenie ze zdjęciami i pokazujemy nieruchomość zainteresowanym."),
           ("Umowa", "Wspieramy Cię w negocjacjach i przy podpisaniu umowy sprzedaży lub najmu.")],
    faq=[("Ile kosztuje usługa pośrednictwa?", "Wynagrodzenie zależy od rodzaju nieruchomości i zakresu współpracy. Szczegóły podamy w rozmowie, zanim podpiszesz umowę."),
         ("Czy pomagacie w najmie okazjonalnym?", "Tak. Wiele naszych ofert wynajmu to najem okazjonalny. Wyjaśnimy, jakie dokumenty są potrzebne i jak przebiega taka umowa."),
         ("Czy możecie znaleźć dla mnie konkretną nieruchomość?", "Tak, szukamy nieruchomości na indywidualne zamówienie. Wystarczy, że opiszesz, czego potrzebujesz."),
         ("Na jakim terenie działacie?", "Głównie w Bielsku-Białej i powiecie bielskim, a także w okolicznych miejscowościach, np. w Kozach, Jasienicy, Czernichowie czy Cieszynie."),
         ("Jak szybko sprzedam lub wynajmę nieruchomość?", "To zależy od lokalizacji, stanu nieruchomości i ceny. Po oględzinach powiemy, czego realnie można się spodziewać.")],
    band=dict(h="Nie ma tu tego, czego szukasz?", p="Opisz nam swoją wymarzoną nieruchomość. Znajdziemy ją na zamówienie.", img=OF[2]["zdjecia"][0] if len(OF) > 2 else Z + "ab17513d89b9da024325.webp"),
    biura=[("Bielsko-Biała", "ul. Bohaterów Warszawy 1A<br>43-300 Bielsko-Biała<br>Agnieszka Kowalska: 501 120 170<br>Jakub Waluś: 533 630 772")],
    lead_opts=["Chcę kupić", "Chcę sprzedać", "Chcę wynająć mieszkanie", "Mam nieruchomość do wynajęcia", "Szukam na zamówienie"],
    admin="Biuro Konkret, Agnieszka Kowalska", stopka="Biuro nieruchomości w Bielsku-Białej. Sprzedaż, wynajem, najem okazjonalny i szukanie na zamówienie.",
    legal="Biuro Konkret, Agnieszka Kowalska, ul. Bohaterów Warszawy 1A, 43-300 Bielsko-Biała.",
    lic="Licencja pośrednika nr 2657 i nr 29397.",
    nav=[("oferty", "Oferty"), ("uslugi", "Usługi"), ("zalety", "Zespół"), ("pytania", "Pytania"), ("kontakt", "Kontakt")],
)
styl2.zbuduj(C)

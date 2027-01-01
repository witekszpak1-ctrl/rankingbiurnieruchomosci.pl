"""Cennik i cechy firmy odczytane z jej strony (krok "details"). Deterministycznie: bez LLM i bez płatnych API.

Cechy to krótkie informacje ważne dla klienta, inne w każdej branży (gwarancja, auto zastępcze, KSeF...). Listę
kluczy i wzorców trzyma packages/verticals/<branża>/vertical.yaml (traits), etykiety portal w apps/web/portals.

Cennik: podstrona firmy, która z adresu albo tekstu odnośnika wygląda na cennik i faktycznie zawiera ceny. Pozycje
przepisujemy dosłownie (nazwa i zapis ceny jak na stronie), nic nie przeliczamy.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from urllib.parse import unquote, urlsplit

from bs4 import BeautifulSoup

from .bundle import redact_contacts
from .urls import canonical_url, registrable_domain, safe_join

MAX_ROWS = 20
MIN_PLN_AMOUNTS = 3
# Kwoty od tej wielkości to ceny nieruchomości albo dotacje, nie cennik usług.
MAX_SERVICE_PRICE = 100_000

# Odnośnik do cennika: słowo w adresie albo w tekście odnośnika.
_PRICE_URL = re.compile(r"cennik|price-?list|/pricing|/prices(?:[-_/.?]|$)|/ceny(?:[-_/.]|$)|stawki|prowizj", re.I)
_PRICE_ANCHOR = re.compile(r"cennik|^\s*(?:nasze\s+)?ceny\b|^\s*stawki\b|price ?list|prowizj", re.I)
# Strony, które o cenach tylko piszą: wpisy, poradniki, dotacje, regulaminy, ogłoszenia.
_NOT_PRICE = re.compile(
    r"blog|aktualno|artyku|porad|/news|polityk|regulamin|prywatn|dotacj|dofinansow|kredyt|ofert[ay]/|"
    r"ceny?-(?:mieszka|nieruchomosc|dom[oó]w|dzia[lł]|transakc|ofertow|za-m)|"  # statystyki cen nieruchomości
    r"kontakt|ogloszen|nieruchomosc\.|/property|/listing|szukaj", re.I)
_SKIP_FILE = re.compile(r"\.(?:jpe?g|png|gif|webp|svg|pdf|zip|docx?|xlsx?|mp4)(?:\?|$)", re.I)

_NUM = r"\d{1,3}(?:[  .]\d{3})+(?:,\d{1,2})?|\d{1,6}(?:[.,]\d{1,2})?"
_CUR = r"(?:zł(?:otych)?|zl\b|PLN)"
_UNIT = (
    r"(?:\s?/\s?|\s+za\s+)(?:1\s?)?(?:rbh|h\b|godz(?:in[aęy]|\.)?|m2|m²|m3|m³|mkw\.?|mb\b|szt(?:uk[aęi]|\.)?|km\b|"
    r"mies(?:iąc|ięcznie|\.)?|mc\b|osob[aęy]|kurs|dobę|doba|dzień|komplet|kpl\.?|opon[aęy]|koło|dokument\w*)"
)
_TAX = r"(?:\s?(?:netto|brutto|\+\s?VAT))"
_PRICE = re.compile(
    rf"(?:(?:od|już od|ok\.|około)\s+)?(?<![\d.,])(?:{_NUM})(?:\s?{_CUR})?"
    rf"(?:\s?(?:-|–|—|do)\s?(?:{_NUM}))?\s?{_CUR}{_TAX}?(?:{_UNIT})?{_TAX}?",
    re.I,
)
_PERCENT = re.compile(r"(?<![\d.,])\d{1,2}(?:[.,]\d{1,2})?\s?%")
_NEGATION = re.compile(r"\b(?:nie|bez|brak)\s+(?:\w+\s+){0,2}$", re.I)
# Pytanie ("Czy mogę umówić się online?") to jeszcze nie deklaracja firmy.
_QUESTION = re.compile(r"^[^.!?]{0,60}\?")
# Napisy z przycisków nie są nazwą usługi.
_BUTTON = re.compile(r"^(?:zarezerwuj|zam[óo]w|zadzwo[ńn]|sprawd[źz]|wybierz|um[óo]w|kup|dowiedz|wi[ęe]cej|zobacz|kontakt|napisz|wy[śs]lij|od|cena|koszt|razem|suma|netto|brutto)\b[^,]{0,20}$", re.I)


def _haystack(url: str) -> str:
    """Ścieżka adresu bez parametrów: w parametrach bywa tytuł ogłoszenia ("0% prowizji"), nie nazwa podstrony."""
    return unquote(urlsplit(url).path)


def price_page_urls(links: list[tuple[str, str]], base_url: str, limit: int = 2) -> list[str]:
    """Podstrony tej samej domeny wyglądające na cennik, najpewniejsze pierwsze ("cennik" przed resztą)."""
    base = registrable_domain(base_url)
    scored: dict[str, int] = {}
    for href, anchor in links:
        if not href or href.startswith(("mailto:", "tel:", "javascript:", "#")):
            continue
        absolute = safe_join(base_url, href)
        if registrable_domain(absolute) != base or _SKIP_FILE.search(absolute):
            continue
        path = _haystack(absolute)
        # Strona główna to nie podstrona z cennikiem.
        if path.strip("/") == "" or _NOT_PRICE.search(path):
            continue
        # Długi tekst odnośnika to tytuł ogłoszenia albo artykułu, nie pozycja menu.
        anchor = _clean(anchor or "")
        anchor = anchor if len(anchor) <= 40 else ""
        score = (2 if _PRICE_URL.search(path) else 0) + (2 if _PRICE_ANCHOR.search(anchor) else 0)
        if "cennik" in f"{path} {anchor}".lower():
            score += 2
        if score:
            url = canonical_url(absolute)
            scored[url] = max(scored.get(url, 0), score)
    return [u for u, _ in sorted(scored.items(), key=lambda i: (-i[1], len(i[0]), i[0]))][:limit]


def _clean(text: str) -> str:
    return " ".join(text.replace(" ", " ").split())


def _label(text: str) -> str:
    label = re.sub(r"^(?:\d{1,2}[.)]\s+|[^\w(]+)", "", _clean(text)).strip(" .:;|-–—…•*>")
    label = re.sub(r"(?:\s*(?:\.{2,}|…|cena|koszt))+$", "", label, flags=re.I).strip(" .:;|-–—")
    # Cena bywa w nawiasie ("do 100 km = 2 zł/km"): domykamy albo usuwamy osierocony nawias.
    if label.count("(") > label.count(")"):
        label = label[:-1].rstrip() if label.endswith("(") else f"{label})"
    return label


# "Mediana ceny za m² w Warszawie 15 810 zł" to statystyka rynku, nie stawka firmy.
_STATISTIC = re.compile(r"\bmedian\w*|\b[śs]redni\w*\s+cen\w*\s+(?:\w+\s+){0,2}(?:za\s+m|mieszka|nieruchomo|dom[oó]w|dzia[lł])", re.I)


def _good_label(label: str) -> bool:
    return not _STATISTIC.search(label) and (3 <= len(label) <= 90 and len(re.findall(r"[^\W\d_]", label)) >= 3 and not _PRICE.search(label)
            and not label[0].isdigit() and not _BUTTON.match(label))


def _service_price(price: str) -> bool:
    """Czy pierwsza kwota zapisu wygląda na cenę usługi."""
    number = re.search(r"\d[\d \u00a0.]*(?:,\d{1,2})?", price)
    if not number:
        return False
    digits = re.sub(r"[ \u00a0]|\.(?=\d{3})", "", number.group(0)).replace(",", ".").rstrip(".")
    try:
        return float(digits) < MAX_SERVICE_PRICE
    except ValueError:
        return False


def price_rows(html: str, limit: int = MAX_ROWS) -> list[dict]:
    """Pozycje cennika: [{"label": nazwa usługi, "price": zapis ceny ze strony}]. Z tabel, list i krótkich akapitów."""
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "noscript", "template", "svg", "form", "select", "nav", "header", "footer"]):
        tag.decompose()
    rows: list[dict] = []
    seen: set[tuple[str, str]] = set()

    def add(label: str, price: str) -> None:
        label, price = redact_contacts(_label(label)), _clean(price)
        key = (label.lower(), price.lower())
        if _good_label(label) and len(price) <= 40 and _service_price(price) and key not in seen and "[telefon]" not in label:
            seen.add(key)
            rows.append({"label": label, "price": price})

    for tr in soup.find_all("tr"):
        cells = [_clean(c.get_text(" ")) for c in tr.find_all(["td", "th"], recursive=False)]
        cells = [c for c in cells if c]
        if len(cells) < 2:
            continue
        priced = [c for c in cells[1:] if _PRICE.search(c)]
        # Kilka cen w jednej komórce to sklejone pozycje: nie wiadomo, która dotyczy czego.
        if priced and not _PRICE.search(cells[0]) and len(_PRICE.findall(priced[0])) == 1:
            match = _PRICE.search(priced[0])
            add(cells[0], priced[0] if len(priced[0]) <= 40 else match.group(0))
        tr.decompose()

    blocks = ["li", "p", "div", "dd", "dt", "h2", "h3", "h4", "h5", "h6"]
    heading = ""
    for tag in soup.find_all(blocks):
        if tag.find(blocks + ["ul", "ol", "table"]):
            continue
        text = _clean(tag.get_text(" "))
        if not text or len(text) > 140:
            heading = ""
            continue
        matches = list(_PRICE.finditer(text))
        if not matches:
            heading = text
            continue
        if len(matches) == 1:
            match = matches[0]
            before, after = _label(text[: match.start()]), _label(text[match.end():])
            if _good_label(before):
                add(before, match.group(0))
            elif (not before or _BUTTON.match(before)) and _good_label(after):
                add(after, match.group(0))
            elif heading and (not before or _BUTTON.match(before)) and (not after or _BUTTON.match(after)):
                add(heading, match.group(0))
        heading = ""
    # Ta sama nazwa z różnymi cenami znaczy, że zgubiliśmy kontekst (np. rodzaj auta): takich pozycji nie pokazujemy.
    prices_by_label: dict[str, set[str]] = {}
    for row in rows:
        prices_by_label.setdefault(row["label"].lower(), set()).add(row["price"].lower())
    return [row for row in rows if len(prices_by_label[row["label"].lower()]) == 1][:limit]


def visible_text(html: str) -> str:
    """Tekst strony do szukania cech: bez skryptów i list wyboru w formularzach (to nie są deklaracje firmy)."""
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "noscript", "template", "svg", "select", "option"]):
        tag.decompose()
    return _clean(soup.get_text(" "))


def amounts_count(text: str) -> int:
    """Ile różnych zapisów ceny usługi w złotych jest w tekście."""
    return len({_clean(m.group(0)).lower() for m in _PRICE.finditer(text) if _service_price(m.group(0))})


def is_price_page(url: str, text: str, percent_counts: bool = False) -> bool:
    """Czy pobrana podstrona (wybrana jako cennik) naprawdę podaje ceny. percent_counts: branże rozliczające się
    prowizją (nieruchomości), gdzie cennik to często stawki procentowe."""
    if _haystack(url).strip("/") == "" or _NOT_PRICE.search(_haystack(url)):
        return False
    if amounts_count(text) >= MIN_PLN_AMOUNTS:
        return True
    return percent_counts and len(_PERCENT.findall(text)) >= 1 and bool(re.search(r"prowizj|wynagrodzeni", text, re.I))


@dataclass
class Page:
    url: str
    text: str
    html: str = ""


@dataclass
class Details:
    features: list[dict] = field(default_factory=list)
    price_url: str | None = None
    price_rows: list[dict] = field(default_factory=list)


def find_features(pages: list[Page], patterns: dict[str, list[str]]) -> list[dict]:
    """Cechy z pierwszym dosłownym cytatem i adresem strony. Trafienie po przeczeniu albo w pytaniu się nie liczy.
    Wzorzec zaczynający się od "!" wyklucza trafienie, gdy pasuje w jego otoczeniu (np. gwarancja producenta)."""
    found: list[dict] = []
    for key, expressions in patterns.items():
        compiled = [re.compile(e, re.I) for e in expressions if not e.startswith("!")]
        excluded = [re.compile(e[1:], re.I) for e in expressions if e.startswith("!")]
        hit = None
        for page in pages:
            text = _clean(page.text)
            for expression in compiled:
                for match in expression.finditer(text):
                    if _NEGATION.search(text[max(0, match.start() - 30) : match.start()]):
                        continue
                    if _QUESTION.match(text[match.end() : match.end() + 61]):
                        continue
                    if any(e.search(text[max(0, match.start() - 60) : match.end() + 60]) for e in excluded):
                        continue
                    start, end = max(0, match.start() - 60), min(len(text), match.end() + 60)
                    hit = {"key": key, "quote": redact_contacts(text[start:end]), "url": page.url}
                    break
                if hit:
                    break
            if hit:
                break
        if hit:
            found.append(hit)
    return found


def read_details(
    pages: list[Page], price_candidates: list[str], patterns: dict[str, list[str]], percent_counts: bool = False
) -> Details:
    """pages: wszystkie pobrane strony firmy; price_candidates: adresy, które mogą być cennikiem (w kolejności)."""
    details = Details(features=find_features(pages, patterns))
    by_url = {canonical_url(p.url): p for p in pages}
    for url in price_candidates:
        page = by_url.get(canonical_url(url))
        if page and is_price_page(page.url, page.text, percent_counts):
            details.price_url = page.url
            details.price_rows = price_rows(page.html)
            break
    return details

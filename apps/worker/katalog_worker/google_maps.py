"""Ocena i liczba opinii firmy z Map Google przez LiteScrape (zastępuje Google Places API, które było za drogie).

Jedno zapytanie na firmę: wyszukanie miejsca w Mapach (nazwa, "biuro nieruchomości", miasto; wynik to lista
local_results albo, gdy Google od razu otwiera jedno miejsce, place_results). Zapisujemy tylko średnią ocenę, liczbę
opinii, place_id i link do Map. Treści opinii, autorów ani odpowiedzi firm nie pobieramy i nie przechowujemy
(decyzja właściciela 2.12.2026). Wynik przyjmujemy tylko wtedy, gdy strona firmy w Mapach wskazuje tę samą domenę
co firma albo nazwa jest wyraźnie podobna. Lepiej nie pokazać oceny, niż pokazać cudzą.
"""

from __future__ import annotations

from dataclasses import dataclass
from urllib.parse import quote

from .litescrape import LiteScrapeClient, LiteScrapeError, LiteScrapeUnavailable
from .urls import registrable_domain


@dataclass
class PlaceResult:
    place_id: str | None = None
    rating: float | None = None
    rating_count: int | None = None
    maps_url: str | None = None
    status: str = "ok"  # ok | not_found | error
    http_status: int | None = None
    unavailable: bool = False  # klucz odrzucony albo brak salda: nie wysyłamy kolejnych zapytań


def pick_place(places: list[dict], domain: str | None, name_ok) -> dict | None:
    """Pierwsze miejsce z tą samą domeną strony, a gdy żadne jej nie ma, pierwsze o pasującej nazwie bez strony."""
    open_places = [p for p in places if isinstance(p, dict) and not p.get("permanently_closed") and p.get("place_id")]
    for place in open_places:
        site = place.get("website")
        if domain and site and registrable_domain(site) == domain:
            return place
    for place in open_places:
        if name_ok(place.get("title") or "") and not place.get("website"):
            return place
    return None


def maps_url(title: str, place_id: str) -> str:
    """Oficjalny format linku do miejsca w Mapach Google (Maps URLs)."""
    return f"https://www.google.com/maps/search/?api=1&query={quote(title or 'miejsce')}&query_place_id={quote(place_id)}"


def _rating(value) -> float | None:
    return round(float(value), 1) if isinstance(value, (int, float)) and 1 <= value <= 5 else None


def fetch_place(client: LiteScrapeClient, name: str, city: str, website: str | None, name_ok,
                label: str = "biuro nieruchomości") -> PlaceResult:
    try:
        data = client.maps_search(f"{name} {label} {city}")
    except LiteScrapeError as exc:
        return PlaceResult(status="error", http_status=exc.status, unavailable=isinstance(exc, LiteScrapeUnavailable))
    places = data.get("local_results") if isinstance(data.get("local_results"), list) else []
    # Jednoznaczne zapytanie: Google od razu otwiera jedno miejsce (place_results zamiast listy).
    if isinstance(data.get("place_results"), dict):
        places = [data["place_results"], *places]
    domain = registrable_domain(website) if website else None
    place = pick_place(places, domain, name_ok)
    if not place:
        return PlaceResult(status="not_found")
    count = place.get("reviews")
    return PlaceResult(
        place_id=place["place_id"],
        rating=_rating(place.get("rating")),
        rating_count=count if isinstance(count, int) and not isinstance(count, bool) and count >= 0 else None,
        maps_url=maps_url(place.get("title") or name, place["place_id"]),
    )

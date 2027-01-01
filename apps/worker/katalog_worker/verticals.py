"""Ładowanie konfiguracji branży (vertical pack) z packages/verticals/<slug>/vertical.yaml."""

from __future__ import annotations

from pathlib import Path

import yaml
from pydantic import BaseModel, Field, field_validator, model_validator

from .config import repo_root


class RegistryConfig(BaseModel):
    pkd: list[str] = Field(default_factory=list)
    expected_pkd: list[str] = Field(default_factory=list)


class SearchConfig(BaseModel):
    country: str = "pl"
    language: str = "pl"
    synonyms: list[str]
    specializations: list[str] = Field(default_factory=list)
    templates: list[str]
    max_queries_per_city: int = 40
    # Frazy wyszukiwania miasta w kolejce panelu (discover-queue); {city} i {district} podstawia kod.
    # Puste = trzy pierwsze synonimy w postaci "{synonym} {city}".
    city_phrases: list[str] = Field(default_factory=list)
    # Frazy dokładnego przeszukania dużego miasta (więcej stron wyników). Puste = city_phrases.
    deep_phrases: list[str] = Field(default_factory=list)
    # Fraza na dzielnicę przy dokładnym przeszukaniu, np. "biuro nieruchomości {city} {district}". Puste = bez dzielnic.
    district_phrase: str | None = None
    # Fraza branży dopisywana do nazwy firmy w zapytaniu do Map Google. Puste = pierwszy synonim.
    maps_phrase: str | None = None

    def core_phrases(self) -> list[str]:
        return self.city_phrases or [f"{s} {{city}}" for s in self.synonyms[:3]]

    def deep_core_phrases(self) -> list[str]:
        return self.deep_phrases or self.core_phrases()

    def maps_label(self) -> str:
        return self.maps_phrase or (self.synonyms[0] if self.synonyms else "")


GEO_INTENTS = frozenset({"recommendation", "price", "comparison"})
_GEO_PLACEHOLDERS = {"{loc}", "{city}"}


class GeoPrompt(BaseModel):
    """Szablon pytania pomiaru AI. {loc} = miejscownik z przyimkiem ("we Wrocławiu"), {city} = mianownik."""

    intent: str
    with_loc: str   # z miejscownikiem ({loc}) albo mianownikiem ({city}); używany, gdy znamy miejscownik miasta
    without: str    # forma bez przyimka, tylko {city}; używana dla miast spoza słownika miejscowników

    @model_validator(mode="after")
    def _check(self) -> "GeoPrompt":
        import re

        if self.intent not in GEO_INTENTS:
            raise ValueError(f"geo_prompts: nieznana intencja {self.intent!r} (dozwolone: {', '.join(sorted(GEO_INTENTS))})")
        for label, text in (("with_loc", self.with_loc), ("without", self.without)):
            if not text.strip() or any(d in text for d in "\u2013\u2014"):
                raise ValueError(f"geo_prompts.{label}: pusty tekst albo długi myślnik: {text!r}")
            unknown = set(re.findall(r"\{[^}]*\}", text)) - _GEO_PLACEHOLDERS
            if unknown:
                raise ValueError(f"geo_prompts.{label}: nieznane znaczniki {sorted(unknown)} w {text!r}")
        if "{loc}" not in self.with_loc and "{city}" not in self.with_loc:
            raise ValueError(f"geo_prompts.with_loc musi zawierać {{loc}} albo {{city}}: {self.with_loc!r}")
        if "{city}" not in self.without or "{loc}" in self.without:
            raise ValueError(f"geo_prompts.without musi zawierać {{city}} i nie może zawierać {{loc}}: {self.without!r}")
        return self


class GeoRanking(BaseModel):
    """Cykliczny pomiar widoczności w AI: fraza rankingowa (do niej dokładamy miasto albo województwo) i domena
    naszego portalu, której szukamy w odpowiedziach."""

    phrase: str
    domain: str


class PublicationConfig(BaseModel):
    min_facts: int = 6
    # Bramka "sprawdzone": wpis jest publikowany dopiero, gdy firma ma sprawdzone logo/zdjęcie i oceny Google (sprawdzone,
    # nie: znalezione). Brak wartości = domyślnie włączona dla nowych branż, wyłączona dla nieruchomości.
    # Nadpisanie bez zmiany pliku: ustawienie publish_require_checks_<branża> (true/false) w tabeli settings.
    require_checks: bool | None = None
    # Miasto ze strony firmy (adres, potem wzmianka o mieście wyszukiwania) przed siedzibą z rejestru. Dla branż, w których
    # siedziba to często mieszkanie albo biuro rachunkowe (gabinety lekarzy). Domyślnie rejestr pierwszy, jak dotąd.
    city_from_site: bool = False
    # Wyrażenie regularne (bez rozróżniania wielkości liter): wpis, którego opis do niego pasuje, nie jest publikowany.
    # Kliniki: salony kosmetyczne (decyzja właściciela 31.12.2026: na portalu ich nie ma).
    exclude_description: str | None = None


class RankingConfig(BaseModel):
    weights: dict[str, float] = Field(default_factory=dict)


class VerticalConfig(BaseModel):
    slug: str
    name: str
    domain: str | None = None
    registry: RegistryConfig = Field(default_factory=RegistryConfig)
    keywords: list[str]
    search: SearchConfig
    publication: PublicationConfig = Field(default_factory=PublicationConfig)
    pricing: dict = Field(default_factory=dict)
    ranking: RankingConfig = Field(default_factory=RankingConfig)
    # Domeny branżowe, które nigdy nie są stroną jednej firmy (domena -> etykieta), dokładane do DEFAULT_BLOCKLIST.
    blocklist: dict[str, str] = Field(default_factory=dict)
    # Pytania pomiaru widoczności w AI (GeoTrace). Puste = pomiar tej branży niemożliwy (geo_measure zgłosi błąd).
    geo_prompts: list[GeoPrompt] = Field(default_factory=list)
    geo_ranking: GeoRanking | None = None
    # Cechy rozpoznawane na stronie firmy (krok "details"): klucz -> wzorce (re, bez rozróżniania wielkości liter).
    traits: dict[str, list[str]] = Field(default_factory=dict)


def verticals_dir() -> Path:
    return repo_root() / "packages" / "verticals"


def vertical_path(slug: str, name: str, base_dir: Path | None = None) -> Path:
    """Plik z pakietu branży (cities.txt, districts.json, prompts/...): packages/verticals/<slug>/<name>."""
    return (base_dir or verticals_dir()) / slug / name


def load_vertical(slug: str, base_dir: Path | None = None) -> VerticalConfig:
    path = (base_dir or verticals_dir()) / slug / "vertical.yaml"
    if not path.exists():
        raise FileNotFoundError(f"Brak konfiguracji branży: {path}")
    return VerticalConfig.model_validate(yaml.safe_load(path.read_text(encoding="utf-8")))

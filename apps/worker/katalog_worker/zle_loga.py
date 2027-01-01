"""Obrazki obejrzane przez człowieka i uznane za błędne logo (zdjęcie, flaga, ikona, znak innej firmy).

Trzymamy skróty adresów, a nie same adresy, bo repozytorium jest publiczne. Nowy wpis: `python -m katalog_worker.zle_loga URL`
i dopisanie wyniku do listy. Rozmiar i parametry nie mają znaczenia: liczy się plik."""

from __future__ import annotations

import hashlib
import re
from urllib.parse import parse_qs, urlsplit


def logo_key(url: str) -> str:
    """Skrót pliku obrazka: bez parametrów i rozmiaru; przy pośredniku Next.js (/_next/image) plik z parametru url."""
    parts = urlsplit(url)
    if parts.path.endswith("/_next/image"):
        inner = parse_qs(parts.query).get("url", [""])[0]
        if inner:
            parts = urlsplit(inner)
    path = re.sub(r"-\d+x\d+(?=\.\w+$)", "", parts.path)
    if (parts.hostname or "").endswith("wixstatic.com"):
        path = path.split("/v1/")[0]
    host = (parts.hostname or "").removeprefix("www.")
    return hashlib.sha256(f"{host}{path}".encode()).hexdigest()[:16]


BAD_LOGOS = frozenset("""
    0bdf65208ed5d906
    26ccbc8b8266c5ff
    2bb609593f503a19
    3a4a64040905cddc
    3ba03e5934bbc321
    3d29613163e9cc47
    4a15aeecda6f44c1
    4db65b9553b1d139
    5bbbf7f4a0e9b234
    6107e627829cd50b
    652d7a0e77506d10
    9254ac0909ccc7ee
    a0095a604a49bbe8
    a39f13920f6f6dc4
    a3a1345ce5c31dc5
    b398b3c9ff1ca088
    c28dec896c06593b
    c3be380f8f2cdc96
    c9b32bd4272dd8b9
    e040f2b0c678b3d3
    e34ab264bc06bec0
    e8f32905105744f9
    eb88ca826477e094
""".split())


def is_bad_logo(url: str) -> bool:
    return logo_key(url) in BAD_LOGOS


if __name__ == "__main__":
    import sys

    for address in sys.argv[1:]:
        print(logo_key(address))

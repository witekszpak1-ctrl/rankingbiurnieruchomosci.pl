# Generuje tests/fixtures/live-parity.json z logiki robota (apps/worker/katalog_worker/geo_measure.py).
# Uruchomienie z katalogu repo: python3 -I apps/geo/tests/fixtures/live-parity.py "$PWD/apps/worker" > apps/geo/tests/fixtures/live-parity.json
import json, sys
sys.path.insert(0, sys.argv[1])
from katalog_worker.geo_measure import extract_mentions, add_card_mentions, parse_ai_mode, parse_ai_overview, parse_gemini, parse_chatgpt, fold, lowercase_words, COMMON_SEED

known = [
  ["b1", "Metrohouse", ["metrohouse.pl"]],
  ["b2", "Biuro Nieruchomości Kowalski Sp. z o.o.", ["kowalski-nieruchomosci.pl"]],
  ["b3", "ABC Nieruchomości", []],
  ["b4", "Nieruchomości Kraków", ["nk.pl"]],
  ["b5", "Lokalizacja Premium", ["lp.pl"]],
  ["b6", "Zielony Dom Ćwikła", ["zielonydom.pl"]],
  ["__own__", "Agencja Żółw", ["zolw.pl"]],
]
cases = [
 {"text": "Oto polecane biura w Krakowie:\n\n| Biuro | Ocena |\n|---|---|\n| **Metrohouse** | 4,8 |\n| Domy Wawel | 4,5 |\n\nWarto też sprawdzić **Agencja Żółw** – godna polecenia. Biuro Nieruchomości Kowalski działa od 1999 r.", "hl": [], "cit": [["https://www.metrohouse.pl/x", "metrohouse.pl", "M"], ["https://zolw.pl/", "zolw.pl", None]]},
 {"text": "W Krakowie działa wiele agencji. ABC jest znane, podobnie jak abc nieruchomości. Nieruchomości Kraków to lokalna firma, a nieruchomości kraków to fraza.", "hl": ["Domy Wawel"], "cit": []},
 {"text": "Lokalizacja premium jest ważna. Firma Lokalizacja Premium oferuje mieszkania. ![obraz Metrohouse](https://x/y.png) Zielony Dom Ćwikła poleca.", "hl": [], "cit": [["https://nk.pl/a", "nk.pl", "t"]]},
 {"text": "1. **Wawel Estate** – rekomendowane.\n2. **Uwaga:** ceny rosną.\n3. **Kraków Invest Group Sp. z o.o.**\n4. **Prowizja**\nPolecam też Agencję Żółw.", "hl": ["Agencja Żółw"], "cit": [["https://inne.pl", "inne.pl", None]]},
 {"text": "", "hl": [], "cit": []},
]
out = []
common = set(COMMON_SEED)
for c in cases:
    cits = [tuple(x) for x in c["cit"]]
    ms = extract_mentions(c["text"], c["hl"], [tuple(k) for k in known], cits, ["Kraków"], frozenset(common))
    out.append({"input": c, "mentions": [m.__dict__ for m in ms]})
cards_in = [{"name": "Metrohouse Kraków", "domain": "metrohouse.pl", "url": "https://metrohouse.pl"}, {"name": "Nowa Firma", "domain": None, "url": None}, {"name": "Agencja Żółw", "domain": "zolw.pl", "url": None}]
base = extract_mentions(cases[0]["text"], [], [tuple(k) for k in known], [], ["Kraków"], frozenset(common))
cards = add_card_mentions(base, cards_in, [tuple(k) for k in known], ["Kraków"], frozenset(common))
parsers = {
  "ai_mode": parse_ai_mode({"text_blocks": [{"type": "paragraph", "snippet": "Najlepsze: [Początek wyróżnienia]Metrohouse[Koniec wyróżnienia] i inne."}, {"type": "list", "list": [{"snippet": "A", "link": "https://a.pl/x"}, "B"]}], "references": [{"title": "Źródło", "link": "https://www.src.pl/a"}, {"link": "https://maps.google.com/x"}]}).__dict__,
  "ai_overview": parse_ai_overview({"ai_overview": {"text_blocks": [{"snippet": "Tekst [Początek wyróżnienia]Domy Wawel[Koniec wyróżnienia]"}, {"table": [["Firma", "Ocena"], ["X", "5"]]}], "references": [{"link": "https://b.pl", "source": "B"}]}}).__dict__,
  "gemini": parse_gemini({"text": " **A** i B "}).__dict__,
  "chatgpt": parse_chatgpt({"id": "t1", "cost": 0.004, "result": [{"markdown": "Odp **X**", "model": "gpt-5", "sources": [{"url": "https://s.pl/1", "title": "S"}], "brand_entities": [{"title": "Brand1"}], "items": [{"type": "chat_gpt_local_businesses", "rank_absolute": 2, "items": [{"title": "Firma A", "url": "https://www.firma-a.pl/"}]}, {"type": "chat_gpt_text", "sources": [{"url": "https://s.pl/2"}]}]}]}).__dict__,
}
lw = sorted(lowercase_words(["ala ma kota", "Ala ma kota i psa", "kota ma ala", "x kota ala", "ma kota"], 3))
print(json.dumps({"known": known, "cases": out, "cards_in": cards_in, "cards": [m.__dict__ for m in cards], "parsers": parsers, "lowercase": lw, "fold": fold("Żółć Łódź ĘŚ İ ß")}, ensure_ascii=False, indent=1))

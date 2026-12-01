#!/usr/bin/env bash
# Tematy z panelu SEO -> Propozycje bloga w CRM Witka (od najpopularniejszych; Witek sam zatwierdza, które pisać) i badanie fraz Magnolii po angielsku.
# Uruchamia Witek na swoim Macu (tam jest DATABASE_URL i dane DataForSEO): bash scripts/blog_do_crm.sh
# Klucz CRM (Content Studio -> Ustawienia -> Blog -> "Klucz dla Claude Code") wpisuje się niewidocznie, nie trafia do
# plików ani logów. Ponowne uruchomienie nie dubluje tematów (ref geo-topic-<id>).
set -euo pipefail
cd "$(dirname "$0")/.."

pip install -q -e apps/worker >/dev/null

if [ -z "${CRM_BLOG_STUDIO_KEY:-}" ]; then
  read -r -s -p "Wklej klucz dla Claude Code z CRM (nie będzie widoczny) i Enter: " CRM_BLOG_STUDIO_KEY
  echo
  export CRM_BLOG_STUDIO_KEY
fi

echo "== 1/3 Witek w Tajlandii: tematy do Propozycji w CRM, od najpopularniejszych"
katalog seo-topics --to-crm witek --dry-run > /tmp/tematy-witek.json
katalog seo-topics --to-crm witek

echo "== 2/3 Samui Prime: tematy do Propozycji w CRM (po angielsku)"
katalog seo-topics --to-crm prime --dry-run > /tmp/tematy-prime.json
katalog seo-topics --to-crm prime

echo "== 3/3 Magnolia: badanie fraz po angielsku (płatne, najwyżej 1,73 USD, zgoda Witka z 1.12.2026)"
katalog seo-keywords --own magnolia --out /tmp/frazy-magnolia.json --budget 1.8
katalog seo-keywords --import /tmp/frazy-magnolia.json

echo
echo "Gotowe. Tematy czekają w CRM: Content Studio -> Blog -> Propozycje. Zatwierdź te, które mają być napisane."
echo "Najpopularniejsze:"
python3 - <<'EOF'
import json
for site in ("witek", "prime"):
    data = json.load(open(f"/tmp/tematy-{site}.json"))
    print(f"{site}: {data['do_crm']} tematów")
    for t in data["kolejnosc"][:5]:
        print(f"  {t['nr']}. {t['tytul']} ({t['wyszukiwan']} wyszukiwań)")
EOF

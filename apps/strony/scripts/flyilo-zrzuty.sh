#!/usr/bin/env bash
# Użycie: flyilo-zrzuty.sh "/s/adma,/s/adma/oferty" [katalog_wyjsciowy] - zrzuty z GitHub Actions, odszyfrowane lokalnie.
set -euo pipefail
ADRESY=$1; OUT=${2:-/tmp/flyilo-zrzuty}
R=witekszpak1-ctrl/rankingbiurnieruchomosci.pl
D=$(mktemp -d)
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out $D/priv.pem 2>/dev/null
openssl pkey -in $D/priv.pem -pubout -out $D/pub.pem
START=$(date -u +%Y-%m-%dT%H:%M:%SZ)
gh api -X POST repos/$R/actions/workflows/flyilo-zrzuty.yml/dispatches -f ref=main -f "inputs[klucz]=$(base64 -w0 $D/pub.pem)" -f "inputs[adresy]=$ADRESY"
sleep 10
for i in $(seq 1 90); do
  RUN=$(gh api "repos/$R/actions/workflows/flyilo-zrzuty.yml/runs?per_page=5&created=>=$START" --jq '.workflow_runs[0] | "\(.id) \(.status) \(.conclusion)"')
  set -- $RUN
  [ "${2:-}" = "completed" ] && break
  sleep 8
done
[ "${3:-}" = "success" ] || { echo "akcja: $RUN"; exit 1; }
JOB=$(gh api repos/$R/actions/runs/$1/jobs --jq '.jobs[0].id')
gh api repos/$R/actions/jobs/$JOB/logs | grep -v '\[36;1m' | sed -E 's/^[0-9TZ:.-]+ //' > $D/log.txt
grep -m1 '^KLUCZ_SZYFR=' $D/log.txt | cut -d= -f2- | base64 -d > $D/k.enc
sed -n '/^DANE_START/,/^DANE_KONIEC/p' $D/log.txt | grep -v '^DANE_' | tr -d '\r\n' | base64 -d > $D/zrzuty.enc
openssl pkeyutl -decrypt -inkey $D/priv.pem -pkeyopt rsa_padding_mode:oaep -in $D/k.enc -out $D/k.txt
mkdir -p $OUT && openssl enc -d -aes-256-cbc -pbkdf2 -pass file:$D/k.txt -in $D/zrzuty.enc | tar xzf - -C $OUT
grep -E " (pc|tel) (ok|blad)" $D/log.txt
rm -rf $D
echo "ok: $OUT/out"

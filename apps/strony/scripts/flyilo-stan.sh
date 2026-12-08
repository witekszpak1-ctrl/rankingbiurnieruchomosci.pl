#!/usr/bin/env bash
# Użycie: stan.sh [dni] [stan|dopchnij] [id_analiz_do_ponowienia,po,przecinku] - uruchamia akcję flyilo-stan i wypisuje odszyfrowany JSON do /tmp/flyilo-stan.json
set -euo pipefail
DNI=${1:-7}
AKCJA=${2:-stan}
PONOW=${3:-}
R=witekszpak1-ctrl/rankingbiurnieruchomosci.pl
D=$(mktemp -d)
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out $D/priv.pem 2>/dev/null
openssl pkey -in $D/priv.pem -pubout -out $D/pub.pem
PUB=$(base64 -w0 $D/pub.pem)
START=$(date -u +%Y-%m-%dT%H:%M:%SZ)
gh api -X POST repos/$R/actions/workflows/flyilo-stan.yml/dispatches -f ref=main -f "inputs[klucz]=$PUB" -f "inputs[dni]=$DNI" -f "inputs[akcja]=$AKCJA" -f "inputs[ponow]=$PONOW"
sleep 8
for i in $(seq 1 100); do
  RUN=$(gh api "repos/$R/actions/workflows/flyilo-stan.yml/runs?per_page=5&created=>=$START" --jq '.workflow_runs[0] | "\(.id) \(.status) \(.conclusion)"')
  set -- $RUN
  [ "${2:-}" = "completed" ] && break
  sleep 6
done
[ "${3:-}" = "success" ] || { echo "akcja: $RUN"; exit 1; }
JOB=$(gh api repos/$R/actions/runs/$1/jobs --jq '.jobs[0].id')
gh api repos/$R/actions/jobs/$JOB/logs | grep -v '\[36;1m' > $D/log.txt
grep -o 'KLUCZ_SZYFR=[A-Za-z0-9+/=]*' $D/log.txt | head -1 | cut -d= -f2- | base64 -d > $D/k.enc
sed -n '/DANE_START/,/DANE_KONIEC/p' $D/log.txt | grep -v 'DANE_' | sed -E 's/^[0-9TZ:.-]+ //' | tr -d '\n ' | base64 -d > $D/stan.enc
openssl pkeyutl -decrypt -inkey $D/priv.pem -pkeyopt rsa_padding_mode:oaep -in $D/k.enc -out $D/k.bin
openssl enc -d -aes-256-cbc -pbkdf2 -pass file:$D/k.bin -in $D/stan.enc | gunzip > /tmp/flyilo-stan.json
rm -rf $D
echo "ok: /tmp/flyilo-stan.json"

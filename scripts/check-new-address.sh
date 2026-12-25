#!/usr/bin/env bash
# Passes only when the new address serves the landing page, the trainer and the API.
# With --official it must also be indexable: a noindex preview does not count.
# A new deployment can take a moment to answer, hence the retries.
set -u
base=${1:-https://troispoints.pages.dev}
official=${2:-}
for _ in $(seq 1 "${CHECK_ATTEMPTS:-12}"); do
  preview=
  if [ "$official" = --official ] && curl -s -m 10 -D - "$base/" | grep -qiE '^x-robots-tag:.*noindex|name="robots" content="noindex"'; then
    preview=' (still a noindex preview)'
  fi
  landing=$(curl -s -m 10 -w '\n%{http_code}' "$base/")
  trainer=$(curl -s -m 10 -w '\n%{http_code}' "$base/entrainement/")
  asset=$(printf '%s' "$trainer" | grep -o '/entrainement/assets/[^"]*\.js' | head -1)
  api=$(curl -s -m 10 -w ' %{http_code}' -H "Origin: $base" "$base/api/evaluate")
  pages=ok
  for page in confidentialite aide; do
    body=$(curl -s -m 10 -w '\n%{http_code}' "$base/$page")
    { [ "${body##*$'\n'}" = 200 ] && grep -q "rel=\"canonical\" href=\"https://troispoints.pages.dev/$page\"" <<<"$body"; } || pages="$page missing"
  done
  if [ -z "$preview" ] && [ "$pages" = ok ] && grep -q "rel=\"canonical\" href=\"https://troispoints.pages.dev/\"" <<<"$landing" && [ "${landing##*$'\n'}" = 200 ] &&
     [ "${trainer##*$'\n'}" = 200 ] && [ -n "$asset" ] &&
     [ "$(curl -s -m 10 -o /dev/null -w '%{http_code}' "$base$asset")" = 200 ] &&
     grep -q '"code":"method"} 405$' <<<"$api"; then
    echo "$base answers: landing 200, trainer 200, asset 200, API 405 on GET, privacy and help 200"
    exit 0
  fi
  sleep 5
done
echo "$base does not answer as expected$preview: landing ${landing##*$'\n'}, trainer ${trainer##*$'\n'}, API ${api##* }, pages ${pages:-unchecked}"
exit 1

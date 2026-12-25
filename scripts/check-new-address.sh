#!/usr/bin/env bash
# Passes only when the new address serves the landing page, the trainer and the API.
# A new deployment can take a moment to answer, hence the retries.
set -u
base=${1:-https://troispoints.pages.dev}
for _ in $(seq 1 12); do
  landing=$(curl -s -m 10 -w '\n%{http_code}' "$base/")
  trainer=$(curl -s -m 10 -w '\n%{http_code}' "$base/entrainement/")
  asset=$(printf '%s' "$trainer" | grep -o '/entrainement/assets/[^"]*\.js' | head -1)
  api=$(curl -s -m 10 -w ' %{http_code}' -H "Origin: $base" "$base/api/evaluate")
  if grep -q "rel=\"canonical\" href=\"https://troispoints.pages.dev/\"" <<<"$landing" && [ "${landing##*$'\n'}" = 200 ] &&
     [ "${trainer##*$'\n'}" = 200 ] && [ -n "$asset" ] &&
     [ "$(curl -s -m 10 -o /dev/null -w '%{http_code}' "$base$asset")" = 200 ] &&
     grep -q '"code":"method"} 405$' <<<"$api"; then
    echo "$base answers: landing 200, trainer 200, asset 200, API 405 on GET"
    exit 0
  fi
  sleep 5
done
echo "$base does not answer as expected: landing ${landing##*$'\n'}, trainer ${trainer##*$'\n'}, API ${api##* }"
exit 1

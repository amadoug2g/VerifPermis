#!/usr/bin/env bash
# Passes only when the new address serves what it should: the landing page with a playable
# scenario, /entrainement redirecting to it, no AI API, the form's Function, the privacy and help
# pages, and a real 404.
# With --official it must also be indexable: a noindex preview does not count.
# A new deployment can take a moment to answer, hence the retries.
set -u
base=${1:-https://100verifs.pages.dev}
official=${2:-}
status() { curl -s -m 10 -o /dev/null -w '%{http_code}' "$@"; }
redirect() { curl -s -m 10 -o /dev/null -w '%{http_code} %{redirect_url}' "$base$1"; }
for _ in $(seq 1 "${CHECK_ATTEMPTS:-12}"); do
  preview=
  if [ "$official" = --official ] && curl -s -m 10 -D - "$base/" | grep -qiE '^x-robots-tag:.*noindex|name="robots" content="noindex"'; then
    preview=' (still a noindex preview)'
  fi
  wrong=
  landing=$(curl -s -m 10 -w '\n%{http_code}' "$base/")
  { [ "${landing##*$'\n'}" = 200 ] &&
    grep -q '<title>100 Vérifs · Les questions orales du permis B</title>' <<<"$landing" &&
    grep -q "rel=\"canonical\" href=\"https://100verifs.pages.dev/\"" <<<"$landing" &&
    grep -q 'id="points"' <<<"$landing" && grep -qE '"playable":\["[0-9]{2}"' <<<"$landing"; } || wrong="$wrong landing"
  for path in /entrainement /entrainement/ /entrainement/index.html; do
    [ "$(redirect "$path")" = "302 $base/#points" ] || wrong="$wrong $path"
  done
  [ "$(status "$base/api/evaluate")" = 404 ] || wrong="$wrong api"
  # a GET is refused by the Function before anything else: it proves it is deployed, and sends nothing
  [ "$(status "$base/api/tell")" = 405 ] || wrong="$wrong tell"
  for page in confidentialite aide; do
    body=$(curl -s -m 10 -w '\n%{http_code}' "$base/$page")
    { [ "${body##*$'\n'}" = 200 ] && grep -q "rel=\"canonical\" href=\"https://100verifs.pages.dev/$page\"" <<<"$body"; } || wrong="$wrong $page"
  done
  [ "$(status "$base/aucune-page-ici")" = 404 ] || wrong="$wrong unknown-path"
  if [ -z "$preview" ] && [ -z "$wrong" ]; then
    echo "$base answers: landing 200, /entrainement redirects, AI API 404, form function 405, privacy and help 200, unknown path 404"
    exit 0
  fi
  sleep 5
done
echo "$base does not answer as expected$preview:$wrong"
exit 1

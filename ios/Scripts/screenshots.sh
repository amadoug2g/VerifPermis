#!/bin/sh
# Screenshots of every screen on one simulator. Usage: screenshots.sh UDID APP OUTDIR [zones]
# With "zones", also a gesture on every drawing.
set -eu
UDID="$1"; APP="$2"; OUT="$3"; ZONES="${4:-}"
ID=com.playgroundagc.CentVerifs
mkdir -p "$OUT"
xcrun simctl install "$UDID" "$APP"
xcrun simctl status_bar "$UDID" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 >/dev/null 2>&1 || true

floor() { # png: the size under which it is blank, from the width and height of its header
    od -An -tu1 -j16 -N8 "$1" | awk 'NF == 8 { print int(($1*16777216+$2*65536+$3*256+$4) * ($5*16777216+$6*65536+$7*256+$8) / 25) }'
}

shoot() { # name seed screen wait [extra]
    name="$1"; seed="$2"; screen="$3"; wait="$4"; shift 4
    xcrun simctl terminate "$UDID" $ID >/dev/null 2>&1 || true
    xcrun simctl launch "$UDID" $ID -uiTest -today 2026-03-10 -seed "$seed" -screen "$screen" \
        -AppleLanguages "(fr)" -AppleLocale fr_FR "$@" >/dev/null
    sleep "$wait"
    # On a loaded machine the app may not have drawn yet, and the picture is black with a
    # status bar. Such a PNG weighs about 0.02 byte a pixel, a sparse sheet five times that:
    # under one byte for 25 pixels, wait and take it again.
    tries=0
    while :; do
        xcrun simctl io "$UDID" screenshot --type=png "$OUT/$name.png" >/dev/null 2>&1
        [ "$(wc -c < "$OUT/$name.png")" -ge "$(floor "$OUT/$name.png")" ] && return 0
        tries=$((tries + 1))
        if [ "$tries" -ge 15 ]; then
            echo "$name stayed blank" >&2
            [ "$name" = 00-warmup ] && return 0
            exit 1
        fi
        sleep 2
    done
}

# The first launch of a fresh simulator is slow: warm it up.
shoot 00-warmup fresh home 8 -still
rm "$OUT/00-warmup.png"

shoot 01-onboarding new home 2 -still
shoot 02-home-first fresh home 2 -still
shoot 03-home mid home 2 -still
shoot 04-home-explain mid home-explain 2 -still
shoot 05-counter-rolling mid home-launch 1.8
shoot 06-tap mid exam-tap 2 -still
shoot 07-tap-wrong mid exam-tap-wrong 2 -still
shoot 08-tap-right mid exam-tap-right 2 -still
shoot 09-tap-shown mid exam-tap-shown 2 -still
shoot 10-choice mid exam-choice 2 -still
shoot 11-choice-answered mid exam-choice-right 2 -still
shoot 12-recall mid exam-recall 2 -still
shoot 13-recall-writing mid exam-write 2 -still
shoot 14-recall-compare mid exam-compare 2 -still
shoot 15-recall-verdict mid exam-verdict 2 -still
shoot 16-result mid result 2 -still
shoot 17-result-missed mid result-miss 2 -still
shoot 18-review mid review 2 -still
shoot 19-hundred mid hundred 2.5 -still
shoot 20-reader mid reader 2.5 -still
shoot 21-reader-answer mid reader-answer 2.5 -still
shoot 22-settings mid settings 2.5 -still
shoot 23-settings-end mid settings-end 6
shoot 24-sources mid sources 2.5 -still
# A lit part high on the drawing and several parts at once, to see where the answer panel goes.
shoot 25-answer-high mid scene-voyants-right 2.5 -still
shoot 26-answer-several mid scene-arriere-right 2.5 -still

# The exam is behind: the question on the home screen, what follows each score, and the mails.
shoot 27-exam-card past home 2.5 -still
shoot 28-score-3 past score-3 4.5 -still
shoot 29-score-2 past score-2 4.5 -still
shoot 30-score-1 past score-1 4.5 -still
shoot 31-score-0 past score-0 4.5 -still
shoot 32-new-date past postpone 3 -still
shoot 33-settings-exam past settings 3 -still
shoot 34-report-no-mail mid exam-report 4 -still
shoot 35-result-no-mail past score-2-mail 4.5 -still

# A gesture on every drawing, before and after the right touch.
[ -n "$ZONES" ] || exit 0
for scene in poste voyants console capot avant arriere cote habitacle; do
    shoot "scene-$scene-1" mid "scene-$scene" 2 -still
    shoot "scene-$scene-2" mid "scene-$scene-right" 2.5 -still
done

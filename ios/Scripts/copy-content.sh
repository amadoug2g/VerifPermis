#!/bin/sh
# Puts the questions and drawings into the app bundle. While content/ and scenes/ are not
# there yet, the small fixtures stand in, so the app always builds.
set -eu
DEST="$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH"
ROOT="$SRCROOT/.."
CONTENT="$ROOT/content/content.json"
SCENES="$ROOT/scenes/scenes.json"
if [ ! -f "$CONTENT" ] || [ ! -f "$SCENES" ]; then
    echo "warning: content or scenes missing, using ios/Fixtures"
    CONTENT="$SRCROOT/Fixtures/content.json"
    SCENES="$SRCROOT/Fixtures/scenes.json"
fi
mkdir -p "$DEST/scenes"
cp "$CONTENT" "$DEST/content.json"
cp "$SCENES" "$DEST/scenes.json"
rm -f "$DEST/scenes/"*.png
for png in "$ROOT/scenes/out/"*.png; do
    [ -f "$png" ] || continue
    case "$(basename "$png")" in debug-*) continue ;; esac
    cp "$png" "$DEST/scenes/"
done

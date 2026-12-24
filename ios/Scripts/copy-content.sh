#!/bin/sh
# Puts the questions and drawings into the app bundle.
set -eu
DEST="$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH"
ROOT="$SRCROOT/.."
mkdir -p "$DEST/scenes"
cp "$ROOT/content/content.json" "$DEST/content.json"
cp "$ROOT/scenes/scenes.json" "$DEST/scenes.json"
rm -f "$DEST/scenes/"*.png
for png in "$ROOT/scenes/out/"*.png; do
    case "$(basename "$png")" in debug-*) continue ;; esac
    cp "$png" "$DEST/scenes/"
done

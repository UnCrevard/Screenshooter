#!/usr/bin/env bash
# Build a publishable zip into dist/: JS and manifest minified via esbuild
# (falls back to plain copies when esbuild is unavailable).
set -euo pipefail
cd "$(dirname "$0")"

FILES=(background.js capture.js picker.js recorder.js)
NAME="screenshooter"
OUT="dist/$NAME"

rm -rf dist
mkdir -p "$OUT"

use_esbuild=false
if command -v npx >/dev/null 2>&1 && npx --yes esbuild --version >/dev/null 2>&1; then
  use_esbuild=true
else
  echo "esbuild unavailable — files will be copied unminified" >&2
fi

for f in "${FILES[@]}"; do
  if $use_esbuild; then
    npx --yes esbuild "$f" --minify --outfile="$OUT/$f"
  else
    cp "$f" "$OUT/$f"
  fi
done

if $use_esbuild; then
  node -e "const fs=require('fs');fs.writeFileSync('$OUT/manifest.json',JSON.stringify(JSON.parse(fs.readFileSync('manifest.json','utf8'))))"
else
  cp manifest.json "$OUT/manifest.json"
fi

cp -r icons "$OUT/icons"

(cd "$OUT" && zip -qr "../$NAME.zip" .)

echo "Built:"
ls -la dist

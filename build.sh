#!/usr/bin/env bash
# Build installable/publishable zips for Chrome and Firefox into dist/.
set -euo pipefail
cd "$(dirname "$0")"

rm -rf dist
mkdir -p dist

# Chrome: manifest.json as-is
zip -qr dist/extension-chrome.zip . \
  -x "dist/*" "manifest.firefox.json" "README.md" "build.sh" ".*"

# Firefox: swap in the Firefox manifest
cp manifest.json /tmp/manifest.chrome.bak
cp manifest.firefox.json manifest.json
zip -qr dist/extension-firefox.zip . \
  -x "dist/*" "manifest.firefox.json" "README.md" "build.sh" ".*"
mv /tmp/manifest.chrome.bak manifest.json

echo "Built:"
ls -la dist

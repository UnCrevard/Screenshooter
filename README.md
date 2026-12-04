# My Extension

Empty cross-browser extension starter (Manifest V3) for Chrome and Firefox.

## Files

| File | Role |
| --- | --- |
| `manifest.json` | Chrome manifest (MV3, `background.service_worker`) |
| `manifest.firefox.json` | Firefox manifest (MV3, `background.scripts`) |
| `background.js` | Background script (event-driven) |
| `content.js` | Content script injected into pages |
| `popup.html` / `popup.js` | Toolbar popup UI |

No icons are included yet — add `icons/` and an `"icons"` entry in both manifests when you have artwork.

Firefox does not support MV3 service workers, so it uses a separate manifest with
`background.scripts` (event page) and a `browser_specific_settings.gecko.id`.

## Load in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** and select this folder (`manifest.json` is picked up automatically)

## Load in Firefox

1. Copy `manifest.firefox.json` over `manifest.json` (or rename before packing)
2. Open `about:debugging#/runtime/this-firefox`
3. Click **Load Temporary Add-on...** and select `manifest.json`

## Package as ZIP

```sh
# Chrome
zip -r extension-chrome.zip . -x manifest.firefox.json README.md

# Firefox (swap the manifest first)
cp manifest.firefox.json manifest.json && zip -r extension-firefox.zip . -x manifest.firefox.json README.md && git checkout -- manifest.json
```

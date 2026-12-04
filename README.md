# My Extension

Click the toolbar icon to pick any element on the page and download a PNG screenshot of it.
Manifest V3, compatible Chrome and Firefox.

## Usage

1. Click the extension icon in the toolbar
2. Hover the page: elements are highlighted with their tag/selector shown in a label
3. Click an element: a PNG of it is downloaded (`element-<timestamp>.png`)
4. Press `Escape` to cancel without capturing

Only the part of the element visible in the current viewport is captured
(the browser only exposes a screenshot of the visible tab).

## Files

| File | Role |
| --- | --- |
| `manifest.json` | Chrome manifest (MV3, `background.service_worker`) |
| `manifest.firefox.json` | Firefox manifest (MV3, `background.scripts`) |
| `background.js` | Injects the picker on icon click, captures the visible tab |
| `picker.js` | Content script: element picker, crop, download |
| `README.md` | This file |

Firefox does not support MV3 service workers, so it uses a separate manifest with
`background.scripts` (event page) and a `browser_specific_settings.gecko.id`.

Permissions are minimal: `activeTab` (screenshot of the tab you clicked the icon on)
and `scripting` (inject the picker on demand). Nothing runs in the background of
pages you have not activated the picker on.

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

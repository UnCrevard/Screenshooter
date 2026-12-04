# My Extension

Pick any element on the page and capture it as a PNG.
Manifest V3, compatible Chrome and Firefox.

## Usage

**Picker mode** — click the extension icon in the toolbar:

- Hover the page: elements are highlighted in red with their tag/selector in a label
- `Click`: lock the selection — **Copy** and **Save** buttons appear under it
- **Copy**: clipboard · **Save**: download `AAAA-MM-JJ_HH-MM-SS-mmm.png`
- `↑` parent · `↓` first child · `←`/`→` previous/next sibling: adjust the locked selection
- `Enter`: download · `Shift+Enter`: copy · `Escape`: cancel

**Context menu** — right-click any element → "Capture this element": the picker opens
pre-highlighted on that element (adjust with the arrow keys if needed, then click or Enter).

Only the part of the element visible in the current viewport is captured
(the browser only exposes a screenshot of the visible tab).

## Files

| File | Role |
| --- | --- |
| `manifest.json` | Chrome manifest (MV3, `background.service_worker`) |
| `manifest.firefox.json` | Firefox manifest (MV3, `background.scripts`) |
| `background.js` | Icon click, context menu, visible-tab capture |
| `capture.js` | Shared capture logic: crop, download, clipboard (injected on demand) |
| `picker.js` | Interactive picker UI (injected on icon click) |
| `recorder.js` | Passive content script: remembers right-click position for the context menu |
| `icons/` | Toolbar and store icons (crop frame + red capture dot) |

Firefox does not support MV3 service workers, so it uses a separate manifest with
`background.scripts` (event page) and a `browser_specific_settings.gecko.id`.

After a download, the confirmation toast shows an **Undo** button (5s): it deletes
the downloaded file and removes it from the browser's download list.

Permissions: `activeTab` (screenshot of the tab you clicked the icon on), `scripting`
(inject on demand), `contextMenus` (right-click entry), `downloads` (Undo button).
`recorder.js` runs on every page but only remembers the last right-click coordinates — nothing else.

Clipboard copy uses the async Clipboard API: it works on click in Chrome; on some
Firefox versions the copy may fall back to a download if the browser refuses
clipboard access after the async capture.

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

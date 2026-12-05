# Screenshooter

Pick any element on the page and capture it as a PNG — or download the original image file behind it.
Chrome (Manifest V3).

## Usage

**Picker mode** — click the extension icon in the toolbar:

- Hover the page: elements are highlighted in red with their tag/selector in a label
- `Click`: lock the selection — action buttons appear under it:
  - **Copy**: capture to clipboard
  - **Save**: download the capture as `AAAA-MM-JJ_HH-MM-SS-mmm.png`
  - **Image**: download the original image file under the cursor (visible even when the
    site hides it behind an overlay — the picker inspects the whole element stack at
    the click point, `<img>` tags and CSS `background-image`s). Full resolution,
    not a screenshot. Hidden when there is no image.
  - **Video**: same idea for `<video>` elements — downloads the selected source file.
    Note: streaming videos (HLS `.m3u8` / DASH `.mpd`) only download the playlist
    manifest, not the video itself.
  - **Cancel**: dismiss the picker without capturing
- `↑` parent · `↓` first child · `←`/`→` previous/next sibling: adjust the locked selection
- `Enter`: download the capture · `Shift+Enter`: copy it · `Escape`: cancel

**Context menu** — right-click any element → "Capture this element": the picker opens
pre-highlighted on that element.

Only the part of the element visible in the current viewport is captured
(the browser only exposes a screenshot of the visible tab).

## Files

The `.js` files at the root are **minified** (that is what Chrome loads). The
readable sources live in `src/` and are minified on every change.

| File | Role |
| --- | --- |
| `manifest.json` | Chrome manifest (MV3, background service worker) |
| `background.js` | Icon click, context menu, visible-tab capture, media downloads |
| `capture.js` | Shared capture logic: crop, download, clipboard (injected on demand) |
| `picker.js` | Interactive picker UI (injected on icon click) |
| `recorder.js` | Passive content script: remembers right-click position for the context menu |
| `src/` | Readable sources, minified into the root `.js` files |
| `icons/` | Toolbar icons (crop frame + red capture dot) |

Permissions: `activeTab` (screenshot of the tab you clicked the icon on), `scripting`
(inject on demand), `contextMenus` (right-click entry), `downloads` (save the original
image file — required for cross-origin images, where canvas access is blocked by the
same-origin policy).
`recorder.js` runs on every page but only remembers the last right-click coordinates — nothing else.

## Load in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** and select this folder (`manifest.json` is picked up automatically)

## Package as ZIP

```sh
zip -r extension.zip . -x README.md ".*" -x "src/*"
```

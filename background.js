// Background: service worker (Chrome) / event page (Firefox).
const api = globalThis.browser ?? globalThis.chrome;

api.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;
  try {
    await api.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["capture.js", "picker.js"],
    });
  } catch (err) {
    console.error("[my-extension] failed to inject picker:", err);
  }
});

api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type !== "element-picker:capture" || !sender.tab) return;

  api.tabs
    .captureVisibleTab(sender.tab.windowId, { format: "png" })
    .then((dataUrl) => sendResponse({ dataUrl }))
    .catch((err) => sendResponse({ error: String(err?.message ?? err) }));

  return true;
});

const MENU_ID = "capture-element";

function createContextMenu() {
  api.contextMenus.create(
    { id: MENU_ID, title: "Capture this element", contexts: ["all"] },
    () => void api.runtime.lastError
  );
}

api.runtime.onInstalled.addListener(createContextMenu);
createContextMenu();

api.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab?.id) return;
  try {
    await api.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["capture.js", "recorder.js"],
    });
    const [injection] = await api.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const last = window.__lastRightClick;
        if (!last) {
          window.__pickerToast?.("Right-click again to capture this element");
          return { error: "no-position" };
        }
        const el = document.elementFromPoint(last.x, last.y);
        if (!el) return { error: "no-element" };
        return window.__captureElement(el.getBoundingClientRect(), "download");
      },
    });
    if (injection?.result?.error) {
      console.warn("[my-extension] context-menu capture:", injection.result.error);
    }
  } catch (err) {
    console.error("[my-extension] context-menu capture failed:", err);
  }
});

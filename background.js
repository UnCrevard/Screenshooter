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

async function undoCapture(filename) {
  const escaped = filename.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const items = await api.downloads.search({
    filenameRegex: escaped + "$",
    orderBy: ["-startTime"],
    limit: 5,
  });
  if (!items.length) return { error: "download not found" };
  try {
    await api.downloads.removeFile(items[0].id);
  } catch (err) {
    console.warn("[my-extension] undo: file already gone:", err);
  }
  await api.downloads.erase({ id: items[0].id });
  return { undone: true };
}

api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "element-picker:undo") {
    undoCapture(msg.filename)
      .then(sendResponse)
      .catch((err) => sendResponse({ error: String(err?.message ?? err) }));
    return true;
  }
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
      files: ["capture.js", "recorder.js", "picker.js"],
    });
  } catch (err) {
    console.error("[my-extension] context-menu capture failed:", err);
  }
});

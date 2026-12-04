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

function safeImageFilename(url) {
  try {
    const u = new URL(url);
    const base = decodeURIComponent(u.pathname.split("/").pop() || "").replace(/[^\w.\-]+/g, "_");
    if (base && /\.[a-z0-9]{2,5}$/i.test(base)) return base;
    if (base) return base + ".jpg";
  } catch {
    // data: and blob: URLs have no path — use a generated name
  }
  return `image-${Date.now()}.jpg`;
}

async function downloadMedia(url) {
  await api.downloads.download({
    url,
    filename: safeImageFilename(url),
    saveAs: false,
  });
  return { ok: true };
}

api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "element-picker:download-media") {
    downloadMedia(msg.url)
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

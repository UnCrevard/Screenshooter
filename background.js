// Background: service worker (Chrome) / event page (Firefox).
const api = globalThis.browser ?? globalThis.chrome;

api.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;
  try {
    await api.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["picker.js"],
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

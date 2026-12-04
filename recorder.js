// Passive content script: records the last right-click position and handles
// "Capture this element" requests from the context menu.
(() => {
  if (window.__elementRecorder) return;
  const api = globalThis.browser ?? globalThis.chrome;

  let last = null;
  const record = (e) => {
    if (e.button === 2) last = { x: e.clientX, y: e.clientY };
  };
  window.addEventListener("contextmenu", record, true);
  window.addEventListener("mousedown", record, true);

  api.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type !== "capture-element-at") return;

    if (!last) {
      window.__pickerToast?.("Right-click again to capture this element");
      sendResponse({ error: "no right-click position recorded" });
      return;
    }
    const el = document.elementFromPoint(last.x, last.y);
    if (!el) {
      sendResponse({ error: "element not found" });
      return;
    }
    sendResponse({ ok: true });
    window.__captureElement(el.getBoundingClientRect(), msg.action ?? "download")
      .catch((err) => console.error("[my-extension] capture failed:", err));
  });

  window.__elementRecorder = true;
})();

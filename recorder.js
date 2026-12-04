// Passive content script: records the last right-click position and handles
// "Capture this element" requests from the context menu.
(() => {
  const api = globalThis.browser ?? globalThis.chrome;

  let last = null;
  window.addEventListener(
    "contextmenu",
    (e) => {
      last = { x: e.clientX, y: e.clientY };
    },
    true
  );

  api.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type !== "capture-element-at") return;

    if (!last) {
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
})();

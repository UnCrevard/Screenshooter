// Passive content script: records the last right-click position (window.__lastRightClick)
// so the context-menu capture can find the element the user pointed at.
(() => {
  if (window.__elementRecorder) return;

  const record = (e) => {
    if (e.button === 2) {
      window.__lastRightClick = { x: e.clientX, y: e.clientY };
    }
  };
  window.addEventListener("contextmenu", record, true);
  window.addEventListener("mousedown", record, true);

  window.__elementRecorder = true;
})();

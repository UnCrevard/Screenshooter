// Interactive element picker (content script). Injected on toolbar icon click.
(() => {
  if (window.__elementPicker) window.__elementPicker.stop();

  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

  let overlay, box, label, hint, style;
  let current = null;
  let selected = false;

  function elementAt(x, y) {
    overlay.style.display = "none";
    const el = document.elementFromPoint(x, y);
    overlay.style.display = "";
    return el;
  }

  function tagLabel(el) {
    const name = el.tagName.toLowerCase();
    const id = el.id ? `#${el.id}` : "";
    const cls = el.classList.length
      ? `.${[...el.classList].slice(0, 2).join(".")}`
      : "";
    return `${name}${id}${cls}`.slice(0, 60);
  }

  function highlight(el) {
    current = el;
    const rect = el.getBoundingClientRect();
    box.style.display = "block";
    box.style.left = `${rect.left}px`;
    box.style.top = `${rect.top}px`;
    box.style.width = `${rect.width}px`;
    box.style.height = `${rect.height}px`;

    label.style.display = "block";
    label.textContent = tagLabel(el);
    const labelAbove = rect.top > 26;
    label.style.top = labelAbove ? `${rect.top - 22}px` : `${rect.bottom + 4}px`;
    label.style.left = `${clamp(rect.left, 0, window.innerWidth - 140)}px`;
  }

  function hideHighlight() {
    box.style.display = "none";
    label.style.display = "none";
  }

  function onMouseMove(e) {
    const el = elementAt(e.clientX, e.clientY);
    if (el) highlight(el);
  }

  async function select(el, action) {
    selected = true;
    const rect = el.getBoundingClientRect();
    stop();
    try {
      await window.__captureElement(rect, action);
    } catch (err) {
      console.error("[my-extension] capture failed:", err);
    }
  }

  function onClick(e) {
    e.preventDefault();
    e.stopPropagation();
    const el = elementAt(e.clientX, e.clientY);
    if (!el) {
      stop();
      return;
    }
    select(el, e.shiftKey ? "copy" : "download");
  }

  function onKey(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      stop();
      return;
    }
    if (!current) return;
    if (e.key === "Enter") {
      e.preventDefault();
      select(current, e.shiftKey ? "copy" : "download");
      return;
    }
    let next = null;
    if (e.key === "ArrowUp") next = current.parentElement;
    else if (e.key === "ArrowDown") next = current.firstElementChild;
    else if (e.key === "ArrowLeft") next = current.previousElementSibling;
    else if (e.key === "ArrowRight") next = current.nextElementSibling;
    if (next) {
      e.preventDefault();
      highlight(next);
    }
  }

  function onScroll() {
    hideHighlight();
  }

  function stop() {
    window.removeEventListener("mousemove", onMouseMove, true);
    window.removeEventListener("click", onClick, true);
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("scroll", onScroll, true);
    overlay?.remove();
    box?.remove();
    label?.remove();
    hint?.remove();
    style?.remove();
    if (!selected) window.__elementPicker = undefined;
  }

  style = document.createElement("style");
  style.textContent = `
    #element-picker-overlay { position: fixed; inset: 0; z-index: 2147483646; cursor: crosshair; background: rgba(0, 0, 0, 0.08); }
    #element-picker-box { position: fixed; z-index: 2147483647; border: 2px solid #ff3b30; background: rgba(255, 59, 48, 0.15); pointer-events: none; box-sizing: border-box; }
    #element-picker-label { position: fixed; z-index: 2147483647; font: 12px system-ui, sans-serif; background: #ff3b30; color: #fff; padding: 2px 6px; border-radius: 4px; pointer-events: none; white-space: nowrap; }
    #element-picker-hint { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 2147483647; font: 12px system-ui, sans-serif; background: rgba(30, 30, 30, 0.9); color: #fff; padding: 6px 12px; border-radius: 6px; pointer-events: none; white-space: nowrap; }
  `;
  overlay = document.createElement("div");
  overlay.id = "element-picker-overlay";
  box = document.createElement("div");
  box.id = "element-picker-box";
  label = document.createElement("div");
  label.id = "element-picker-label";
  hint = document.createElement("div");
  hint.id = "element-picker-hint";
  hint.textContent = "Click: save · Shift+Click: copy · ↑↓←→: adjust · Enter: capture · Esc: cancel";
  document.documentElement.append(style, overlay, box, label, hint);
  box.style.display = "none";
  label.style.display = "none";

  const start = window.__lastRightClick
    ? elementAt(window.__lastRightClick.x, window.__lastRightClick.y)
    : null;
  if (start) highlight(start);

  window.addEventListener("mousemove", onMouseMove, true);
  window.addEventListener("click", onClick, true);
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("scroll", onScroll, true);

  window.__elementPicker = { stop };
})();

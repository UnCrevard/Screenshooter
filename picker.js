(() => {
  const api = globalThis.browser ?? globalThis.chrome;

  if (window.__elementPicker) window.__elementPicker.stop();

  let overlay, box, label, style;
  let selected = false;

  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

  function elementAt(x, y) {
    overlay.style.display = "none";
    const el = document.elementFromPoint(x, y);
    overlay.style.display = "";
    return el;
  }

  function highlight(el) {
    if (!el || el === document.documentElement || el === document.body) {
      box.style.display = "none";
      label.style.display = "none";
      return;
    }
    const rect = el.getBoundingClientRect();
    box.style.display = "block";
    box.style.left = `${rect.left}px`;
    box.style.top = `${rect.top}px`;
    box.style.width = `${rect.width}px`;
    box.style.height = `${rect.height}px`;

    label.style.display = "block";
    label.textContent = tagLabel(el);
    const labelAbove = rect.top > 22;
    label.style.top = labelAbove ? `${rect.top - 20}px` : `${rect.bottom + 4}px`;
    label.style.left = `${clamp(rect.left, 0, window.innerWidth - 120)}px`;
  }

  function tagLabel(el) {
    const name = el.tagName.toLowerCase();
    const id = el.id ? `#${el.id}` : "";
    const cls = el.classList.length
      ? `.${[...el.classList].slice(0, 2).join(".")}`
      : "";
    return `${name}${id}${cls}`.slice(0, 60);
  }

  function onMouseMove(e) {
    highlight(elementAt(e.clientX, e.clientY));
  }

  function onKey(e) {
    if (e.key === "Escape") stop();
  }

  async function onClick(e) {
    e.preventDefault();
    e.stopPropagation();
    const el = elementAt(e.clientX, e.clientY);
    if (!el || el === document.documentElement || el === document.body) {
      stop();
      return;
    }
    selected = true;
    const rect = el.getBoundingClientRect();
    stop();
    await captureAndDownload(rect);
  }

  function stop() {
    window.removeEventListener("mousemove", onMouseMove, true);
    window.removeEventListener("click", onClick, true);
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("scroll", onScroll, true);
    overlay?.remove();
    box?.remove();
    label?.remove();
    style?.remove();
    if (!selected) window.__elementPicker = undefined;
  }

  function onScroll() {
    box.style.display = "none";
    label.style.display = "none";
  }

  async function captureAndDownload(rect) {
    try {
      const response = await api.runtime.sendMessage({
        type: "element-picker:capture",
        rect: {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        },
      });
      if (!response || response.error) {
        throw new Error(response?.error ?? "no response from background");
      }
      downloadCrop(response.dataUrl, rect);
    } catch (err) {
      console.error("[my-extension] capture failed:", err);
    }
  }

  function timestampName() {
    const d = new Date();
    const p = (n, w = 2) => String(n).padStart(w, "0");
    return `element-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` +
      `_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}-${p(d.getMilliseconds(), 3)}.png`;
  }

  async function downloadCrop(dataUrl, rect) {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();

    const scale = img.naturalWidth / window.innerWidth;
    const sx = clamp(Math.floor(rect.left * scale), 0, img.naturalWidth);
    const sy = clamp(Math.floor(rect.top * scale), 0, img.naturalHeight);
    const sw = clamp(Math.ceil(rect.width * scale), 1, img.naturalWidth - sx);
    const sh = clamp(Math.ceil(rect.height * scale), 1, img.naturalHeight - sy);

    const canvas = document.createElement("canvas");
    canvas.width = sw;
    canvas.height = sh;
    canvas.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = timestampName();
    a.click();
  }

  style = document.createElement("style");
  style.textContent = `
    #element-picker-overlay { position: fixed; inset: 0; z-index: 2147483646; cursor: crosshair; background: rgba(0, 0, 0, 0.08); }
    #element-picker-box { position: fixed; z-index: 2147483647; border: 2px solid #ff3b30; background: rgba(255, 59, 48, 0.15); pointer-events: none; box-sizing: border-box; }
    #element-picker-label { position: fixed; z-index: 2147483647; font: 12px system-ui, sans-serif; background: #ff3b30; color: #fff; padding: 2px 6px; border-radius: 4px; pointer-events: none; white-space: nowrap; }
  `;
  overlay = document.createElement("div");
  overlay.id = "element-picker-overlay";
  box = document.createElement("div");
  box.id = "element-picker-box";
  label = document.createElement("div");
  label.id = "element-picker-label";
  document.documentElement.append(style, overlay, box, label);
  box.style.display = "none";
  label.style.display = "none";

  window.addEventListener("mousemove", onMouseMove, true);
  window.addEventListener("click", onClick, true);
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("scroll", onScroll, true);

  window.__elementPicker = { stop };
})();

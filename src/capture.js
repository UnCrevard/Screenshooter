// Shared capture logic (content script world). Used by picker.js and recorder.js.
(() => {
  if (window.__captureElement) return;

  const api = globalThis.browser ?? globalThis.chrome;
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

  function timestampName() {
    const d = new Date();
    const p = (n, w = 2) => String(n).padStart(w, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` +
      `_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}-${p(d.getMilliseconds(), 3)}.png`;
  }

  function toast(text) {
    const t = document.createElement("div");
    t.textContent = text;
    t.style.cssText =
      "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;" +
      "background:#ff3b30;color:#fff;font:13px system-ui,sans-serif;padding:8px 14px;" +
      "border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,0.3);";
    document.documentElement.append(t);
    setTimeout(() => t.remove(), 1400);
  }

  async function cropCanvas(dataUrl, rect) {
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
    return canvas;
  }

  async function captureTab(rect) {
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
    return response.dataUrl;
  }

  async function download(dataUrl, rect) {
    const canvas = await cropCanvas(dataUrl, rect);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = timestampName();
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    toast("Screenshot saved");
  }

  async function copyToClipboard(dataUrl, rect) {
    if (typeof ClipboardItem === "undefined") {
      throw new Error("ClipboardItem not supported");
    }
    const canvas = await cropCanvas(dataUrl, rect);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    toast("Copied to clipboard");
  }

  window.__pickerToast = toast;

  const nextPaint = () =>
    new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))
    );

  window.__captureElement = async function captureElement(rect, action = "download") {
    await nextPaint();
    const dataUrl = await captureTab(rect);
    if (action === "copy") {
      try {
        await copyToClipboard(dataUrl, rect);
        return "copied";
      } catch (err) {
        console.warn("[screenshooter] clipboard failed, falling back to download:", err);
      }
    }
    await download(dataUrl, rect);
    return "downloaded";
  };
})();

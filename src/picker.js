// Interactive element picker (content script). Injected on toolbar icon click.
(() => {
  if (window.__elementPicker) window.__elementPicker.stop();

  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

  const api = globalThis.browser ?? globalThis.chrome;

  let overlay, box, label, hint, actions, btnCopy, btnSave, btnImage, btnVideo, btnCancel, style;
  let current = null;
  let foundImage = null;
  let foundVideo = null;
  let locked = false;
  let selected = false;

  function elementAt(x, y) {
    overlay.style.display = "none";
    const el = document.elementFromPoint(x, y);
    overlay.style.display = "";
    return el;
  }

  function bestImageUrl(img) {
    const candidates = [];
    const collect = (srcset) => {
      if (!srcset) return;
      for (const part of srcset.split(",")) {
        const entry = part.trim();
        if (!entry) continue;
        const [url, desc] = entry.split(/\s+/);
        if (!url) continue;
        candidates.push({ url, desc: desc || "" });
      }
    };

    const picture = img.closest?.("picture");
    if (picture) {
      picture.querySelectorAll("source[srcset]").forEach((s) => collect(s.getAttribute("srcset")));
    }
    collect(img.getAttribute("srcset"));

    if (!candidates.length) return img.currentSrc || img.src;

    const renderedWidth = img.clientWidth || img.width || 0;
    const score = (c) => {
      if (/^[\d.]+x$/i.test(c.desc)) return parseFloat(c.desc);
      if (/^[\d.]+w$/i.test(c.desc)) {
        const w = parseFloat(c.desc);
        return renderedWidth > 0 ? w / renderedWidth : w / 1000;
      }
      return 1;
    };

    let best = candidates[0];
    let bestScore = score(best);
    for (const c of candidates) {
      const s = score(c);
      if (s > bestScore) {
        best = c;
        bestScore = s;
      }
    }
    return new URL(best.url, location.href).href;
  }

  function videoUrl(video) {
    return (
      video.currentSrc ||
      video.src ||
      video.querySelector("source[src]")?.src ||
      null
    );
  }

  function findMediaAt(x, y) {
    const blockers = [overlay, actions];
    const prev = blockers.map((el) => el.style.display);
    blockers.forEach((el) => (el.style.display = "none"));
    const stack = document.elementsFromPoint(x, y);
    blockers.forEach((el, i) => (el.style.display = prev[i]));

    const media = { image: null, video: null };
    for (const el of stack) {
      if (!media.image && el.tagName === "IMG") {
        media.image = bestImageUrl(el);
      }
      if (!media.video && el.tagName === "VIDEO") {
        media.video = videoUrl(el);
      }
    }
    if (!media.image) {
      for (const el of stack) {
        const bg = getComputedStyle(el).backgroundImage;
        const match = bg && bg.match(/url\(["']?([^"')]+)["']?\)/);
        if (match) {
          media.image = match[1];
          break;
        }
      }
    }
    return media;
  }

  function tagLabel(el) {
    const name = el.tagName.toLowerCase();
    const id = el.id ? `#${el.id}` : "";
    const cls = el.classList.length
      ? `.${[...el.classList].slice(0, 2).join(".")}`
      : "";
    return `${name}${id}${cls}`.slice(0, 60);
  }

  function positionToolbar(rect, labelAbove) {
    actions.style.display = "flex";
    actions.style.visibility = "hidden";

    const m = 8;
    const tw = actions.offsetWidth;
    const th = actions.offsetHeight;

    let top = labelAbove ? rect.bottom + m : rect.bottom + 28;
    if (top + th > window.innerHeight - m) top = rect.top - th - m;
    top = clamp(top, m, window.innerHeight - th - m);

    let left;
    if (window.innerWidth < tw + 2 * m) {
      left = m;
      actions.style.transform = "none";
    } else {
      left = clamp(rect.left + rect.width / 2, tw / 2 + m, window.innerWidth - tw / 2 - m);
      actions.style.transform = "translateX(-50%)";
    }

    actions.style.left = `${left}px`;
    actions.style.top = `${top}px`;
    actions.style.visibility = "";
  }

  function highlight(el) {
    current = el;
    const rect = el.getBoundingClientRect();
    box.style.display = "block";
    box.style.left = `${rect.left}px`;
    box.style.top = `${rect.top}px`;
    box.style.width = `${rect.width}px`;
    box.style.height = `${rect.height}px`;

    const labelAbove = rect.top > 26;
    label.style.display = "block";
    label.textContent = tagLabel(el);
    label.style.top = labelAbove ? `${rect.top - 22}px` : `${rect.bottom + 4}px`;
    label.style.left = `${clamp(rect.left, 0, window.innerWidth - 140)}px`;

    if (locked) {
      positionToolbar(rect, labelAbove);
    } else {
      actions.style.display = "none";
    }
  }

  function hideHighlight() {
    box.style.display = "none";
    label.style.display = "none";
    actions.style.display = "none";
  }

  function onMouseMove(e) {
    if (locked) return;
    if (e.target?.closest?.("#element-picker-actions")) return;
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
      console.error("[screenshooter] capture failed:", err);
    }
  }

  function onClick(e) {
    if (e.target?.closest?.("#element-picker-actions")) return;
    e.preventDefault();
    e.stopPropagation();
    const el = elementAt(e.clientX, e.clientY);
    if (!el) {
      stop();
      return;
    }
    locked = true;
    const media = findMediaAt(e.clientX, e.clientY);
    foundImage = media.image;
    foundVideo = media.video;
    btnImage.style.display = foundImage ? "" : "none";
    btnVideo.style.display = foundVideo ? "" : "none";
    highlight(el);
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
      locked = true;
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
    actions?.remove();
    style?.remove();
    if (!selected) window.__elementPicker = undefined;
  }

  style = document.createElement("style");
  style.textContent = `
    #element-picker-overlay { position: fixed; inset: 0; z-index: 2147483646; cursor: crosshair; background: rgba(0, 0, 0, 0.08); }
    #element-picker-box { position: fixed; z-index: 2147483647; border: 2px solid #ff3b30; background: rgba(255, 59, 48, 0.15); pointer-events: none; box-sizing: border-box; }
    #element-picker-label { position: fixed; z-index: 2147483647; font: 12px system-ui, sans-serif; background: #ff3b30; color: #fff; padding: 2px 6px; border-radius: 4px; pointer-events: none; white-space: nowrap; }
    #element-picker-actions { position: fixed; z-index: 2147483647; display: none; gap: 6px; transform: translateX(-50%); }
    #element-picker-actions button { font: 12px system-ui, sans-serif; padding: 5px 12px; border: none; border-radius: 6px; cursor: pointer; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35); }
    #element-picker-actions .copy { background: #ff3b30; color: #fff; }
    #element-picker-actions .save { background: #fff; color: #111; }
    #element-picker-actions .image { background: #1a73e8; color: #fff; }
    #element-picker-actions .video { background: #34a853; color: #fff; }
    #element-picker-actions .cancel { background: #6b7280; color: #fff; }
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
  hint.textContent = "Click: select · Copy / Save / Image / Video / Cancel · ↑↓←→: adjust · Enter: save · Esc: cancel";
  actions = document.createElement("div");
  actions.id = "element-picker-actions";
  btnCopy = document.createElement("button");
  btnCopy.className = "copy";
  btnCopy.textContent = "Copy";
  btnSave = document.createElement("button");
  btnSave.className = "save";
  btnSave.textContent = "Save";
  btnImage = document.createElement("button");
  btnImage.className = "image";
  btnImage.textContent = "Image";
  btnVideo = document.createElement("button");
  btnVideo.className = "video";
  btnVideo.textContent = "Video";
  btnCancel = document.createElement("button");
  btnCancel.className = "cancel";
  btnCancel.textContent = "Cancel";
  actions.append(btnCopy, btnSave, btnImage, btnVideo, btnCancel);
  btnImage.style.display = "none";
  btnVideo.style.display = "none";
  document.documentElement.append(style, overlay, box, label, hint, actions);
  box.style.display = "none";
  label.style.display = "none";

  btnCopy.addEventListener("click", (e) => {
    e.stopPropagation();
    if (current) select(current, "copy");
  });
  btnSave.addEventListener("click", (e) => {
    e.stopPropagation();
    if (current) select(current, "download");
  });
  btnCancel.addEventListener("click", (e) => {
    e.stopPropagation();
    stop();
  });
  function isStreamedVideo(url) {
    if (url.startsWith("blob:") || url.startsWith("data:")) return true;
    try {
      return /\.(m3u8|mpd)(\?|#|$)/i.test(new URL(url).pathname);
    } catch {
      return false;
    }
  }

  async function downloadMedia(url, kind) {
    stop();
    try {
      const res = await api.runtime.sendMessage({
        type: "element-picker:download-media",
        url,
      });
      window.__pickerToast?.(res?.error ? `${kind} download failed` : `${kind} downloaded`);
      if (res?.error) console.warn(`[screenshooter] ${kind} download failed:`, res.error);
    } catch (err) {
      console.error(`[screenshooter] ${kind} download failed:`, err);
    }
  }

  btnImage.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!foundImage) return;
    if (foundImage.startsWith("blob:")) {
      window.__pickerToast?.("Embedded image — use Save to screenshot it");
      return;
    }
    downloadMedia(foundImage, "Image");
  });
  btnVideo.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!foundVideo) return;
    if (isStreamedVideo(foundVideo)) {
      window.__pickerToast?.("Streamed video — use Save to screenshot it");
      return;
    }
    downloadMedia(foundVideo, "Video");
  });

  window.addEventListener("mousemove", onMouseMove, true);
  window.addEventListener("click", onClick, true);
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("scroll", onScroll, true);

  window.__elementPicker = { stop };

  const start = window.__lastRightClick;
  window.__lastRightClick = undefined;
  if (start) {
    const el = elementAt(start.x, start.y);
    if (el) {
      locked = true;
      const media = findMediaAt(start.x, start.y);
      foundImage = media.image;
      foundVideo = media.video;
      btnImage.style.display = foundImage ? "" : "none";
      btnVideo.style.display = foundVideo ? "" : "none";
      highlight(el);
    }
  }
})();

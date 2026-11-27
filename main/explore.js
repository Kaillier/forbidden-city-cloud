(() => {
  "use strict";

  const siteRoot = new URL(".", document.currentScript.src);
  const assetURL = path => new URL(path, siteRoot).href;
  const storageKey = "palace-atlas-discoveries";
  let fallbackDiscoveries = [];
  let active = null;
  const icons = {
    back: '<path d="m10 5-7 7 7 7M3 12h18"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    minus: '<path d="M5 12h14"/>',
    reset: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4" cy="6" r=".8"/><circle cx="4" cy="12" r=".8"/><circle cx="4" cy="18" r=".8"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    source: '<path d="M14 4h6v6m0-6L10 14M10 6H5a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5"/>',
    move: '<path d="m9 5 3-3 3 3m-3-3v20m-3-3 3 3 3-3M5 9l-3 3 3 3m-3-3h20m-3-3 3 3-3 3"/>',
    next: '<path d="m9 5 7 7-7 7"/>',
    dot: '<circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>'
  };

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function icon(name) {
    const span = node("span", "pxr-icon");
    span.setAttribute("aria-hidden", "true");
    span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + "</svg>";
    return span;
  }

  function button(className, label, symbol, visibleLabel = false) {
    const el = node("button", className);
    el.type = "button";
    el.setAttribute("aria-label", label);
    el.title = label;
    if (symbol) el.append(icon(symbol));
    if (visibleLabel) el.append(node("span", "", label));
    return el;
  }

  function discoveries() {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) || "[]");
      return [...new Set([...(Array.isArray(data) ? data : []), ...fallbackDiscoveries])];
    } catch {
      return fallbackDiscoveries;
    }
  }

  function saveDiscoveries(entries) {
    fallbackDiscoveries = entries;
    try { localStorage.setItem(storageKey, JSON.stringify(entries)); } catch { /* Keep the in-page copy. */ }
  }

  function recordDiscovery(artifactId) {
    const entries = discoveries();
    if (entries.includes(artifactId)) return;
    saveDiscoveries([...entries, artifactId]);
    window.dispatchEvent(new CustomEvent("palace:progress", { detail: { artifactId, discoveries: fallbackDiscoveries } }));
  }

  // Some browsers give each file its own storage. Preserve discoveries when
  // following a link between the two HTML files in an offline copy.
  if (location.protocol === "file:") {
    const pages = new Set(["index.html", "atlas3d/index.html"].map(path => new URL(path, siteRoot).pathname));
    const artifactIds = new Set(Object.values(window.PALACES || {}).flatMap(palace => (palace.artifacts || []).map(item => item.id)));
    const incoming = (new URL(location.href).searchParams.get("found") || "").split(",").filter(id => artifactIds.has(id));
    if (incoming.length) saveDiscoveries([...new Set([...discoveries(), ...incoming])]);
    const refreshLinks = () => {
      const found = discoveries().filter(id => artifactIds.has(id)).join(",");
      if (!found) return;
      for (const link of document.links) {
        const target = new URL(link.href);
        if (target.protocol !== "file:" || target.pathname === location.pathname || !pages.has(target.pathname)) continue;
        target.searchParams.set("found", found);
        link.href = target.href;
      }
    };
    refreshLinks();
    window.addEventListener("pageshow", refreshLinks);
    window.addEventListener("palace:progress", refreshLinks);
  }

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const percent = value => clamp(Number.isFinite(Number(value)) ? Number(value) : 50, 0, 100);

  function startPalaceExplore(id, opener = document.activeElement, { backLabel = "返回建筑总览", onClose } = {}) {
    const palace = window.PALACES?.[id];
    if (!palace) return false;
    if (active) active.close(false);
    const artifacts = palace.artifacts || [];
    const xPoints = artifacts.map(item => percent(item.x) / 100);
    const yPoints = artifacts.map(item => percent(item.y) / 100);
    const subjectBounds = artifacts.length ? {
      left: Math.min(...xPoints), right: Math.max(...xPoints),
      top: Math.min(...yPoints), bottom: Math.max(...yPoints)
    } : null;
    let selected = null;
    let detailReturn = null;
    const scope = new AbortController();
    const listen = (el, type, fn, options = {}) => el.addEventListener(type, fn, { ...options, signal: scope.signal });
    const dialog = node("dialog", "pxr");
    dialog.setAttribute("aria-label", palace.name + "殿内实景探索");
    const head = node("header", "pxr-head");
    const brand = node("div", "pxr-brand");
    const seal = node("img", "pxr-seal");
    seal.src = assetURL("assets/seal.svg");
    seal.alt = "";
    brand.append(seal, node("span", "", "宫城漫游"));
    const back = button("pxr-back", backLabel, "back", true);
    head.append(brand, node("span", "pxr-breadcrumb", "殿内实景"), back);

    const body = node("div", "pxr-body");
    const stage = node("div", "pxr-stage");
    stage.tabIndex = 0;
    stage.setAttribute("role", "region");
    stage.setAttribute("aria-label", palace.name + "实景，方向键平移，加减键缩放，数字零恢复视图");
    const plane = node("div", "pxr-plane");
    const photo = node("img", "pxr-photo");
    photo.alt = palace.roomAlt || palace.name + "殿内实景";
    photo.draggable = false;
    plane.append(photo);
    const status = node("p", "pxr-loading", "正在载入殿内实景…");
    status.setAttribute("role", "status");
    const tools = node("div", "pxr-tools");
    const out = button("pxr-tool", "缩小", "minus");
    const zoomLabel = node("output", "pxr-zoom", "100%");
    zoomLabel.setAttribute("aria-label", "视图缩放");
    const zoomIn = button("pxr-tool", "放大", "plus");
    const reset = button("pxr-tool pxr-reset", "恢复初始视图", "reset");
    tools.append(out, zoomLabel, zoomIn, reset);
    stage.append(plane, status, tools);
    const detail = node("aside", "pxr-detail");
    detail.setAttribute("aria-label", "文物图文介绍");
    detail.hidden = true;
    body.append(stage, detail);

    const foot = node("footer", "pxr-foot");
    const title = node("div", "pxr-title");
    title.append(node("h2", "", palace.name), node("span", "pxr-en", palace.en));
    const help = node("span", "pxr-help");
    help.append(icon("move"), node("span", "", "拖动环顾 · 点按标记了解文物"));
    const menuButton = button("pxr-index-button", "殿内文物", "list", true);
    const count = node("span", "pxr-count");
    menuButton.append(count);
    const menu = node("div", "pxr-index");
    menu.id = "pxr-artifact-index";
    menu.setAttribute("aria-label", "殿内文物目录");
    menu.hidden = true;
    menuButton.setAttribute("aria-controls", menu.id);
    menuButton.setAttribute("aria-expanded", "false");
    foot.append(title, help, menuButton, menu);
    dialog.append(head, body, foot);
    document.body.append(dialog);

    const markers = new Map();
    const listButtons = new Map();
    let width = 0, height = 0, photoWidth = 0, photoHeight = 0;
    let scale = 1, cover = 1, minimum = 1, x = 0, y = 0;
    let initialized = false;
    const pointers = new Map();
    const maximum = 3.5;

    function paint() {
      if (!initialized) return;
      const w = photoWidth * cover * scale;
      const h = photoHeight * cover * scale;
      x = w < width ? (width - w) / 2 : clamp(x, width - w, 0);
      y = h < height ? (height - h) / 2 : clamp(y, height - h, 0);
      plane.style.width = w + "px";
      plane.style.height = h + "px";
      plane.style.transform = `translate3d(${x}px,${y}px,0)`;
      zoomLabel.textContent = Math.round(scale * 100) + "%";
      out.disabled = scale <= minimum + .001;
      zoomIn.disabled = scale >= maximum - .001;
    }

    function measure(resetView = false) {
      if (!photo.naturalWidth || !stage.clientWidth || !stage.clientHeight) return;
      const fx = initialized ? (width / 2 - x) / (photoWidth * cover * scale) : .5;
      const fy = initialized ? (height / 2 - y) / (photoHeight * cover * scale) : .5;
      photoWidth = photo.naturalWidth;
      photoHeight = photo.naturalHeight;
      width = stage.clientWidth;
      height = stage.clientHeight;
      const fit = Math.min(width / photoWidth, height / photoHeight);
      cover = Math.max(width / photoWidth, height / photoHeight);
      // Keep the initial hotspots in reach even on tall phone displays.
      const margin = Math.min(38, width * .09, height * .09);
      if (subjectBounds) {
        const spanX = photoWidth * (subjectBounds.right - subjectBounds.left);
        const spanY = photoHeight * (subjectBounds.bottom - subjectBounds.top);
        if (spanX) cover = Math.min(cover, (width - 2 * margin) / spanX);
        if (spanY) cover = Math.min(cover, (height - 2 * margin) / spanY);
        cover = Math.max(fit, cover);
      }
      minimum = fit / cover;
      scale = resetView ? 1 : clamp(scale, minimum, maximum);
      x = width / 2 - photoWidth * cover * scale * (resetView ? .5 : fx);
      y = height / 2 - photoHeight * cover * scale * (resetView ? .5 : fy);
      if ((!initialized || resetView) && subjectBounds) {
        x = clamp(x, margin - subjectBounds.left * photoWidth * cover, width - margin - subjectBounds.right * photoWidth * cover);
        y = clamp(y, margin - subjectBounds.top * photoHeight * cover, height - margin - subjectBounds.bottom * photoHeight * cover);
      }
      initialized = true;
      plane.classList.add("pxr-ready");
      status.hidden = true;
      paint();
    }

    function zoom(next, from = { x: width / 2, y: height / 2 }, to = from) {
      if (!initialized) return;
      next = clamp(next, minimum, maximum);
      const factor = next / scale;
      x = to.x - (from.x - x) * factor;
      y = to.y - (from.y - y) * factor;
      scale = next;
      paint();
    }

    function focusObject(item) {
      if (!initialized) return;
      x = width / 2 - photoWidth * cover * scale * percent(item.x) / 100;
      y = height / 2 - photoHeight * cover * scale * percent(item.y) / 100;
      paint();
    }

    function setMenu(open, restore = false) {
      menu.hidden = !open;
      menuButton.setAttribute("aria-expanded", String(open));
      if (open) menu.querySelector("button")?.focus({ preventScroll: true });
      else if (restore) menuButton.focus({ preventScroll: true });
    }

    function updateRecord() {
      const known = new Set(discoveries());
      const found = artifacts.filter(item => known.has(item.id)).length;
      count.textContent = found + " / " + artifacts.length;
      menuButton.setAttribute("aria-label", `殿内文物，已发现 ${found} 件，共 ${artifacts.length} 件`);
      for (const item of artifacts) {
        const visited = known.has(item.id);
        markers.get(item.id)?.classList.toggle("pxr-found", visited);
        markers.get(item.id)?.classList.toggle("pxr-selected", selected?.id === item.id);
        const state = listButtons.get(item.id)?.querySelector(".pxr-item-state");
        if (state) state.textContent = visited ? "已发现" : "待探索";
      }
    }

    function hideDetail(restore = true) {
      if (!selected) return;
      selected = null;
      detail.hidden = true;
      dialog.classList.remove("pxr-has-detail");
      updateRecord();
      if (restore && detailReturn?.isConnected && !detailReturn.closest("[hidden]")) {
        detailReturn.focus({ preventScroll: true });
      } else if (restore) menuButton.focus({ preventScroll: true });
    }

    function showDetail(item, origin) {
      selected = item;
      detailReturn = origin;
      setMenu(false);
      detail.replaceChildren();
      const detailHead = node("div", "pxr-detail-head");
      const state = node("span", "pxr-saved");
      state.append(icon("check"), node("span", "", "已在文物图录中标记"));
      const close = button("pxr-close", "关闭文物介绍", "close");
      detailHead.append(state, close);
      const detailContent = node("div", "pxr-detail-content");
      const objectTitle = node("h3", "", item.name);
      detailContent.append(objectTitle);
      if (item.en) detailContent.append(node("p", "pxr-detail-en", item.en));
      if (item.image) {
        const image = node("img", "pxr-object-photo");
        image.src = assetURL(item.image);
        image.alt = item.name;
        listen(image, "error", () => image.hidden = true);
        detailContent.append(image);
      }
      if (item.short) detailContent.append(node("p", "pxr-lead", item.short));
      if (item.detail && item.detail !== item.short) detailContent.append(node("p", "pxr-description", item.detail));
      const source = typeof item.source === "string" ? item.source : item.source?.url;
      if (source && /^https?:\/\//i.test(source)) {
        const ref = node("a", "pxr-source");
        ref.href = source;
        ref.target = "_blank";
        ref.rel = "noopener noreferrer";
        ref.append(node("span", "", "查看资料来源"), icon("source"));
        detailContent.append(ref);
      }
      detail.append(detailHead, detailContent);
      detail.hidden = false;
      dialog.classList.add("pxr-has-detail");
      measure();
      focusObject(item);
      recordDiscovery(item.id);
      updateRecord();
      listen(close, "click", () => hideDetail());
      close.focus({ preventScroll: true });
    }

    for (const item of artifacts) {
      const markerLabel = item.hotspotType === "viewpoint" ? item.title : item.name;
      const marker = button("pxr-marker", item.title || "查看" + item.name);
      marker.style.left = percent(item.x) + "%";
      marker.style.top = percent(item.y) + "%";
      marker.classList.toggle("pxr-align-left", percent(item.x) > 67);
      const point = node("span", "pxr-point");
      point.append(icon("dot"));
      marker.append(point, node("span", "pxr-marker-name", markerLabel));
      markers.set(item.id, marker);
      plane.append(marker);
      listen(marker, "focus", () => {
        if (marker.matches(":focus-visible") && !selected) focusObject(item);
      });
      listen(marker, "click", () => showDetail(item, marker));
      const entry = button("pxr-index-item", "查看" + item.name);
      entry.append(node("span", "pxr-item-name", item.name), node("span", "pxr-item-state"), icon("next"));
      menu.append(entry);
      listButtons.set(item.id, entry);
      listen(entry, "click", () => showDetail(item, menuButton));
    }
    if (!artifacts.length) menuButton.disabled = true;
    updateRecord();

    function coords(event) {
      const box = stage.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    }
    function gesture() {
      const [a, b] = pointers.values();
      if (!b) return { center: a, distance: 0 };
      return { center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, distance: Math.hypot(a.x - b.x, a.y - b.y) };
    }
    listen(stage, "pointerdown", event => {
      if (event.button !== 0 || event.target.closest("button") || !initialized) return;
      if (!menu.hidden) setMenu(false);
      stage.focus({ preventScroll: true });
      pointers.set(event.pointerId, coords(event));
      stage.setPointerCapture(event.pointerId);
      stage.classList.add("pxr-drag");
    });
    listen(stage, "pointermove", event => {
      if (!pointers.has(event.pointerId)) return;
      const before = gesture();
      pointers.set(event.pointerId, coords(event));
      const after = gesture();
      const ratio = before.distance > 1 && after.distance > 1 ? after.distance / before.distance : 1;
      zoom(scale * ratio, before.center, after.center);
    });
    function finishPointer(event) {
      pointers.delete(event.pointerId);
      if (!pointers.size) stage.classList.remove("pxr-drag");
    }
    listen(stage, "lostpointercapture", finishPointer);
    listen(stage, "pointercancel", finishPointer);
    listen(stage, "pointerup", finishPointer);
    listen(stage, "wheel", event => {
      if (event.target.closest("button")) return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1);
      zoom(scale * Math.exp(-clamp(delta, -180, 180) / 490), coords(event));
    }, { passive: false });
    listen(stage, "dblclick", event => {
      if (!event.target.closest("button")) zoom(scale > 1.6 ? 1 : 2, coords(event));
    });
    listen(zoomIn, "click", () => zoom(scale * 1.25));
    listen(out, "click", () => zoom(scale / 1.25));
    listen(reset, "click", () => measure(true));
    listen(menuButton, "click", () => setMenu(menu.hidden));
    listen(dialog, "click", event => {
      if (!menu.hidden && !menu.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
    });
    function dismissTop() {
      if (!menu.hidden) setMenu(false, true);
      else if (selected) hideDetail();
      else closeRoom();
    }
    listen(dialog, "cancel", event => { event.preventDefault(); dismissTop(); });
    listen(dialog, "keydown", event => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        dismissTop();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey || !menu.hidden || detail.contains(event.target)) return;
      const step = event.shiftKey ? 120 : 45;
      switch (event.key) {
        case "ArrowLeft": x += step; paint(); break;
        case "ArrowRight": x -= step; paint(); break;
        case "ArrowUp": y += step; paint(); break;
        case "ArrowDown": y -= step; paint(); break;
        case "+": case "=": zoom(scale * 1.25); break;
        case "-": zoom(scale / 1.25); break;
        case "0": measure(true); break;
        default: return;
      }
      event.preventDefault();
    });
    listen(back, "click", () => closeRoom());
    listen(window, "storage", event => { if (!event.key || event.key === storageKey) updateRecord(); });
    listen(window, "palace:progress", updateRecord);
    const observer = new ResizeObserver(() => measure());
    observer.observe(stage);
    function closeRoom(restore = true) {
      scope.abort();
      observer.disconnect();
      if (dialog.open) dialog.close();
      dialog.remove();
      document.documentElement.classList.remove("pxr-open");
      active = null;
      if (restore && opener?.isConnected) opener.focus({ preventScroll: true });
      onClose?.();
    }
    active = { close: closeRoom };
    document.documentElement.classList.add("pxr-open");
    dialog.showModal();
    back.focus({ preventScroll: true });
    listen(photo, "load", () => measure(true));
    listen(photo, "error", () => {
      status.textContent = "实景图暂时无法载入，可从下方文物目录继续探索。";
      tools.hidden = true;
    });
    photo.src = assetURL(palace.room);
    return true;
  }

  window.startPalaceExplore = startPalaceExplore;
  window.closePalaceExplore = () => active?.close();
  window.getPalaceDiscoveries = discoveries;
})();

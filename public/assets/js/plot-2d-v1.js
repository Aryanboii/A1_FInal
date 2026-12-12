/* 2D SVG renderer: fallback when WebGL is unavailable (and an optional "2D plan" mode). Same API as the 3D renderer. */
const NS = "http://www.w3.org/2000/svg";
const mkEl = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
const STC = { available: "#2e9e5b", booked: "#f28c28", sold: "#d64545", hold: "#e6c229", reserved: "#3b82f6" };

export function create2D(el, data, hooks = {}) {
  const plots = data.plots, B = { x: 60, y: 20, w: 1420, h: 1140 };
  const svg = mkEl("svg", { viewBox: `${B.x} ${B.y} ${B.w} ${B.h}`, role: "img", "aria-label": "2D layout plan of Shri Ram Enclave. Use the plot list for a keyboard-accessible alternative." }, el);
  svg.style.cssText = "width:100%;height:100%;display:block;touch-action:none;background:#f4eee6;cursor:grab;user-select:none";
  const g = mkEl("g", {}, svg);
  const poly = pts => pts.map(p => p.join(",")).join(" ");
  mkEl("polygon", { points: poly(data.site.boundary), fill: "#dde7cc", stroke: "#ff5a00", "stroke-width": 3 }, g);
  mkEl("polygon", { points: poly(data.site.tail), fill: "#e9eedd", stroke: "#ff8a4c", "stroke-width": 2 }, g);
  const RC = { 30: "#4b4e56", 24: "#575b64", 22: "#61656e" };
  for (const r of data.roads) for (const pl of r.polygons) mkEl("path", { d: pl.map(ring => "M" + ring.map(p => p.join(",")).join("L") + "Z").join(""), fill: RC[r.widthFt], "fill-rule": "evenodd" }, g);
  const mr = data.mainRoad; mkEl("rect", { x: mr.x[0], y: mr.y[0], width: mr.x[1] - mr.x[0], height: mr.y[1] - mr.y[0], fill: "#43464e" }, g);
  const txt = (t, x, y, o = {}) => { const e = mkEl("text", { x, y, "text-anchor": "middle", "dominant-baseline": "central", "font-family": "Archivo, Arial, sans-serif", "font-weight": 700, ...o }, g); e.textContent = t; return e; };
  txt("MAIN ROAD", (mr.x[0] + mr.x[1]) / 2, (mr.y[0] + mr.y[1]) / 2, { fill: "#f4efe7", "font-size": 22, "letter-spacing": 4 });
  for (const l of data.roadLabels) txt(l.text, l.x, l.y, { fill: "#f4efe7", "font-size": 15, transform: l.rot ? `rotate(90 ${l.x} ${l.y})` : null, "pointer-events": "none" });
  const els = plots.map(p => { const e = mkEl("polygon", { points: poly(p.polygon), fill: p.color, stroke: "#4d433c", "stroke-width": 1.2, "data-p": p.plotNumber, "stroke-linejoin": "round" }, g); e.style.cursor = "pointer"; return e; });
  const labels = plots.map(p => txt(p.plotNumber, p.labelPoint[0], p.labelPoint[1], { fill: "#1d1612", "font-size": Math.min(15, Math.max(8, p.inradiusPx * 0.75)), "pointer-events": "none" }));
  const dots = plots.map(p => mkEl("circle", { cx: p.labelPoint[0], cy: p.labelPoint[1] - Math.min(18, p.inradiusPx * 0.95), r: 3.6, fill: "#fff", stroke: "#fff", "stroke-width": 1, "pointer-events": "none", display: "none" }, g));
  const selOut = mkEl("polygon", { fill: "none", stroke: "#ff5a00", "stroke-width": 4, "stroke-linejoin": "round", "pointer-events": "none", display: "none" }, g);
  const idx = new Map(plots.map((p, i) => [p.plotNumber, i])); let styleOf = () => "normal", sel = -1;

  /* view box pan / zoom (wheel, drag, pinch) */
  let vb = { ...B };
  const setVB = () => svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  const aspect = () => (el.clientWidth || 1) / (el.clientHeight || 1);
  function fit() { const a = aspect(); let w = B.w, h = B.h; if (w / h < a) w = h * a; else h = w / a; vb = { x: B.x + B.w / 2 - w / 2, y: B.y + B.h / 2 - h / 2, w, h }; setVB(); }
  function zoomAt(f, cx, cy) { const nw = Math.min(B.w * 1.6, Math.max(140, vb.w * f)), k = nw / vb.w; vb = { x: cx - (cx - vb.x) * k, y: cy - (cy - vb.y) * k, w: nw, h: vb.h * k }; setVB(); }
  const toSvg = (cx, cy) => { const r = svg.getBoundingClientRect(); return [vb.x + (cx - r.left) / r.width * vb.w, vb.y + (cy - r.top) / r.height * vb.h]; };
  const ptrs = new Map(); let drag = null, pinch = 0;
  const onWheel = e => { e.preventDefault(); const [x, y] = toSvg(e.clientX, e.clientY); zoomAt(e.deltaY > 0 ? 1.15 : 0.87, x, y); };
  const onDown = e => { svg.setPointerCapture && svg.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); drag = { x: e.clientX, y: e.clientY, vx: vb.x, vy: vb.y, moved: 0, t: e.target }; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } };
  const onMove = e => {
    if (!ptrs.has(e.pointerId)) { if (e.pointerType === "mouse") { const p = e.target.getAttribute && e.target.getAttribute("data-p"); hooks.onHover && hooks.onHover(p || null, e.clientX, e.clientY); } return; }
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { const [x, y] = toSvg((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); zoomAt(pinch / d, x, y); } pinch = d; drag && (drag.moved = 99); return; }
    if (!drag) return; const r = svg.getBoundingClientRect(), dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    if (drag.moved > 6) { vb.x = drag.vx - dx / r.width * vb.w; vb.y = drag.vy - dy / r.height * vb.h; setVB(); }
  };
  const onUp = e => { const was = ptrs.has(e.pointerId); ptrs.delete(e.pointerId); pinch = 0; if (!was || !drag) return; if (drag.moved < 7 && ptrs.size === 0) { const p = drag.t.getAttribute && drag.t.getAttribute("data-p"); if (p && hooks.onPick) hooks.onPick(p); } if (ptrs.size === 0) drag = null; };
  svg.addEventListener("wheel", onWheel, { passive: false }); svg.addEventListener("pointerdown", onDown); svg.addEventListener("pointermove", onMove); svg.addEventListener("pointerup", onUp); svg.addEventListener("pointercancel", onUp);
  svg.addEventListener("pointerleave", () => hooks.onHover && hooks.onHover(null));
  const ro = new ResizeObserver(() => fit()); ro.observe(el);

  function paint() {
    plots.forEach((p, i) => { const st = styleOf(p), d = st === "dim"; els[i].setAttribute("fill-opacity", d ? 0.22 : 1); labels[i].setAttribute("fill-opacity", d ? 0.35 : 1); const k = STC[p.status]; dots[i].setAttribute("display", k ? "block" : "none"); if (k) dots[i].setAttribute("fill", k); });
    if (sel >= 0) { els[sel].parentNode.appendChild(els[sel]); selOut.setAttribute("points", poly(plots[sel].polygon)); selOut.setAttribute("display", "block"); g.appendChild(selOut); } else selOut.setAttribute("display", "none");
  }
  paint();
  return {
    kind: "2d", canvas: svg,
    setStyles(fn) { styleOf = fn; paint(); }, setStatuses: paint,
    select(num, opt = {}) { sel = num == null ? -1 : (idx.get(num) ?? -1); paint(); if (sel >= 0 && opt.fly) { const [x, y] = plots[sel].labelPoint, w = Math.min(vb.w, 520), h = w / aspect(); vb = { x: x - w / 2, y: y - h / 2, w, h }; setVB(); } },
    setView() { fit(); }, zoom(f) { zoomAt(f, vb.x + vb.w / 2, vb.y + vb.h / 2); }, resize: fit,
    dispose() { ro.disconnect(); svg.remove(); }
  };
}

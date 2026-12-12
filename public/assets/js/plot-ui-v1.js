/* UI for the plot explorer: search, filters, legend, plot panel, enquiry + WhatsApp hand-off. */
import { STATUS, fmtINR, fmtLakh, estPrice, fmtArea, roadText, matchPlot, isActive, sortPlots } from "./plot-data-v1.js";

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const FILTER0 = { q: "", min: "", max: "", budget: "", road: "", status: "" };

export function createUI(root, data) {
  const plots = data.plots.slice().sort(sortPlots), byNum = new Map(plots.map(p => [p.plotNumber, p]));
  const areas = plots.map(p => p.areaSqYd), minA = Math.min(...areas), maxA = Math.max(...areas);
  const rate = data.meta.startingRatePerSqYd;
  const state = { sel: null, f: { ...FILTER0 }, mode: "3d", r: null };
  const wa = ((document.body && document.body.dataset.wa) || "").replace(/\D/g, "");
  const roadsOpt = [...new Set(plots.flatMap(p => p.roadWidthsFt))].sort((a, b) => b - a);

  root.classList.remove("is-loading", "is-error"); root.classList.add("pe-on");
  root.innerHTML = `
  <div class="pe-app" id="pe-app">
    <button class="pe-ftoggle" type="button" aria-expanded="false" aria-controls="pe-left"><span>Search &amp; filter plots</span><b id="pe-count-m"></b></button>
    <aside class="pe-left" id="pe-left" aria-label="Plot search and filters">
      <div class="pe-card pe-info">
        <div class="pe-kicker">Shri Ram Enclave &middot; Rabhupura</div>
        <p class="pe-facts"><b>${plots.length}</b> plots &middot; <b>${fmtArea(minA)}&ndash;${fmtArea(maxA)}</b> sq. yd.<br>Starting rate <b>${fmtINR(rate)}</b> / sq. yd.</p>
      </div>
      <form class="pe-card pe-filters" id="pe-form" autocomplete="off" novalidate>
        <label class="pe-fl pe-full">Plot number<input id="pe-q" type="search" inputmode="text" placeholder="e.g. 42 or 2A" aria-label="Search by plot number"></label>
        <label class="pe-fl">Min area<input id="pe-min" type="number" inputmode="decimal" min="0" placeholder="sq. yd."></label>
        <label class="pe-fl">Max area<input id="pe-max" type="number" inputmode="decimal" min="0" placeholder="sq. yd."></label>
        <label class="pe-fl pe-full">Budget up to (₹ lakh)<input id="pe-budget" type="number" inputmode="decimal" min="0" placeholder="e.g. 60"></label>
        <label class="pe-fl">Road width<select id="pe-road"><option value="">Any</option>${roadsOpt.map(w => `<option value="${w}">${w} ft</option>`).join("")}</select></label>
        <label class="pe-fl">Availability<select id="pe-status"><option value="">Any</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("")}</select></label>
        <button type="button" class="pe-clear" id="pe-clear">Clear filters</button>
      </form>
      <div class="pe-card pe-legend">
        <div class="pe-h">Colours &amp; availability</div>
        <p class="pe-note">Every plot has its own colour so neighbours are easy to tell apart. <b>The colour does not show availability.</b></p>
        <ul>${Object.values(STATUS).map(s => `<li><i style="background:${s.color}"></i>${s.label}</li>`).join("")}</ul>
        <p class="pe-note">Availability dots appear on plots once verified inventory is connected. Trees and street lights are illustrative.</p>
      </div>
      <div class="pe-card pe-results">
        <div class="pe-h"><span id="pe-count"></span></div>
        <div class="pe-list" id="pe-list" role="list"></div>
      </div>
    </aside>
    <div class="pe-stage" id="pe-stage">
      <div class="pe-view" id="pe-view"></div>
      <div class="pe-ov pe-loadov" id="pe-loadov" role="status"><span class="pe-spin"></span><span id="pe-loadmsg">Loading 3D layout&hellip;</span></div>
      <div class="pe-banner" id="pe-banner" hidden></div>
      <div class="pe-hint" id="pe-hint">Drag to rotate &middot; scroll or pinch to zoom &middot; tap a plot</div>
      <div class="pe-tip" id="pe-tip" hidden></div>
      <div class="pe-compass" id="pe-compass" aria-label="North direction"><svg viewBox="0 0 40 40" aria-hidden="true"><g id="pe-needle"><path d="M20 3l6 17h-12z" fill="#ff5a00"/><path d="M20 37l-6-17h12z" fill="#1d1612" opacity=".7"/></g></svg><span>N</span></div>
      <div class="pe-tools" role="toolbar" aria-label="Map controls">
        <button type="button" data-v="in" aria-label="Zoom in">+</button><button type="button" data-v="out" aria-label="Zoom out">&minus;</button>
        <button type="button" data-v="iso" aria-label="Isometric view" id="pe-t-iso">Iso</button><button type="button" data-v="top" aria-label="Top view">Top</button>
        <button type="button" data-v="fit" aria-label="Fit entire layout">Fit</button><button type="button" data-v="reset" aria-label="Reset camera">Reset</button>
        <button type="button" data-v="mode" aria-label="Switch between 3D and 2D plan" id="pe-t-mode">2D</button><button type="button" data-v="full" aria-label="Toggle fullscreen" id="pe-t-full">Full</button>
      </div>
    </div>
    <aside class="pe-right" id="pe-right" aria-label="Selected plot" aria-live="polite">
      <button class="pe-sheetx" type="button" id="pe-close" aria-label="Close plot details">&times;</button>
      <div id="pe-panel"></div>
    </aside>
  </div>`;
  const $ = s => root.querySelector(s), app = $("#pe-app");
  const ref = { view: $("#pe-view"), list: $("#pe-list"), panel: $("#pe-panel"), right: $("#pe-right"), tip: $("#pe-tip"), load: $("#pe-loadov"), banner: $("#pe-banner"), stage: $("#pe-stage"), hint: $("#pe-hint") };

  /* ---- panel ---- */
  function row(k, v) { return `<div><dt>${k}</dt><dd>${v}</dd></div>`; }
  function renderPanel() {
    const p = state.sel ? byNum.get(state.sel) : null;
    ref.right.classList.toggle("open", !!p);
    if (!p) { ref.panel.innerHTML = `<div class="pe-card pe-empty"><div class="pe-kicker">Shri Ram Enclave</div><h3>Select a plot</h3><p>Click or tap any plot in the layout, or pick one from the list, to see its area, road width, estimated price and availability.</p></div>`; return; }
    const st = STATUS[p.status] || STATUS.unverified, ep = estPrice(p), road = roadText(p);
    const dims = p.dimensions ? esc(p.dimensions.label) : `<span class="pe-mut">See layout plan (not yet verified)</span>`;
    ref.panel.innerHTML = `<div class="pe-card pe-plot">
      <div class="pe-kicker">Shri Ram Enclave</div>
      <h3>Plot No. ${esc(p.plotNumber)} <i class="pe-sw" style="background:${p.color}" title="Plot identity colour (not availability)"></i></h3>
      <dl>
        ${row("Area", `<b>${fmtArea(p.areaSqYd)} sq. yd.</b> <span class="pe-mut">(${Math.round(p.areaSqYd * 9).toLocaleString("en-IN")} sq. ft)</span>`)}
        ${row("Plot shape", esc(p.shape))}
        ${row("Dimensions", dims)}
        ${row("Road width", road ? esc(road) : `<span class="pe-mut">Not shown on plan</span>`)}
        ${row("Facing", p.facing ? esc(p.facing) : `<span class="pe-mut">Not verified</span>`)}
        ${row("Availability", `<span class="pe-st"><i style="background:${st.color}"></i>${st.label}${p.status === "unverified" ? ` <span class="pe-mut">&ndash; check with our team</span>` : ""}</span>`)}
        ${row("Rate", p.pricePerSqYd ? `${fmtINR(p.pricePerSqYd)} / sq. yd. <span class="pe-mut">(${p.priceBasis === "advertised starting rate" ? "advertised starting rate" : "per inventory"})</span>` : `<span class="pe-mut">On request</span>`)}
      </dl>
      ${ep ? `<div class="pe-price"><span>Estimated basic price</span><b>${fmtINR(ep)}</b><small>${fmtLakh(ep)} &middot; ${fmtArea(p.areaSqYd)} &times; ${fmtINR(p.pricePerSqYd)}. PLC and other charges are extra; the final rate and price are confirmed by our team.</small></div>` : ""}
      ${p.verify && p.verify.length ? `<p class="pe-flag">Layout data for this plot is flagged for verification against the approved plan; please confirm details with our team.</p>` : ""}
      <div class="pe-act">
        <button type="button" class="pe-b pe-b1" data-act="enq">Enquire About This Plot</button>
        <button type="button" class="pe-b pe-b2" data-act="visit">Schedule Site Visit</button>
        ${wa.length >= 10 ? `<a class="pe-b pe-b3" data-act="wa" target="_blank" rel="noopener" href="${esc(waLink(p))}">WhatsApp this plot</a>` : ""}
      </div></div>`;
  }
  const waLink = p => `https://wa.me/${wa}?text=${encodeURIComponent(`Hello A1 Infratech, I am interested in Plot No. ${p.plotNumber} at Shri Ram Enclave, Rabhupura. Please share its area, price and availability.`)}`;
  function openEnquiry(p, visit) {
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
    app.classList.remove("pe-full"); document.documentElement.classList.remove("pe-lock");
    const road = roadText(p);
    const lines = [visit ? "Request: Schedule a site visit" : null, `Interested in Plot No. ${p.plotNumber}`, `Area: ${fmtArea(p.areaSqYd)} sq. yd.`, road ? `Road Width: ${road.replace(" (corner plot)", "")}` : null, "Source: 3D Plot Explorer"].filter(Boolean);
    const ctx = { plot: p.plotNumber, title: visit ? `Site visit: Plot No. ${p.plotNumber}` : `Enquire about Plot No. ${p.plotNumber}`, note: `Plot No. ${p.plotNumber} \u00b7 ${fmtArea(p.areaSqYd)} sq. yd.${road ? " \u00b7 " + road.replace(" (corner plot)", "") + " road" : ""}`, lines };
    if (window.A1Enquiry) window.A1Enquiry.open(ctx); else { const b = document.querySelector('[data-open="customer"]'); if (b) b.click(); }
  }
  ref.right.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (!b) return; const p = byNum.get(state.sel); if (!p) return; if (b.dataset.act === "enq") openEnquiry(p, false); else if (b.dataset.act === "visit") openEnquiry(p, true); else if (b.dataset.act === "wa" && window.dataLayer) window.dataLayer.push({ event: "plot_whatsapp", plot: p.plotNumber }); });
  $("#pe-close").addEventListener("click", () => select(null));

  /* ---- list / filters ---- */
  function applyFilters(opt = {}) {
    const f = state.f, act = isActive(f), match = new Set(plots.filter(p => matchPlot(p, f)).map(p => p.plotNumber));
    state.match = match; state.act = act;
    if (state.r) state.r.setStyles(p => (act ? (match.has(p.plotNumber) ? "match" : "dim") : "normal"));
    const list = act ? plots.filter(p => match.has(p.plotNumber)) : plots;
    const txt = act ? `${match.size} of ${plots.length} plots match` : `All ${plots.length} plots`;
    $("#pe-count").textContent = txt; $("#pe-count-m").textContent = act ? `${match.size} match` : `${plots.length} plots`;
    ref.list.innerHTML = list.length ? list.map(p => { const ep = estPrice(p), st = STATUS[p.status] || STATUS.unverified; return `<button type="button" role="listitem" class="pe-item${p.plotNumber === state.sel ? " on" : ""}" data-p="${esc(p.plotNumber)}" aria-pressed="${p.plotNumber === state.sel}"><i style="background:${p.color}"></i><b>${esc(p.plotNumber)}</b><span>${fmtArea(p.areaSqYd)} sq. yd.</span><em>${ep ? fmtLakh(ep) : ""}</em>${p.status !== "unverified" ? `<u style="background:${st.color}" title="${st.label}"></u>` : ""}</button>`; }).join("") : `<p class="pe-none">No plots match these filters. Try widening the area or budget.</p>`;
  }
  const form = $("#pe-form"); let tmr = 0;
  const map = { "pe-q": "q", "pe-min": "min", "pe-max": "max", "pe-budget": "budget", "pe-road": "road", "pe-status": "status" };
  form.addEventListener("input", e => { const k = map[e.target.id]; if (!k) return; state.f[k] = e.target.value.trim(); clearTimeout(tmr); tmr = setTimeout(() => applyFilters(), 120); });
  form.addEventListener("submit", e => e.preventDefault());
  $("#pe-clear").addEventListener("click", () => { state.f = { ...FILTER0 }; form.querySelectorAll("input,select").forEach(i => (i.value = "")); applyFilters(); });
  ref.list.addEventListener("click", e => { const b = e.target.closest("[data-p]"); if (b) { select(b.dataset.p, { fly: true }); if (matchMedia("(max-width:900px)").matches) ref.stage.scrollIntoView({ block: "start", behavior: "smooth" }); } });
  $(".pe-ftoggle").addEventListener("click", e => { const o = $("#pe-left").classList.toggle("open"); e.currentTarget.setAttribute("aria-expanded", o); });

  function select(num, opt = {}) {
    state.sel = num && byNum.has(num) ? num : null;
    if (state.r) state.r.select(state.sel, opt);
    renderPanel();
    ref.list.querySelectorAll(".pe-item").forEach(b => { const on = b.dataset.p === state.sel; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); if (on && opt.fly) b.scrollIntoView({ block: "nearest" }); });
    try { history.replaceState(null, "", state.sel ? "#plot-" + encodeURIComponent(state.sel) : location.pathname + location.search); } catch (e) {}
    if (state.sel) hideHint();
  }
  function hideHint() { ref.hint.classList.add("gone"); }

  /* ---- renderer lifecycle ---- */
  const hooks = {
    onPick: n => select(n), onContextLost: () => { banner("The 3D view stopped (graphics memory was reclaimed). Showing the 2D plan instead."); setMode("2d"); },
    onCamera: deg => { const n = $("#pe-needle"); if (n) n.setAttribute("transform", `rotate(${(deg + (data.meta.northDegClockwiseFromPlanUp || 0)).toFixed(1)} 20 20)`); },
    onHover: (n, x, y) => { const p = n && byNum.get(n); if (!p) { ref.tip.hidden = true; return; } const r = ref.stage.getBoundingClientRect(); ref.tip.hidden = false; ref.tip.textContent = `Plot ${p.plotNumber} \u00b7 ${fmtArea(p.areaSqYd)} sq. yd.`; ref.tip.style.left = Math.min(r.width - 150, Math.max(6, x - r.left + 14)) + "px"; ref.tip.style.top = Math.max(6, y - r.top - 34) + "px"; }
  };
  function banner(msg) { ref.banner.hidden = !msg; ref.banner.textContent = msg || ""; }
  async function setMode(m) {
    if (state.r) { state.r.dispose(); state.r = null; }
    ref.view.innerHTML = ""; ref.load.hidden = false; $("#pe-loadmsg").textContent = m === "3d" ? "Loading 3D layout\u2026" : "Loading 2D plan\u2026";
    let r = null;
    if (m === "3d") {
      try { const mod = await import("./plot-3d-v1.js"); r = mod.create3D(ref.view, data, hooks); state.mode = "3d"; }
      catch (e) { console.warn("3D explorer unavailable, using 2D plan:", e && e.message); banner("3D view isn\u2019t supported on this device or browser, so you\u2019re seeing the interactive 2D plan."); m = "2d"; }
    }
    if (!r) { const mod = await import("./plot-2d-v1.js"); r = mod.create2D(ref.view, data, hooks); state.mode = "2d"; }
    state.r = r; ref.load.hidden = true;
    root.classList.toggle("is-2d", state.mode === "2d");
    $("#pe-t-mode").textContent = state.mode === "3d" ? "2D" : "3D"; $("#pe-t-iso").disabled = state.mode === "2d";
    applyFilters(); r.select(state.sel); r.setStatuses();
  }
  $(".pe-tools").addEventListener("click", e => {
    const b = e.target.closest("[data-v]"); if (!b || !state.r) return; const v = b.dataset.v; hideHint();
    if (v === "in") state.r.zoom(0.72); else if (v === "out") state.r.zoom(1.38);
    else if (v === "mode") { banner(""); setMode(state.mode === "3d" ? "2d" : "3d"); }
    else if (v === "full") toggleFull(); else state.r.setView(v);
  });
  function toggleFull() {
    const on = document.fullscreenElement === app || app.classList.contains("pe-full");
    if (!on) { if (app.requestFullscreen) app.requestFullscreen().catch(() => { app.classList.add("pe-full"); document.documentElement.classList.add("pe-lock"); }); else { app.classList.add("pe-full"); document.documentElement.classList.add("pe-lock"); } }
    else { if (document.fullscreenElement) document.exitFullscreen(); app.classList.remove("pe-full"); document.documentElement.classList.remove("pe-lock"); }
  }
  document.addEventListener("keydown", e => { if (e.key === "Escape" && app.classList.contains("pe-full")) toggleFull(); });
  ["pointerdown", "wheel", "touchstart"].forEach(t => ref.stage.addEventListener(t, hideHint, { passive: true, once: true }));

  renderPanel(); applyFilters();
  return {
    async start() {
      await setMode("3d");
      const m = /^#plot-(.+)$/.exec(location.hash); if (m) select(decodeURIComponent(m[1]), { fly: true });
    },
    select, state,
    dispose() { if (state.r) state.r.dispose(); root.innerHTML = ""; }
  };
}

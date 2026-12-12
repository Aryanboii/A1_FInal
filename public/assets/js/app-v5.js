/* HVR Infratech: home page behaviour (media viewer, enquiry form, first-visit popup). */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const setMenu = () => { const mn = $("#mn"), mb = $("#mb"); if (mn) mn.classList.remove("o"); if (mb) { mb.setAttribute("aria-expanded", "false"); mb.textContent = "Menu"; } document.body.style.overflow = ""; };
  /* ---- media viewer (videos + images) ---- */
  const vw = $("#vw"), vc = $("#vc"), vt = $("#vt");
  const showMedia = (markup, title) => { vc.innerHTML = markup; vt.textContent = title || ""; vw.showModal(); };
  const closeMedia = () => { if (vw.open) vw.close(); };
  vw.addEventListener("close", () => { vc.innerHTML = ""; });
  $(".x", vw).addEventListener("click", closeMedia);
  vw.addEventListener("click", e => { if (e.target === vw) closeMedia(); });
  $$(".vt").forEach(b => b.addEventListener("click", () => showMedia('<video src="' + b.dataset.v + '" controls autoplay playsinline></video>', $("b", b).textContent)));
  $$(".dt").forEach(b => b.addEventListener("click", () => showMedia('<img src="' + $("img", b).src + '" alt="">', "Shri Ram Enclave · layout plan")));

  /* ---- enquiry form ---- */
  const eq = $("#eq"), f = $("form", eq), fl = $(".fl", f), ok = $(".ok", f), el = f.elements;
  let mode = "customer", ctx = null;   /* ctx: optional plot context handed over by the 3D plot explorer */
  const trk = (() => { try { const q = new URLSearchParams(location.search), k = ["utm_source", "utm_medium", "utm_campaign", "gclid", "fbclid"]; let s = sessionStorage.getItem("a1u") || ""; const n = k.filter(x => q.get(x)).map(x => x + "=" + q.get(x)).join("&"); if (n && !s) { s = n; sessionStorage.setItem("a1u", s); } return s; } catch { return ""; } })();
  function openForm(m, prop, auto, c) {
    mode = m; ctx = m === "customer" && c && Array.isArray(c.lines) ? c : null; f.reset(); fl.hidden = false; ok.hidden = true; $(".er", f).textContent = "";
    $$(".cu", eq).forEach(e => e.hidden = m !== "customer"); $$(".pa", eq).forEach(e => e.hidden = m !== "partner");
    $("h3", fl).textContent = m === "partner" ? "Become a Channel Partner" : "Enquire about Rabhupura plots";
    $("p", fl).textContent = m === "partner" ? "Share a few details and our team will get in touch about the Rabhupura channel partner programme." : "Share your budget and requirement. Our team will call you with plot availability and arrange a free site visit.";
    if (ctx) { $("h3", fl).textContent = ctx.title || "Enquire about this plot"; }
    let pl = $(".eq-plot", fl); if (!pl) { pl = document.createElement("div"); pl.className = "eq-plot"; $("p", fl).after(pl); }
    pl.hidden = !ctx; pl.textContent = ctx ? ctx.note || "" : "";
    setMenu(); if (!eq.open) eq.showModal();
    if (!auto) setTimeout(() => el.name.focus(), 60); else { const m = $(".eq-main", eq); m.setAttribute("tabindex", "-1"); m.focus({ preventScroll: true }); }
  }
  /* public hook for the 3D plot explorer: A1Enquiry.open({ title, note, lines:[...] }) opens this same dialog and submits through /api/leads */
  window.A1Enquiry = { open(c) { openForm("customer", "", false, c); try { window.dataLayer && window.dataLayer.push({ event: "plot_enquiry_open", plot: c && c.plot }); } catch {} } };
  const closeForm = () => { if (eq.open) eq.close(); };
  $(".x", eq).addEventListener("click", closeForm); $(".skip", eq).addEventListener("click", closeForm);
  eq.addEventListener("click", e => { if (e.target === eq) closeForm(); });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-open]"); if (!b) return; e.preventDefault();
    openForm(b.dataset.open);
  });
  f.addEventListener("submit", async e => {
    e.preventDefault(); const er = $(".er", f), btn = $("[type=submit]", f); er.textContent = "";
    if (!el.name.value.trim() || el.phone.value.replace(/\D/g, "").length < 10) { er.textContent = "Please enter your name and a valid 10-digit phone number."; return; }
    btn.disabled = true; btn.textContent = "Sending…";
    const fd = Object.fromEntries(new FormData(f)); let message = "";
    if (mode === "customer") message = [fd.budget && "Budget: " + fd.budget, fd.requirement && "Requirement: " + fd.requirement].filter(Boolean).join(" | ");
    if (mode === "customer" && ctx) message = ctx.lines.concat(message ? [message] : []).join("\n");   /* e.g. "Interested in Plot No. 42 / Area: ... / Source: 3D Plot Explorer" */
    const payload = { name: fd.name, phone: fd.phone, website: fd.website, experience: fd.experience || "", profession: fd.profession || "", message, property: mode === "customer" ? "Rabhupura - Shri Ram Enclave" : "", type: mode, page: location.pathname, utm: trk, ref: document.referrer };
    try {
      const r = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }), j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Could not send");
      writeQ(readQ().filter(p => p.phone != payload.phone || p.type != payload.type));
      try { localStorage.setItem("hvr_enq_done", String(Date.now())); } catch {}
      fl.hidden = true; ok.hidden = false; setTimeout(closeForm, 3500);
    } catch (x) {
      const net = x.message === "Failed to fetch" || /Server error|Too many/.test(x.message) || x instanceof TypeError;
      if (net) {                                   /* never lose the lead: keep it on the phone, retry automatically, tell the visitor it is safe */
        enqueue(payload); fl.hidden = true; ok.hidden = false;
        const pp = $("p", ok); if (pp) pp.textContent = "Your enquiry is saved and will reach our team automatically. You can keep browsing.";
        setTimeout(closeForm, 4000); flushSoon();
      } else er.textContent = x.message;
    }
    btn.disabled = false; btn.textContent = "Submit";
  });
  /* ---- lead safety queue: a lead that cannot be sent stays on the phone and is re-sent until the server accepts it ---- */
  const QK = "a1q";
  const readQ = () => { try { return JSON.parse(localStorage.getItem(QK) || "[]"); } catch { return []; } };
  const writeQ = q => { try { localStorage.setItem(QK, JSON.stringify(q)); } catch {} };
  function enqueue(p) { const q = readQ().filter(x => x.phone != p.phone || x.type != p.type); q.push(p); writeQ(q); }
  let flushing = false, again = false, tries = 0;
  async function flush() {
    if (flushing) { again = true; return; } const q = readQ(); if (!q.length) { tries = 0; return; } flushing = true;
    const keep = [];
    for (const p of q) {
      try { const r = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p), keepalive: true });
        if (!r.ok && (r.status >= 500 || r.status === 429)) keep.push(p); }
      catch { keep.push(p); }
    }
    writeQ(keep.concat(readQ().filter(x => !q.some(y => y.phone == x.phone && y.type == x.type)))); flushing = false;
    if (keep.length) setTimeout(flush, Math.min(60000, 4000 * ++tries)); else { tries = 0; if (again) { again = false; flush(); } }   /* keep trying 4 s, 8 s, 12 s ... up to every minute */
  }
  const flushSoon = () => setTimeout(flush, 1500);
  addEventListener("load", flushSoon); addEventListener("online", flush);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) flush(); });
  setInterval(flush, 30000);

  /* ---- enquiry popup ----
     Desktop: opens ~1 s after the page loads. Mobile: opens after POP_MOBILE_MS (Google can down-rank mobile pages that
     cover the content the moment a visitor arrives from search; set POP_MOBILE_MS = 600 to open instantly if you prefer).
     Home page: every load. Other pages: once per browser session. Not shown for 24 h after a visitor submits an enquiry. */
  const POP_DESKTOP_MS = 1200, POP_MOBILE_MS = 7000;
  let done = false; try { done = Date.now() - Number(localStorage.getItem("hvr_enq_done") || 0) < 864e5; } catch {}
  let seen = false; try { seen = document.body.dataset.pop === "session" && !!sessionStorage.getItem("hvr_pop"); } catch {}
  if (!done && !seen) {
    const ms = matchMedia("(max-width:900px)").matches ? POP_MOBILE_MS : POP_DESKTOP_MS;
    const pop = () => { if (document.querySelector("dialog[open]")) return; try { sessionStorage.setItem("hvr_pop", "1"); } catch {} openForm("customer", "", true); };
    setTimeout(pop, ms);
  }
})();

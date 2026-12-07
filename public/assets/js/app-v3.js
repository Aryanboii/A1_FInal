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
  let mode = "customer";
  const trk = (() => { try { const q = new URLSearchParams(location.search), k = ["utm_source", "utm_medium", "utm_campaign", "gclid", "fbclid"]; let s = sessionStorage.getItem("a1u") || ""; const n = k.filter(x => q.get(x)).map(x => x + "=" + q.get(x)).join("&"); if (n && !s) { s = n; sessionStorage.setItem("a1u", s); } return s; } catch { return ""; } })();
  const props = ["rabhupura", "flats", "land"].map(id => { const h = $("#" + id + " h2"); return h ? h.textContent.trim() : null; }).filter(Boolean);
  el.property.innerHTML = '<option value="">Select a property</option>' + props.map(p => "<option>" + p + "</option>").join("") + "<option>Not sure — suggest me</option>";
  function openForm(m, prop, auto) {
    mode = m; f.reset(); fl.hidden = false; ok.hidden = true; $(".er", f).textContent = "";
    $$(".cu", eq).forEach(e => e.hidden = m !== "customer"); $$(".pa", eq).forEach(e => e.hidden = m !== "partner");
    $("h3", fl).textContent = m === "partner" ? "Become a Channel Partner" : (auto ? "Looking for a plot, flat or land?" : "Enquire about a property");
    $("p", fl).textContent = m === "partner" ? "Share a few details and our team will get in touch about the programme." : "Tell us a little and our sales team will call you shortly. You can browse the website right after.";
    if (prop) { const q = prop.toLowerCase(), o = [...el.property.options].find(o => o.value && (q.includes(o.text.toLowerCase()) || o.text.toLowerCase().includes(q))); if (o) el.property.value = o.value; }
    setMenu(); if (!eq.open) eq.showModal();
    if (!auto) setTimeout(() => el.name.focus(), 60); else { const m = $(".eq-main", eq); m.setAttribute("tabindex", "-1"); m.focus({ preventScroll: true }); }
  }
  const closeForm = () => { if (eq.open) eq.close(); };
  $(".x", eq).addEventListener("click", closeForm); $(".skip", eq).addEventListener("click", closeForm);
  eq.addEventListener("click", e => { if (e.target === eq) closeForm(); });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-open]"); if (!b) return; e.preventDefault();
    openForm(b.dataset.open, b.dataset.prop || (b.closest("[id]") && ({ rabhupura: "Rabhupura", flats: "Flats in Delhi NCR", land: "Land anywhere in India" })[b.closest("article[id]")?.id]));
  });
  f.addEventListener("submit", async e => {
    e.preventDefault(); const er = $(".er", f), btn = $("[type=submit]", f); er.textContent = "";
    if (!el.name.value.trim() || el.phone.value.replace(/\D/g, "").length < 10) { er.textContent = "Please enter your name and a valid 10-digit phone number."; return; }
    btn.disabled = true; btn.textContent = "Sending…";
    const payload = { ...Object.fromEntries(new FormData(f)), type: mode, page: location.pathname, utm: trk, ref: document.referrer };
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

  /* ---- first thing a visitor sees: the enquiry popup on every page load ----
     (not shown again for 24 h once the visitor has submitted an enquiry) */
  let done = false; try { done = Date.now() - Number(localStorage.getItem("hvr_enq_done") || 0) < 864e5; } catch {}
  if (!done) {
    const pop = () => { if (!document.querySelector("dialog[open]")) openForm("customer", "", true); };
    document.readyState === "loading" ? addEventListener("DOMContentLoaded", () => setTimeout(pop, 600)) : setTimeout(pop, 600);
  }
})();

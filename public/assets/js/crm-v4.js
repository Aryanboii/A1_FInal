/* A1 Infratech CRM v4 - buyers, channel partners and hiring leads in one place. Mobile first. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- configuration ---------- */
  const COL = { New: "#38bdf8", Contacted: "#a78bfa", "Not Reachable": "#94a3b8", Interested: "#34d399", "Follow-up": "#fbbf24", "Site Visit": "#fb923c", Meeting: "#fb923c", Interview: "#fb923c", Negotiation: "#f472b6", Won: "#22c55e", Lost: "#64748b" };
  const PIPE = {
    customer: ["New", "Contacted", "Not Reachable", "Interested", "Follow-up", "Site Visit", "Negotiation", "Won", "Lost"],
    partner: ["New", "Contacted", "Not Reachable", "Interested", "Follow-up", "Meeting", "Won", "Lost"],
    career: ["New", "Contacted", "Not Reachable", "Interested", "Follow-up", "Interview", "Won", "Lost"]
  };
  const WON = { customer: "Booked", partner: "Onboarded", career: "Hired" };
  const BOOK = { customer: "Site Visit", partner: "Meeting", career: "Interview" };
  const TYPE = { customer: { l: "Buyer", i: "" }, partner: { l: "Channel Partner", i: "" }, career: { l: "Hiring", i: "" } };
  const TABS = [["today", "Today"], ["customer", "Buyers"], ["partner", "Partners"], ["career", "Hiring"], ["all", "All"], ["insights", "Insights"]];
  const TEAM = ["Vikram Rajput", "Pallavi Dwivedi", "Sanjay Kumar Singh", "Hari Om", "Aryan", "M. Jain"];
  const PROJECTS = ["Rabhupura", "Flats in Delhi NCR", "Land anywhere in India", "Not sure"];
  const LOST = ["Not interested", "Wrong number", "Budget issue", "Bought elsewhere", "Not eligible", "No response"];
  const NOTE_CHIPS = ["Spoke, will think", "Asked to call later", "Not picking", "Wants brochure on WhatsApp", "Site visit planned", "Price too high"];
  const SIZE = 60;

  /* ---------- state ---------- */
  let L = [], me = null, tab = "today", sel = 0, selMode = false, shown = SIZE, polled = false;
  const F = { q: "", status: "", assigned: "", period: "all", sort: "new" }, known = new Set(), picked = new Set();
  const label = (l, s) => s === "Won" ? WON[l.type] || "Won" : s;
  const stLabel = (t, s) => s === "Won" ? WON[t] || "Won" : s;

  /* ---------- utils ---------- */
  const T = iso => iso ? new Date(iso + "Z") : null;
  const FU = l => l.followup_at ? new Date(l.followup_at) : null;
  const active = l => l.status !== "Won" && l.status !== "Lost";
  const sameDay = (a, b) => a.toDateString() === b.toDateString();
  const overdue = l => { const f = FU(l); return active(l) && f && f < new Date(); };
  const dueToday = l => { const f = FU(l); return active(l) && f && f >= new Date() && sameDay(f, new Date()); };
  const mins = d => Math.max(0, Math.floor((Date.now() - d) / 6e4));
  const ago = d => { const m = mins(d); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.floor(m / 60) + " h ago" : m < 10080 ? Math.floor(m / 1440) + " d ago" : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }); };
  const wait = m => m < 60 ? m + " min" : m < 1440 ? Math.floor(m / 60) + " h " + (m % 60) + " m" : Math.floor(m / 1440) + " d";
  const pad = n => String(n).padStart(2, "0");
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const at = (days, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h, m, 0, 0); return d; };
  const fuText = s => { const d = new Date(s), n = new Date(), t = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
    if (sameDay(d, n)) return "Today " + t; if (sameDay(d, at(1, 0))) return "Tomorrow " + t; return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) + " " + t; };
  const ph = l => String(l.phone || "").replace(/\D/g, "").slice(-10);
  const phShow = l => { const p = ph(l); return p.length === 10 ? "+91 " + p.slice(0, 5) + " " + p.slice(5) : l.phone; };
  const interest = l => l.type === "customer" ? (l.property || "No project selected") : l.type === "partner" ? ([l.profession, l.experience].filter(Boolean).join(" · ") || "Channel partner enquiry") : ((l.property || "").replace(/^Hiring:\s*/i, "") || "Job application");
  const initials = n => String(n || "").split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join("");
  const toast = (html, err) => { const t = document.createElement("div"); t.className = "toast" + (err ? " err" : ""); t.innerHTML = html; $("#toasts").appendChild(t); setTimeout(() => t.remove(), err ? 5000 : 6500); };

  async function api(u, m, b) {
    const r = await fetch(u, { method: m || "GET", headers: { "Content-Type": "application/json" }, body: b ? JSON.stringify(b) : undefined, credentials: "same-origin" });
    if (r.status === 401 && u !== "/api/login") { showLogin(); throw new Error("Please sign in again"); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Something went wrong");
    return j;
  }
  const guard = fn => async (...a) => { try { return await fn(...a); } catch (e) { toast(esc(e.message || "Error"), true); } };

  /* ---------- login / session ---------- */
  function showLogin() { $("#login").hidden = false; $("#app").hidden = true; }
  const CK = "a1cache";
  const saveCache = () => { try { localStorage.setItem(CK, JSON.stringify({ u: me.user, r: me.role, t: Date.now(), rows: L.slice(0, 2500) })); } catch {} };
  const readCache = () => { try { return JSON.parse(localStorage.getItem(CK) || "null"); } catch { return null; } };
  async function boot() {
    try { const m = await api("/api/me"); if (m.ok) return enter(m); localStorage.removeItem(CK); }
    catch (e) {
      const c = readCache();                                   // no internet: still show the last saved copy of the leads
      if (e instanceof TypeError && c && c.rows) { me = { ok: true, user: c.u, role: c.r, team: [] }; L = c.rows; $("#login").hidden = true; $("#app").hidden = false; $("#who").textContent = c.u; $("#sync").classList.add("off"); L.forEach(l => known.add(l.id)); polled = true; render(); offlineBanner(c.t); setInterval(() => { if (!document.hidden) load().then(() => { $("#hb").hidden = true; health(); }).catch(() => {}); }, 6000); document.addEventListener("visibilitychange", () => { if (!document.hidden && !$("#app").hidden) load().catch(() => {}); }); addEventListener("online", () => load().catch(() => {})); return; }
    }
    showLogin();
  }
  function offlineBanner(t) { const b = $("#hb"); b.hidden = false; b.innerHTML = "<b>You are offline</b><p>Showing the last saved copy of your leads (" + new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) + "). New leads are safe on the server and will appear when you are back online.</p>"; }
  async function enter(m) {
    me = m; $("#login").hidden = true; $("#app").hidden = false; $("#who").textContent = m.user + (m.role === "admin" && String(m.user).toLowerCase() !== "admin" ? " · admin" : "");
    try { sel = +(sessionStorage.getItem("a1sel") || 0); } catch {}
    await load(true); health(); outcomeCheck();
    setInterval(() => { if (!document.hidden && !$("#app").hidden) load().catch(() => {}); }, 6000); document.addEventListener("visibilitychange", () => { if (!document.hidden && !$("#app").hidden) load().catch(() => {}); }); addEventListener("online", () => load().catch(() => {}));
  }
  $("#lf").onsubmit = async e => {
    e.preventDefault(); $("#le").textContent = "";
    try { const m = await api("/api/login", "POST", { user: $("#u").value, pass: $("#pw").value }); $("#pw").value = ""; enter({ ok: true, user: m.user, role: m.role, defaultPass: false, team: [] }); api("/api/me").then(x => { me = x; $("#who").textContent = x.user + (x.role === "admin" && String(x.user).toLowerCase() !== "admin" ? " · admin" : ""); health(); }).catch(() => {}); }
    catch (x) { $("#le").textContent = x.message; }
  };
  async function health() {
    const b = $("#hb");
    try {
      const x = await (await fetch("/api/health")).json(), notes = [];
      if (!x.ok) { b.hidden = false; b.innerHTML = "<b>Leads cannot be saved yet</b><p>" + esc(x.hint) + "</p>" + (x.detail ? "<small>" + esc(x.detail) + "</small>" : "") + (x.sql ? "<pre>" + esc(x.sql) + "</pre><button class='b p s' id='hc'>Copy SQL</button>" : ""); const c = $("#hc"); if (c) c.onclick = () => navigator.clipboard.writeText(x.sql).then(() => c.textContent = "Copied ✓"); return; }
      if (me && me.defaultPass) notes.push("You are using the default password. Set <b>CRM_PASS</b> in Vercel settings.");
      let tip = false; try { tip = x.env && !x.env.TELEGRAM_ALERTS && !x.env.EMAIL_ALERTS && !x.env.WEBHOOK && !localStorage.getItem("a1tip"); } catch {}
      if (tip) notes.push("Tip: turn on instant phone alerts for new leads (Telegram). See CRM_SETUP.md. <button class='b s' id='hbx' style='margin-left:6px'>Got it</button>");
      b.hidden = !notes.length; b.innerHTML = notes.map(n => "<p>" + n + "</p>").join(""); const hx = $("#hbx"); if (hx) hx.onclick = () => { try { localStorage.setItem("a1tip", "1"); } catch {} b.hidden = true; };
    } catch { b.hidden = false; b.innerHTML = "<b>Could not reach the server</b><p>Check your internet connection.</p>"; }
  }

  /* ---------- data ---------- */
  async function load(first) {
    try {
      const rows = await api("/api/leads"); $("#sync").classList.remove("off");
      const fresh = rows.filter(l => !known.has(l.id) && (!polled || first === undefined || true));
      if (polled) announce(fresh); rows.forEach(l => known.add(l.id)); polled = true;
      L = rows; saveCache(); render();
    } catch (e) { $("#sync").classList.add("off"); if (e instanceof TypeError) { const c = readCache(); if (c) offlineBanner(c.t); } if (first) throw e; }
  }
  function announce(fresh) {
    if (!fresh.length) return;
    const l = fresh[0], more = fresh.length > 1 ? ` <small>+${fresh.length - 1} more</small>` : "";
    toast(`<b>New ${esc(TYPE[l.type]?.l || "lead")}</b>: ${esc(l.name)}${more}<br><small>${esc(interest(l))}</small>`);
    try { navigator.vibrate && navigator.vibrate([180, 80, 180]); } catch {}
    if (localStorage.getItem("a1alert")) { beep(); try { if (Notification.permission === "granted") new Notification("New lead: " + l.name, { body: interest(l) + " · " + phShow(l), tag: "a1lead" }); } catch {} }
  }
  let ac; function beep() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.connect(g); g.connect(ac.destination); o.type = "sine"; o.frequency.value = 880; g.gain.setValueAtTime(.12, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .5); o.start(); o.stop(ac.currentTime + .5); } catch {} }
  const patch = async (id, body) => {
    const r = await api("/api/leads/" + id, "PATCH", body);
    if (r.lead) { const i = L.findIndex(x => x.id === id); if (i > -1) L[i] = { ...L[i], ...r.lead }; } else await load();
    if (r.degraded) toast("Saved, but follow-ups/priority need the latest SQL. Open ⋮ menu → Check connection.", true);
    render(); return r;
  };

  /* ---------- filtering ---------- */
  function visible() {
    const q = F.q.trim().toLowerCase(), per = F.period, now = Date.now();
    let R = L.filter(l => (tab === "all" || tab === "insights" || tab === "today" || l.type === tab));
    if (F.status) R = R.filter(l => l.status === F.status);
    if (F.assigned) R = R.filter(l => F.assigned === "__none" ? !l.assigned : F.assigned === "__me" ? (l.assigned || "").toLowerCase() === (me?.user || "").toLowerCase() || (l.assigned || "").toLowerCase().startsWith((me?.user || "~").toLowerCase()) : l.assigned === F.assigned);
    if (per !== "all") R = R.filter(l => per === "today" ? sameDay(T(l.created_at), new Date()) : now - T(l.created_at) < per * 864e5);
    if (q) R = R.filter(l => [l.name, l.phone, l.email, l.property, l.city, l.profession, l.message, l.assigned, l.campaign, l.notes].join(" ").toLowerCase().includes(q));
    const k = { new: (a, b) => b.id - a.id, old: (a, b) => a.id - b.id, fu: (a, b) => (FU(a) || 9e15) - (FU(b) || 9e15), hot: (a, b) => (b.priority === "Hot") - (a.priority === "Hot") || b.id - a.id }[F.sort];
    return R.sort(k);
  }

  /* ---------- rendering ---------- */
  function render() { renderTabs(); renderKpis(); renderChips(); renderAssignees(); renderList(); renderDetail(); renderBulk(); document.title = (L.filter(l => l.status === "New").length ? "(" + L.filter(l => l.status === "New").length + ") " : "") + "A1 CRM"; }
  function renderTabs() {
    $("#tabs").innerHTML = TABS.map(([k, n]) => {
      const c = k === "today" ? L.filter(l => active(l) && (overdue(l) || dueToday(l) || l.status === "New")).length : k === "customer" || k === "partner" || k === "career" ? L.filter(l => l.type === k && l.status === "New").length : k === "all" ? L.filter(l => l.status === "New").length : 0;
      return `<button class="tab${tab === k ? " on" : ""}" data-tab="${k}">${n}${k !== "insights" ? `<i class="${c ? "" : "z"}">${c}</i>` : ""}</button>`;
    }).join("");
    $("#filters").hidden = tab === "insights" || tab === "today";
  }
  function renderKpis() {
    const n = f => L.filter(f).length, d = new Date();
    const items = [["Not contacted", n(l => l.status === "New"), n(l => l.status === "New") > 0], ["Follow-ups due", n(l => active(l) && (overdue(l) || dueToday(l))), n(overdue) > 0], ["Today’s leads", n(l => sameDay(T(l.created_at), d))], ["Hot", n(l => active(l) && l.priority === "Hot")], ["Won (30 d)", n(l => l.status === "Won" && Date.now() - new Date(l.updated_at + "Z") < 30 * 864e5)]];
    $("#kpis").innerHTML = items.map(([a, b, al]) => `<div class="kpi${al ? " alert" : ""}"><b>${b}</b><span>${a}</span></div>`).join("");
  }
  function renderChips() {
    if (tab === "today" || tab === "insights") return;
    const set = tab === "all" ? ["New", "Contacted", "Not Reachable", "Interested", "Follow-up", "Site Visit", "Meeting", "Interview", "Negotiation", "Won", "Lost"] : PIPE[tab];
    $("#chips").innerHTML = `<button class="chip${F.status ? "" : " on"}" data-st="">All</button>` + set.map(s => `<button class="chip${F.status === s ? " on" : ""}" data-st="${s}">${esc(s === "New" ? "New · not contacted" : tab === "all" ? s : stLabel(tab, s))}</button>`).join("");
  }
  function renderAssignees() {
    const s = $("#fAss"), cur = F.assigned, names = [...new Set([...TEAM, ...L.map(l => l.assigned).filter(Boolean)])];
    s.innerHTML = `<option value="">Everyone</option><option value="__me">Assigned to me</option><option value="__none">Unassigned</option>` + names.map(n => `<option${cur === n ? " selected" : ""}>${esc(n)}</option>`).join(""); s.value = cur;
  }
  function card(l) {
    const f = FU(l), late = overdue(l), isNew = l.status === "New", w = isNew ? mins(T(l.created_at)) : 0, t = T(l.created_at);
    const when = isNew ? `<span class="tm${w > 60 ? " late" : ""}">Waiting ${wait(w)}</span>` : `<span class="tm">${ago(t)}</span>`;
    return `<article class="card${isNew ? " new" : ""}${sel === l.id ? " on" : ""}${picked.has(l.id) ? " sel" : ""}" data-id="${l.id}">
      <div class="row1"><div class="nm">${selMode ? (picked.has(l.id) ? "☑ " : "☐ ") : ""}${esc(l.name)}</div>${when}</div>
      <div class="int">${esc(interest(l))}${l.city ? ` <small>· ${esc(l.city)}</small>` : ""}</div>
      <div class="meta"><span class="pill t-${l.type}">${esc(TYPE[l.type]?.l || l.type)}</span><button class="pill st" data-act="status" data-id="${l.id}" style="--c:${COL[l.status] || "#64748b"}">${esc(stLabel(l.type, l.status))} ▾</button>${isNew ? '<span class="pill nc">Not contacted</span>' : l.contacted_at ? `<span class="pill ok">Contacted ${esc(ago(T(l.contacted_at)))}</span>` : ""}${l.priority === "Hot" ? '<span class="pill hot">Hot</span>' : ""}${f ? `<span class="pill fu${late ? " late" : ""}">Follow-up ${esc(fuText(l.followup_at))}</span>` : ""}${l.assigned ? `<span class="pill av" title="${esc(l.assigned)}">${esc(initials(l.assigned))}</span>` : ""}</div>
      <div class="acts"><button class="b g" data-act="call" data-id="${l.id}">Call</button><button class="b w" data-act="wa" data-id="${l.id}">WhatsApp</button>${isNew ? `<button class="b" data-act="done" data-id="${l.id}" title="Mark as contacted">✓</button>` : ""}<button class="b" data-act="open" data-id="${l.id}" aria-label="Open">⋯</button></div>
    </article>`;
  }
  function renderList() {
    const el = $("#list");
    if (tab === "insights") { el.innerHTML = insights(); return; }
    if (tab === "today") {
      const act = L.filter(active), over = act.filter(overdue).sort((a, b) => FU(a) - FU(b)), due = act.filter(dueToday).sort((a, b) => FU(a) - FU(b));
      const used = new Set([...over, ...due].map(l => l.id)), fresh = act.filter(l => l.status === "New" && !used.has(l.id)).sort((a, b) => a.id - b.id);
      fresh.forEach(l => used.add(l.id)); const hot = act.filter(l => l.priority === "Hot" && !used.has(l.id));
      const sec = (t, a, c) => a.length ? `<div class="sec ${c || ""}">${t} · ${a.length}</div>` + a.map(card).join("") : "";
      el.innerHTML = sec("Overdue follow-ups", over, "red") + sec("Follow-ups later today", due) + sec("New · not contacted yet (oldest first)", fresh) + sec("Hot leads", hot) || '<div class="empty"><b>You are all caught up.</b><br>No follow-ups due and no new leads waiting.</div>';
      if (!over.length && !due.length && !fresh.length && !hot.length) el.innerHTML = '<div class="empty"><b>You are all caught up.</b><br>No follow-ups due and no new leads waiting.</div>';
      return;
    }
    const R = visible();
    el.innerHTML = R.length ? R.slice(0, shown).map(card).join("") + (R.length > shown ? `<button class="b blk more" data-act="more">Show more (${R.length - shown})</button>` : "") : '<div class="empty">No leads match these filters.</div>';
  }
  function insights() {
    const n = (f, a = L) => a.filter(f).length, tot = L.length || 1;
    const bar = (rows, max) => `<div class="bars">${rows.map(([a, b]) => `<div class="br"><span>${esc(a)}</span><i style="width:${Math.max(2, b / (max || 1) * 100)}%"></i><em>${b}</em></div>`).join("")}</div>`;
    const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (13 - i)); return [d, L.filter(l => sameDay(T(l.created_at), d)).length]; }), dm = Math.max(1, ...days.map(x => x[1]));
    const cont = L.filter(l => l.contacted_at), rt = cont.map(l => (T(l.contacted_at) - T(l.created_at)) / 6e4).filter(x => x >= 0).sort((a, b) => a - b), med = rt.length ? rt[Math.floor(rt.length / 2)] : null;
    const types = ["customer", "partner", "career"].map(k => [TYPE[k].l, n(l => l.type === k)]);
    const funnel = ["New", "Contacted", "Not Reachable", "Interested", "Follow-up", "Site Visit", "Meeting", "Interview", "Negotiation", "Won", "Lost"].map(s => [s, n(l => l.status === s)]).filter(x => x[1]);
    const src = {}; L.forEach(l => { const k = (l.page === "/hiring" ? "Hiring page" : l.page ? "Website" : l.source === "manual" ? "Added manually" : "Website") + (l.campaign ? " · " + l.campaign.split("&")[0].replace("utm_source=", "") : ""); src[k] = (src[k] || 0) + 1; });
    const proj = {}; L.filter(l => l.type === "customer").forEach(l => { const k = l.property || "Not specified"; proj[k] = (proj[k] || 0) + 1; });
    const team = {}; L.forEach(l => { const k = l.assigned || "Unassigned"; (team[k] = team[k] || { a: 0, c: 0, w: 0 }); team[k].a++; if (l.contacted_at) team[k].c++; if (l.status === "Won") team[k].w++; });
    const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 6);
    return `<div class="ins">
      <div class="box"><h4>Overview</h4><div class="two"><div><div class="big2">${L.length}</div><small>total leads</small></div><div><div class="big2">${Math.round(n(l => l.contacted_at) / tot * 100)}%</div><small>contacted</small></div><div><div class="big2">${med === null ? "–" : med < 60 ? Math.round(med) + " m" : Math.round(med / 60) + " h"}</div><small>median first response</small></div><div><div class="big2">${n(l => l.status === "Won")}</div><small>won / booked / hired</small></div></div></div>
      <div class="box"><h4>New leads, last 14 days</h4><div class="days">${days.map(([d, c]) => `<i title="${d.toDateString()}: ${c}" style="height:${Math.max(3, c / dm * 100)}%"></i>`).join("")}</div><div class="dlab"><span>${days[0][0].toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span><span>Today</span></div></div>
      <div class="box"><h4>By category</h4>${bar(types, tot)}</div>
      <div class="box"><h4>Pipeline</h4>${bar(funnel, Math.max(...funnel.map(x => x[1]), 1))}</div>
      <div class="box"><h4>Where leads come from</h4>${bar(top(src), Math.max(...Object.values(src), 1))}</div>
      <div class="box"><h4>Buyer interest by project</h4>${bar(top(proj), Math.max(...Object.values(proj), 1))}</div>
      <div class="box"><h4>Team</h4><div class="bars">${Object.entries(team).map(([k, v]) => `<div class="br" style="grid-template-columns:110px 1fr"><span>${esc(k)}</span><small>${v.a} leads · ${v.c} contacted · ${v.w} won</small></div>`).join("")}</div></div></div>`;
  }

  /* ---------- detail ---------- */
  function renderDetail() {
    const d = $("#detail"), l = L.find(x => x.id === sel);
    if (!l) { d.classList.remove("open", "has"); d.innerHTML = '<div style="padding:30px;text-align:center">Select a lead to see details</div>'; return; }
    d.classList.add("open", "has");
    const p = ph(l), f = FU(l), pipe = PIPE[l.type] || PIPE.customer;
    const tl = (l.notes || "").split("\n").filter(Boolean).reverse().map(x => { const m = /^\[(.*?)\]\s*(.*)$/.exec(x), sys = m && m[2].startsWith("• "); return `<div class="e ${sys ? "sys" : "n"}"><small>${esc(m ? m[1] : "")}</small>${esc(m ? m[2].replace(/^• /, "") : x)}</div>`; }).join("");
    const firstResp = l.contacted_at ? `${wait(Math.max(0, Math.round((T(l.contacted_at) - T(l.created_at)) / 6e4)))} to first contact` : "Not contacted yet";
    d.innerHTML = `<div class="dh"><button class="ib dclose" data-act="close" aria-label="Back">←</button><h2>${esc(l.name)}</h2><button class="ib" data-act="hot" aria-label="Toggle hot" title="Hot lead">${l.priority === "Hot" ? "★" : "☆"}</button></div>
    <div class="dbody">
      <div class="meta"><span class="pill t-${l.type}">${esc(TYPE[l.type]?.l)}</span><span class="pill st" style="--c:${COL[l.status]}">${esc(stLabel(l.type, l.status))}</span><span class="pill">${esc(firstResp)}</span></div>
      <div class="big"><button class="b g" data-act="call" data-id="${l.id}">Call ${esc(phShow(l))}</button><button class="b w" data-act="wa" data-id="${l.id}">WhatsApp</button>${l.email ? `<a class="b" href="mailto:${esc(l.email)}">Email</a>` : `<button class="b" data-act="copy">Copy number</button>`}</div>
      <div class="box"><h4>Status</h4><div class="pipe">${pipe.map(s => `<button class="chip${l.status === s ? " on" : ""}" data-set="${s}">${esc(stLabel(l.type, s))}</button>`).join("")}</div>${l.status === "Lost" && l.lost_reason ? `<p style="margin:10px 0 0;color:var(--mut)">Reason: ${esc(l.lost_reason)}</p>` : ""}</div>
      <div class="box"><h4>Next follow-up</h4>${f ? `<div class="pill fu${overdue(l) ? " late" : ""}" style="margin-bottom:10px">Follow-up ${esc(fuText(l.followup_at))}${overdue(l) ? " · overdue" : ""}</div>` : '<p style="margin:0 0 10px;color:var(--mut)">No follow-up set</p>'}
        <div class="chips" style="flex-wrap:wrap">${followChips().map(([t, v]) => `<button class="chip" data-fu="${v}">${t}</button>`).join("")}${f ? '<button class="chip" data-fu="">Clear</button>' : ""}</div>
        <div class="fu-in"><input type="datetime-local" id="fuIn" value="${esc(l.followup_at || "")}"><button class="b p s" data-act="fuSave">Set</button></div></div>
      <div class="box"><h4>Assigned to</h4><select id="asg"><option value="">Unassigned</option>${[...new Set([...TEAM, ...(me?.team || []), l.assigned].filter(Boolean))].map(n => `<option${n === l.assigned ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></div>
      <div class="box"><h4>Details</h4><dl class="dl"><dt>Phone</dt><dd>${esc(phShow(l))}</dd><dt>Email</dt><dd>${esc(l.email) || "—"}</dd><dt>${l.type === "customer" ? "Interested in" : l.type === "career" ? "Applying for" : "Profession"}</dt><dd>${esc(interest(l))}</dd>${l.city ? `<dt>City</dt><dd>${esc(l.city)}</dd>` : ""}${l.type !== "customer" && l.experience ? `<dt>Experience</dt><dd>${esc(l.experience)}</dd>` : ""}<dt>Received</dt><dd>${T(l.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</dd><dt>Source</dt><dd>${l.source === "manual" ? "Added manually" : esc(l.page === "/hiring" ? "Hiring page" : "Website")}${l.campaign ? " · " + esc(l.campaign) : ""}</dd></dl>${l.message ? `<h4 style="margin-top:14px">Message from lead</h4><pre class="msg">${esc(l.message)}</pre>` : ""}</div>
      <div class="box"><h4>Notes & activity</h4><div class="chips" style="flex-wrap:wrap;margin-bottom:10px">${NOTE_CHIPS.map(c => `<button class="chip" data-nc="${esc(c)}">${esc(c)}</button>`).join("")}</div><textarea id="nt" rows="2" placeholder="Write call outcome, next step…"></textarea><button class="b p blk" style="margin-top:10px" data-act="note">Add note</button><div class="tl">${tl || '<small style="color:var(--mut)">No activity yet</small>'}</div></div>
      ${me?.role === "admin" ? `<button class="b d blk" data-act="del">Delete this lead</button>` : ""}
    </div>`;
  }
  function followChips() {
    const n = new Date(), r = []; if (n.getHours() < 17) r.push(["In 2 hours", iso(new Date(Date.now() + 2 * 36e5))]);
    if (n.getHours() < 18) r.push(["Today 6 PM", iso(at(0, 18))]); r.push(["Tomorrow 11 AM", iso(at(1, 11))], ["In 3 days", iso(at(3, 11))]);
    const d = at(0, 11); do { d.setDate(d.getDate() + 1); } while (d.getDay() !== 1); r.push(["Next Monday", iso(d)]); return r;
  }
  function open(id) { sel = id; try { sessionStorage.setItem("a1sel", id); } catch {} if (innerWidth < 1000 && !history.state?.d) history.pushState({ d: 1 }, ""); render(); const d = $("#detail"); if (d) d.scrollTop = 0; }
  function close() { sel = 0; try { sessionStorage.removeItem("a1sel"); } catch {} render(); }
  addEventListener("popstate", () => { if (sel && innerWidth < 1000) { sel = 0; render(); } });

  /* ---------- sheets ---------- */
  function sheet(html) { $("#sheet").innerHTML = html; $("#sheet").hidden = false; $("#bg").hidden = false; }
  function closeSheet() { $("#sheet").hidden = true; $("#bg").hidden = true; $("#sheet").innerHTML = ""; }
  $("#bg").onclick = closeSheet;
  function statusSheet(l) {
    sheet(`<h3>Update status</h3><p class="sub">${esc(l.name)}</p><div class="grid">${(PIPE[l.type] || PIPE.customer).map(s => `<button class="opt" data-pick="${s}"><b style="color:${COL[s]}">●</b>${esc(stLabel(l.type, s))}</button>`).join("")}</div>`);
    $("#sheet").onclick = guard(async e => { const b = e.target.closest("[data-pick]"); if (b) { closeSheet(); await setStatus(l, b.dataset.pick); } });
  }
  async function setStatus(l, s) {
    if (s === "Lost") return lostSheet(l);
    await patch(l.id, { status: s });
    if (["Follow-up", BOOK[l.type]].includes(s)) followSheet(l, s);
  }
  function lostSheet(l) {
    sheet(`<h3>Why was it lost?</h3><p class="sub">${esc(l.name)}</p><div class="grid">${LOST.map(r => `<button class="opt" data-r="${esc(r)}">${esc(r)}</button>`).join("")}</div>`);
    $("#sheet").onclick = guard(async e => { const b = e.target.closest("[data-r]"); if (b) { closeSheet(); await patch(l.id, { status: "Lost", lost_reason: b.dataset.r }); } });
  }
  function followSheet(l, why) {
    sheet(`<h3>${why === BOOK[l.type] ? esc(BOOK[l.type]) + " — pick a date & time" : "Set a follow-up"}</h3><p class="sub">${esc(l.name)}</p><div class="grid">${followChips().map(([t, v]) => `<button class="opt" data-fu="${v}">${t}</button>`).join("")}<label>Or choose<input type="datetime-local" id="fuS" value="${iso(at(1, 11))}"></label><button class="b p blk" data-fs>Save follow-up</button><button class="b blk" data-skip>Skip</button></div>`);
    $("#sheet").onclick = guard(async e => {
      const a = e.target.closest("[data-fu]"), s = e.target.closest("[data-fs]"), k = e.target.closest("[data-skip]");
      if (a) { closeSheet(); await patch(l.id, { followup_at: a.dataset.fu }); } else if (s) { const v = $("#fuS").value; closeSheet(); if (v) await patch(l.id, { followup_at: v }); } else if (k) closeSheet();
    });
  }
  function outcomeSheet(l) {
    const bk = BOOK[l.type], bkLabel = l.type === "customer" ? "Site visit booked" : l.type === "partner" ? "Meeting booked" : "Interview booked";
    sheet(`<h3>How did the call go?</h3><p class="sub">${esc(l.name)} · ${esc(phShow(l))}</p><div class="grid">
      <button class="opt" data-o="int"><b>✅</b>Spoke · interested</button><button class="opt" data-o="bk"><b>📅</b>${bkLabel}</button><button class="opt" data-o="later"><b>🕒</b>Call back later</button>
      <button class="opt" data-o="np"><b>📵</b>Not picking / busy</button><button class="opt" data-o="lost"><b>❌</b>Not interested / wrong number</button><button class="b blk" data-o="x">Skip</button></div>`);
    $("#sheet").onclick = guard(async e => {
      const b = e.target.closest("[data-o]"); if (!b) return; const o = b.dataset.o; closeSheet();
      if (o === "int") { await patch(l.id, { status: "Interested" }); followSheet(l, "fu"); }
      else if (o === "bk") { await patch(l.id, { status: bk }); followSheet(l, bk); }
      else if (o === "later") { await patch(l.id, { status: "Follow-up" }); followSheet(l, "fu"); }
      else if (o === "np") { const h = new Date().getHours(); await patch(l.id, { status: "Not Reachable", followup_at: iso(h < 18 ? new Date(Date.now() + 3 * 36e5) : at(1, 11)), note: "Did not pick up" }); toast("Marked Not Reachable · follow-up set"); }
      else if (o === "lost") lostSheet(l);
    });
  }
  function addSheet() {
    sheet(`<h3>Add lead</h3><p class="sub">Calls, walk-ins, references and social media leads.</p><form class="grid" id="af">
      <label>Category<select name="type" id="aty"><option value="customer">Property buyer</option><option value="partner">Channel partner</option><option value="career">Hiring (job applicant)</option></select></label>
      <label>Full name *<input name="name" required></label><label>Mobile *<input name="phone" type="tel" inputmode="numeric" required></label>
      <label id="aint">Interested in<select name="property">${PROJECTS.map(p => `<option>${p}</option>`).join("")}</select></label>
      <div class="grid2"><label>City<input name="city"></label><label>Assign to<select name="assigned"><option value="">Unassigned</option>${[...new Set([...TEAM, ...(me?.team || [])])].map(n => `<option>${esc(n)}</option>`).join("")}</select></label></div>
      <label>Notes<textarea name="message" rows="2"></textarea></label><div class="err" id="ae"></div><button class="b p blk lg" type="submit">Save lead</button></form>`);
    const opts = { customer: PROJECTS, partner: ["Channel partner"], career: ["Hiring: Sales Executive", "Hiring: Channel Partner"] };
    $("#aty").onchange = () => { const t = $("#aty").value; $("#aint select").innerHTML = opts[t].map(p => `<option>${p}</option>`).join(""); $("#aint").firstChild.textContent = t === "career" ? "Applying for" : t === "partner" ? "Programme" : "Interested in"; };
    $("#af").onsubmit = async e => { e.preventDefault(); try { const r = await api("/api/leads", "POST", { ...Object.fromEntries(new FormData(e.target)), source: "manual" }); closeSheet(); await load(); toast("Lead saved"); if (r.id) open(r.id); } catch (x) { $("#ae").textContent = x.message; } };
  }
  function menuSheet() {
    const adm = me?.role === "admin", alerts = !!localStorage.getItem("a1alert");
    sheet(`<h3>Menu</h3><p class="sub">${esc(me?.user)} · ${esc(me?.role)}</p><div class="grid"><button class="opt" data-m="add"><b>＋</b>Add lead</button>${adm ? '<button class="opt" data-m="exp"><b>⬇</b>Export all leads (CSV)</button>' : ""}<button class="opt" data-m="alert"><b>🔔</b>${alerts ? "New-lead sound & alerts: ON (tap to turn off)" : "Turn on new-lead sound & alerts"}</button><button class="opt" data-m="health"><b>🩺</b>Check connection</button><button class="opt" data-m="out"><b>⎋</b>Log out</button></div>`);
    $("#sheet").onclick = guard(async e => { const b = e.target.closest("[data-m]"); if (!b) return; const m = b.dataset.m; closeSheet();
      if (m === "add") addSheet(); else if (m === "exp") location.href = "/api/export.csv"; else if (m === "alert") toggleAlerts(); else if (m === "health") healthSheet(); else if (m === "out") { await api("/api/logout", "POST"); L = []; known.clear(); polled = false; try { localStorage.removeItem(CK); } catch {} showLogin(); } });
  }
  async function healthSheet() {
    const x = await (await fetch("/api/health")).json(), e = x.env || {}, row = (k, v) => `<div class="br" style="grid-template-columns:1fr auto"><span>${k}</span><b>${v ? "✅" : "—"}</b></div>`;
    sheet(`<h3>Connection</h3><p class="sub">${x.ok ? "Database connected. Website forms can save leads." : esc(x.hint)}</p><div class="bars">${row("Database", x.ok)}${row("Telegram alerts", e.TELEGRAM_ALERTS)}${row("E-mail alerts", e.EMAIL_ALERTS)}${row("Webhook (Sheets / Zapier)", e.WEBHOOK)}${row("Custom CRM password", e.CRM_PASS)}<div class="br" style="grid-template-columns:1fr auto"><span>Team logins</span><b>${e.TEAM_LOGINS || 1}</b></div></div>${x.sql ? "<pre class='msg' style='max-height:160px;overflow:auto;margin-top:12px'>" + esc(x.sql) + "</pre>" : ""}<button class="b blk" style="margin-top:12px" onclick="document.getElementById('bg').click()">Close</button>`);
  }
  async function toggleAlerts() {
    if (localStorage.getItem("a1alert")) { localStorage.removeItem("a1alert"); return toast("Alerts off"); }
    localStorage.setItem("a1alert", "1"); beep();
    try { if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission(); } catch {}
    toast("Alerts on. You will hear a sound and see a notice when a new lead arrives while the CRM is open.");
  }

  /* ---------- call flow ---------- */
  const guardCall = guard(async l => {
    api("/api/leads/" + l.id, "PATCH", { event: "call" }).then(r => { if (r.lead) { const i = L.findIndex(x => x.id === l.id); if (i > -1) { L[i] = { ...L[i], ...r.lead }; render(); } } }).catch(() => {});
    try { sessionStorage.setItem("a1call", JSON.stringify({ id: l.id, t: Date.now() })); } catch {}
    location.href = "tel:+91" + ph(l);
  });
  function waLink(l) {
    const me2 = me?.user ? me.user.replace(/^./, c => c.toUpperCase()) : "the team", first = String(l.name).split(" ")[0];
    const t = l.type === "customer" ? `Hello ${first}, this is ${me2} from A1 Infratech. Thank you for your interest${l.property ? " in " + l.property : ""}. When is a good time to talk?` : l.type === "partner" ? `Hello ${first}, this is ${me2} from A1 Infratech regarding the Channel Partner programme. When can we talk?` : `Hello ${first}, this is ${me2} from A1 Infratech HR regarding your application${l.property ? " for " + l.property.replace(/^Hiring:\s*/i, "") : ""}. When can we talk?`;
    return "https://wa.me/91" + ph(l) + "?text=" + encodeURIComponent(t);
  }
  function outcomeCheck() {
    let p; try { p = JSON.parse(sessionStorage.getItem("a1call") || "null"); } catch {}
    if (!p) return; const age = Date.now() - p.t; if (age < 4000) return;
    sessionStorage.removeItem("a1call"); if (age > 40 * 6e4) return; const l = L.find(x => x.id === p.id); if (l) outcomeSheet(l);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !$("#app").hidden) { setTimeout(outcomeCheck, 400); load().catch(() => {}); } });

  /* ---------- bulk ---------- */
  function renderBulk() {
    const b = $("#bulk"); b.hidden = !selMode; $("#fab").hidden = selMode; $("#bSel").textContent = selMode ? "Done" : "Select"; if (!selMode) return;
    b.innerHTML = `<b>${picked.size} selected</b><button class="b s" data-bk="contacted">Mark contacted</button><button class="b s" data-bk="assign">Assign</button>${me?.role === "admin" ? '<button class="b s d" data-bk="del">Delete</button>' : ""}<button class="b s" data-bk="all">Select all shown</button>`;
  }
  const bulkDo = guard(async k => {
    const ids = [...picked]; if (k === "all") { visible().slice(0, shown).forEach(l => picked.add(l.id)); return render(); } if (!ids.length) return toast("Select leads first", true);
    if (k === "contacted") { await api("/api/leads/bulk", "POST", { ids, status: "Contacted" }); picked.clear(); await load(); toast("Updated " + ids.length + " leads"); }
    else if (k === "del") { if (!confirm("Permanently delete " + ids.length + " lead(s)?")) return; await api("/api/leads/delete", "POST", { ids }); picked.clear(); if (ids.includes(sel)) sel = 0; await load(); }
    else if (k === "assign") { sheet(`<h3>Assign ${ids.length} lead(s)</h3><div class="grid">${[...new Set([...TEAM, ...(me?.team || [])])].map(n => `<button class="opt" data-a="${esc(n)}">${esc(n)}</button>`).join("")}<button class="opt" data-a="">Unassigned</button></div>`);
      $("#sheet").onclick = guard(async e => { const b = e.target.closest("[data-a]"); if (!b) return; closeSheet(); await api("/api/leads/bulk", "POST", { ids, assigned: b.dataset.a }); picked.clear(); await load(); toast("Assigned"); }); }
  });

  /* ---------- events ---------- */
  document.addEventListener("click", guard(async e => {
    const t = e.target, tb = t.closest("[data-tab]");
    if (tb) { tab = tb.dataset.tab; F.status = ""; shown = SIZE; picked.clear(); render(); return; }
    const chip = t.closest("[data-st]"); if (chip && chip.closest("#chips")) { F.status = chip.dataset.st; shown = SIZE; render(); return; }
    const act = t.closest("[data-act]"), id = +(act?.dataset.id || t.closest(".card")?.dataset.id || sel), l = L.find(x => x.id === id);
    if (act) {
      e.stopPropagation(); const a = act.dataset.act;
      if (a === "call" && l) return guardCall(l);
      if (a === "wa" && l) { api("/api/leads/" + l.id, "PATCH", { event: "whatsapp" }).then(r => { if (r.lead) { const i = L.findIndex(x => x.id === l.id); if (i > -1) { L[i] = { ...L[i], ...r.lead }; render(); } } }).catch(() => {}); window.open(waLink(l), "_blank", "noopener"); return; }
      if (a === "open" && l) return open(l.id);
      if (a === "status" && l) return statusSheet(l);
      if (a === "done" && l) { await patch(l.id, { status: "Contacted", note: "Marked as contacted" }); return toast("Marked as contacted"); }
      if (a === "more") { shown += SIZE; return render(); }
      if (a === "close") { if (innerWidth < 1000 && history.state?.d) history.back(); else close(); return; }
      if (a === "hot" && l) return patch(l.id, { priority: l.priority === "Hot" ? "Normal" : "Hot" });
      if (a === "copy" && l) { try { await navigator.clipboard.writeText(ph(l)); toast("Number copied"); } catch { toast(esc(ph(l))); } return; }
      if (a === "fuSave" && l) { const v = $("#fuIn").value; if (v) await patch(l.id, { followup_at: v }); return; }
      if (a === "note" && l) { const v = $("#nt").value.trim(); if (v) { await patch(l.id, { note: v }); } return; }
      if (a === "del" && l) { if (confirm("Delete this lead permanently? This cannot be undone. (Tip: use status Lost instead to keep the history.)")) { await api("/api/leads/" + l.id, "DELETE"); sel = 0; await load(); } return; }
    }
    if (!$("#detail").hidden && $("#detail").contains(t) && l) {
      const s = t.closest("[data-set]"), fu = t.closest("[data-fu]"), nc = t.closest("[data-nc]");
      if (s) return setStatus(l, s.dataset.set);
      if (fu) return patch(l.id, { followup_at: fu.dataset.fu });
      if (nc) { $("#nt").value = nc.dataset.nc; $("#nt").focus(); return; }
    }
    const c = t.closest(".card"); if (c) { const cid = +c.dataset.id; if (selMode) { picked.has(cid) ? picked.delete(cid) : picked.add(cid); render(); } else open(cid); return; }
    const bk = t.closest("[data-bk]"); if (bk) return bulkDo(bk.dataset.bk);
  }));
  $("#detail").addEventListener("change", guard(async e => { if (e.target.id === "asg") { const l = L.find(x => x.id === sel); if (l) await patch(l.id, { assigned: e.target.value }); } }));
  $("#q").oninput = () => { F.q = $("#q").value; shown = SIZE; renderList(); };
  $("#fAss").onchange = () => { F.assigned = $("#fAss").value; shown = SIZE; render(); };
  $("#fPer").onchange = () => { F.period = $("#fPer").value; shown = SIZE; render(); };
  $("#fSort").onchange = () => { F.sort = $("#fSort").value; render(); };
  $("#bSel").onclick = () => { selMode = !selMode; picked.clear(); render(); };
  $("#fab").onclick = addSheet; $("#bMenu").onclick = menuSheet; $("#bAlert").onclick = toggleAlerts;
  $("#bRef").onclick = guard(async () => { await load(); toast("Refreshed"); });
  addEventListener("keydown", e => { if (e.key === "Escape") { if (!$("#sheet").hidden) closeSheet(); else if (sel && innerWidth < 1000) close(); } });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/crm-sw.js").catch(() => {});
  boot();
})();

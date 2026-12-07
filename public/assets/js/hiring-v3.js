/* A1 Infratech · hiring page behaviour: menu, progress, contact links, application form */
(function () {
  "use strict";
  var d = document, $ = function (s, r) { return (r || d).querySelector(s); };
  var body = d.body;

  /* HR contact buttons: enabled once a number is set on <body data-hr-phone="91XXXXXXXXXX"> */
  var ph = (body.getAttribute("data-hr-phone") || "").replace(/\D/g, "");
  if (ph.length === 10) ph = "91" + ph;
  if (ph.length >= 11) {
    var tel = "+" + ph, msg = encodeURIComponent("Hi, I would like to apply for a job at A1 Infratech.");
    var btns = $("#hr-btns"), call = $("#hr-call"), wa = $("#hr-wa"), hs = $("#hsb-call");
    if (call) call.href = "tel:" + tel;
    if (wa) wa.href = "https://wa.me/" + ph + "?text=" + msg;
    if (btns) btns.hidden = false;
    if (hs) { hs.href = "tel:" + tel; hs.hidden = false; }
  }
  var share = $("#hr-share");
  if (share) share.href = "https://wa.me/?text=" + encodeURIComponent("A1 Infratech is hiring Sales Executives and Channel Partners in Noida. Apply here: " + location.origin + "/hiring");

  /* role pre-select from buttons / ?role= */
  var pick = function (r) {
    var el = d.querySelector('input[name="role"][value="' + r + '"]'); if (el) el.checked = true;
  };
  d.querySelectorAll("[data-role]").forEach(function (b) { b.addEventListener("click", function () { pick(b.getAttribute("data-role")); }); });
  var q = new URLSearchParams(location.search), qr = (q.get("role") || "").toLowerCase();
  if (qr.indexOf("channel") === 0 || qr === "cp") pick("Channel Partner");
  if (qr.indexOf("sales") === 0) pick("Sales Executive");

  /* application form -> /api/leads (same lead store as the main enquiry form) */
  var f = $("#hr-form"); if (!f) return;
  var err = $("#hr-err"), sub = $("#hr-sub"), ok = $("#hr-ok"), fields = $("#hr-fields");
  var el = f.elements;
  var mark = function (n, bad) { var x = el[n]; if (x) x.classList.toggle("invalid", !!bad); };
  try { var qs = new URLSearchParams(location.search), ks = ["utm_source", "utm_medium", "utm_campaign", "gclid", "fbclid"], u0 = ks.filter(function (k) { return qs.get(k); }).map(function (k) { return k + "=" + qs.get(k); }).join("&"); if (u0 && !sessionStorage.getItem("a1u")) sessionStorage.setItem("a1u", u0); } catch (e) {}
  var utm = ["utm_source", "utm_medium", "utm_campaign"].map(function (k) { return q.get(k) ? k + "=" + q.get(k) : ""; }).filter(Boolean).join("&");
  f.addEventListener("submit", function (e) {
    e.preventDefault(); err.textContent = "";
    ["name", "phone", "city", "experience", "joining"].forEach(function (n) { mark(n, false); });
    var name = el.name.value.trim(), digits = el.phone.value.replace(/\D/g, "");
    if (digits.length === 12 && digits.indexOf("91") === 0) digits = digits.slice(2);
    if (digits.length === 11 && digits.charAt(0) === "0") digits = digits.slice(1);
    var bad = [];
    if (name.length < 2) bad.push("name");
    if (!/^[6-9]\d{9}$/.test(digits)) bad.push("phone");
    if (!el.city.value.trim()) bad.push("city");
    if (!el.experience.value) bad.push("experience");
    if (!el.joining.value) bad.push("joining");
    if (bad.length) { bad.forEach(function (n) { mark(n, true); }); err.textContent = bad.indexOf("phone") > -1 && bad.length === 1 ? "Please enter a valid 10-digit Indian mobile number." : "Please fill in the highlighted fields."; el[bad[0]].focus(); return; }
    if (!el.consent.checked) { err.textContent = "Please tick the box to allow our HR team to contact you."; return; }
    var role = f.querySelector('input[name="role"]:checked').value;
    var note = [ "Start: " + el.joining.value ];
    if (el.message.value.trim()) note.push(el.message.value.trim());
    
    var payload = { type: role === "Channel Partner" ? "partner" : "career", name: name, phone: digits, email: el.email.value.trim(),
      property: "Hiring: " + role, city: el.city.value.trim(), page: location.pathname, utm: (function () { try { return sessionStorage.getItem("a1u") || utm; } catch (e) { return utm; } })(), ref: d.referrer, experience: el.experience.value, profession: el.profession.value.trim(), message: note.join(" | "), website: el.website.value };
    sub.disabled = true; sub.textContent = "Sending…";
    fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || "Could not send"); return j; }); })
      .then(function () {
        fields.hidden = true; ok.hidden = false; ok.scrollIntoView({ behavior: "smooth", block: "center" });
        if (window.dataLayer) window.dataLayer.push({ event: "hiring_application", role: role });
      })
      .catch(function (x) {
        var net = x.message === "Failed to fetch" || /Server error|Too many/.test(x.message) || x instanceof TypeError;
        if (net) { try { var qd = JSON.parse(localStorage.getItem("a1q") || "[]"); qd.push(payload); localStorage.setItem("a1q", JSON.stringify(qd)); fields.hidden = true; ok.hidden = false; ok.querySelector("p").textContent = "No connection right now, but your application is saved on this phone and will be sent automatically as soon as you are back online."; return; } catch (e2) {} }
        err.textContent = net ? "Sorry, we couldn't submit your application right now. Please check your connection and try again." : x.message;
        sub.disabled = false; sub.textContent = "Submit application";
      });
  });
  /* resend anything saved while offline (retries until the server accepts; also every 30 s and when the tab comes back) */
  var flushing = false, again = false, tries = 0;
  var flush = function () {
    if (flushing) { again = true; return; }
    var q; try { q = JSON.parse(localStorage.getItem("a1q") || "[]"); } catch (e) { q = []; }
    if (!q.length) { tries = 0; return; } flushing = true;
    var keep = [], i = 0;
    var next = function () {
      if (i >= q.length) {
        try { var cur = JSON.parse(localStorage.getItem("a1q") || "[]").filter(function (x) { return !q.some(function (y) { return y.phone == x.phone && y.type == x.type; }); }); localStorage.setItem("a1q", JSON.stringify(keep.concat(cur))); } catch (e) {}
        flushing = false;
        if (keep.length) setTimeout(flush, Math.min(60000, 4000 * ++tries)); else { tries = 0; if (again) { again = false; flush(); } }
        return;
      }
      var p = q[i++];
      fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p), keepalive: true })
        .then(function (r) { if (!r.ok && (r.status >= 500 || r.status === 429)) keep.push(p); }, function () { keep.push(p); })
        .then(next);
    };
    next();
  };
  addEventListener("online", flush); addEventListener("load", function () { setTimeout(flush, 1500); }); document.addEventListener("visibilitychange", function () { if (!document.hidden) flush(); }); setInterval(flush, 30000);
})();

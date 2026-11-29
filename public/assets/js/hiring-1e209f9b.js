/* A1 Infratech · hiring page behaviour: menu, progress, contact links, application form */
(function () {
  "use strict";
  var d = document, $ = function (s, r) { return (r || d).querySelector(s); };
  var body = d.body;

  /* mobile menu */
  var mb = $("#mb"), mn = $("#mn");
  if (mb && mn) {
    var set = function (o) { mn.classList.toggle("o", o); mb.setAttribute("aria-expanded", o); mb.textContent = o ? "Close" : "Menu"; };
    mb.onclick = function () { set(!mn.classList.contains("o")); };
    mn.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { set(false); }); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
  }

  /* scroll progress (house rides the bar) */
  var root = d.documentElement;
  var prog = function () { var h = root.scrollHeight - innerHeight; root.style.setProperty("--p", h > 0 ? Math.min(1, scrollY / h).toFixed(4) : 0); };
  addEventListener("scroll", prog, { passive: true }); prog();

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
    var note = [ "City: " + el.city.value.trim(), "Start: " + el.joining.value ];
    if (el.message.value.trim()) note.push(el.message.value.trim());
    note.push("Source: hiring page" + (utm ? " (" + utm + ")" : ""));
    var payload = { type: role === "Channel Partner" ? "partner" : "career", name: name, phone: digits, email: el.email.value.trim(),
      property: "Hiring: " + role, experience: el.experience.value, profession: el.profession.value.trim(), message: note.join(" | "), website: el.website.value };
    sub.disabled = true; sub.textContent = "Sending…";
    fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || "Could not send"); return j; }); })
      .then(function () {
        fields.hidden = true; ok.hidden = false; ok.scrollIntoView({ behavior: "smooth", block: "center" });
        if (window.dataLayer) window.dataLayer.push({ event: "hiring_application", role: role });
      })
      .catch(function (x) {
        err.textContent = (x.message === "Failed to fetch" || /Server error/.test(x.message)) ? "Sorry, we couldn't submit your application right now. Please check your connection and try again." : x.message;
        sub.disabled = false; sub.textContent = "Submit application";
      });
  });
})();

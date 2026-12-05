/* A1 Infratech: shared UI (header, mobile menu, reveals, optional WhatsApp button). */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const html = document.documentElement;

  /* ---- header shadow + mobile quick bar (one passive listener, one write per change) ---- */
  const hd = $("#hd"), sb = $("#sb"); let sc = false, sbOn = false, ticking = false;
  const onScroll = () => {
    ticking = false; const y = scrollY;
    if ((y > 8) !== sc) { sc = y > 8; hd.classList.toggle("sc", sc); }
    if (sb && (y > innerHeight * .8) !== sbOn) { sbOn = y > innerHeight * .8; sb.classList.toggle("on", sbOn); }
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---- mobile menu ---- */
  const mb = $("#mb"), mn = $("#mn");
  const setMenu = o => { mn.classList.toggle("o", o); mb.setAttribute("aria-expanded", o); mb.textContent = o ? "Close" : "Menu"; document.body.style.overflow = o ? "hidden" : ""; };
  mb.addEventListener("click", () => setMenu(!mn.classList.contains("o")));
  $$("a", mn).forEach(a => a.addEventListener("click", () => setMenu(false)));
  addEventListener("resize", () => { if (innerWidth > 900 && mn.classList.contains("o")) setMenu(false); });

  /* ---- scroll reveals (one-time; opacity/transform only) ---- */
  const rv = $$(".rv");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(l => l.forEach(e => {
      if (!e.isIntersecting) return; const el = e.target;
      const sib = el.parentElement ? [...el.parentElement.children].filter(c => c.classList.contains("rv")) : [];
      el.style.transitionDelay = Math.min(sib.indexOf(el), 5) * 70 + "ms"; el.classList.add("in"); io.unobserve(el);
      setTimeout(() => { el.style.transitionDelay = ""; }, 1200);
    }), { rootMargin: "0px 0px -6% 0px", threshold: .05 });
    rv.forEach(el => io.observe(el));
    setTimeout(() => rv.forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight && !el.classList.contains("in")) el.classList.add("in"); }), 2500);
  } else rv.forEach(el => el.classList.add("in"));

  /* ---- optional WhatsApp button: <body data-wa="91XXXXXXXXXX"> ---- */
  const wa = $("#wa"), num = (document.body.dataset.wa || "").replace(/\D/g, "");
  if (wa && num.length >= 10) { wa.href = "https://wa.me/" + num + "?text=" + encodeURIComponent("Hi A1 Infratech, I would like to know more about your projects."); wa.hidden = false; wa.style.display = "inline-flex"; }

})();

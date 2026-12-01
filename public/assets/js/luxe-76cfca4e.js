/* A1 Infratech · LUXE motion layer
   - Works without GSAP (spotlight, header, WhatsApp, map reveal use plain JS/CSS)
   - With GSAP + ScrollTrigger (loaded from cdnjs): hero intro, parallax, split-text,
     staggered reveals, image parallax, count-ups, magnetic buttons. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(pointer: fine)").matches, isPhone = matchMedia("(max-width: 760px)").matches;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };

  /* ---------- 0. performance: animate only a few windows/stars, pause off-screen animation ---------- */
  (function () {
    var pick = function (list, n, cls) {
      var a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[k]; a[k] = t; }
      a.slice(0, n).forEach(function (el) { el.classList.add(cls); el.style.animationDelay = "-" + (Math.random() * 5).toFixed(2) + "s"; });
    };
    if (!reduce) { pick($$(".w.lit"), 10, "tw"); pick($$(".st"), 6, "tw"); pick($$(".beacon"), 3, "bk"); }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (l) { l.forEach(function (e) { e.target.classList.toggle("paused", !e.isIntersecting); }); }, { rootMargin: "80px" });
      ["#lxh", ".lxh", ".ticker", ".ribbon"].forEach(function (s) { $$(s).forEach(function (el) { io.observe(el); }); });
    }
  })();

  /* ---------- 1. WhatsApp float (set data-wa="91XXXXXXXXXX" on <body> to enable) ---------- */
  (function () {
    var a = $("#wa"), n = (doc.body.getAttribute("data-wa") || "").replace(/\D/g, "");
    if (!a || n.length < 10) return;
    a.href = "https://wa.me/" + n + "?text=" + encodeURIComponent("Hi A1 Infratech, I would like to know more about your projects.");
    a.hidden = false;
  })();

  /* ---------- 2. Header: hide on scroll down, show on scroll up ---------- */
  (function () {
    var h = $("header"); if (!h) return; var last = scrollY, tick = false;
    addEventListener("scroll", function () {
      if (tick) return; tick = true;
      requestAnimationFrame(function () {
        var y = scrollY, mn = $("#mn");
        var menuOpen = mn && mn.classList.contains("o");
        h.classList.toggle("hide", y > last && y > 240 && !menuOpen);
        last = y; tick = false;
      });
    }, { passive: true });
  })();

  /* ---------- 3. Cursor spotlight on glass cards ---------- */
  if (fine) {
    var spotSel = ".price,.nb li,.team-card,.pn-card,.rail a,.stats>div,.acard,.pay-tile,.company-info>div";
    $$(spotSel).forEach(function (el) {
      el.classList.add("spot");
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", (e.clientX - r.left) + "px");
        el.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  /* ---------- 4. Connectivity map: draw lines + pop nodes when it scrolls into view ---------- */
  (function () {
    var maps = $$(".cmap"); if (!maps.length) return;
    if (!("IntersectionObserver" in window)) { maps.forEach(function (m) { m.classList.add("on"); }); return; }
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("on"); io.unobserve(e.target); } });
    }, { threshold: 0.35 });
    maps.forEach(function (m) { io.observe(m); });
  })();

  /* ---------- 5. GSAP layer ---------- */
  var g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST || reduce) return;           // graceful: everything above still works
  g.registerPlugin(ST);
  root.classList.add("gsap-on");
  g.defaults({ ease: "power3.out" });

  /* 5a. Hero intro */
  (function () {
    var hero = $(".lxh"); if (!hero) return;
    var tl = g.timeline({ delay: 0.15, defaults: { ease: "expo.out" } });
    tl.from(".lxh .pill", { y: -24, opacity: 0, duration: 1 })
      .from(".lxh h1 .ln > span", { yPercent: 115, duration: 1.35, stagger: 0.14 }, "-=0.7")
      .from(".lxh .lead", { y: 34, opacity: 0, duration: 1.1 }, "-=0.9")
      .from(".lxh .ctas .btn", { y: 30, opacity: 0, duration: 1, stagger: 0.12 }, "-=0.85")
      .from(".lxh .trust li", { y: 26, opacity: 0, duration: 0.9, stagger: 0.09 }, "-=0.7")
      .from(".lxh .scrollcue", { opacity: 0, y: 10, duration: 0.8 }, "-=0.4");

    /* light parallax: hero copy drifts and fades while scrolling (no SVG work) */
    g.to(".lxh-in", { y: -60, opacity: 0.2, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom 30%", scrub: true } });

    /* pointer parallax */
    if (fine) {
      var layers = [[".lxh-bg .g1", -40], [".lxh-bg .g2", 50]];
      var setters = layers.map(function (l) { var el = $(l[0]); return el ? { x: g.quickTo(el, "x", { duration: 1.2, ease: "power3.out" }), k: l[1] } : null; });
      hero.addEventListener("pointermove", function (e) {
        var r = hero.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - 0.5;
        setters.forEach(function (s) { if (s) s.x(nx * s.k * 2); });
      });
    }
  })();

  /* 5b. Split-word heading reveals (markup already has .wd > i) */
  $$(isPhone ? "h2" : "h2").forEach(function (h) {
    var words = $$(".wd i", h); if (!words.length) return;
    g.from(words, { yPercent: 115, duration: 1.15, ease: "expo.out", stagger: 0.07,
      scrollTrigger: { trigger: h, start: "top 88%", once: true } });
  });

  /* 5c. Section bar: line draws in, label slides */
  $$(".n").forEach(function (n) {
    g.fromTo(n, { "--lw": 0 }, { "--lw": 1, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: n, start: "top 92%", once: true } });
    g.from($$("span", n), { y: 14, opacity: 0, duration: 0.9, stagger: 0.12, scrollTrigger: { trigger: n, start: "top 92%", once: true } });
  });

  /* 5d. Staggered card / tile reveals */
  var revealSel = isPhone ? ".price,.nb li,.mg figure,.vt,.dt,.team-card,.team-cta,.pn-card,.cmp .r,.stats>div,.rail a,.company-info>div,.founder,.cmap-wrap .cmap,.mapcard,.hr-role,.hr-b,.hr-steps li" : ".price,.nb li,.tags i,.bn li,.cn li,.mg figure,.vt,.dt,.team-card,.team-cta,.pn-card,.cmp .r,.stats>div,.rail a,.company-info>div,.acard,.pay-tile,.founder,.pn-photos figure,.cmap-wrap .cmap,.bd-steps li,.mapcard,.hr-role,.hr-b,.hr-steps li";
  var revEls = $$(revealSel).filter(function (el) { return !el.closest("#eq,#ov,dialog"); });
  g.set(revEls, { opacity: 0, y: isPhone ? 28 : 46 });
  ST.batch(revEls, {
    start: "top 92%", once: true,
    onEnter: function (batch) {
      g.to(batch, { opacity: 1, y: 0, duration: isPhone ? 0.7 : 1.05, ease: "power3.out", stagger: { each: isPhone ? 0.04 : 0.07, from: "start" }, overwrite: "auto", clearProps: "transform,opacity" });
    }
  });

  /* failsafe: anything already on screen that is still hidden after 3.5s gets revealed */
  setTimeout(function () {
    revEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < innerHeight * 1.1 && r.bottom > 0 && +g.getProperty(el, "opacity") < 0.05) {
        g.to(el, { opacity: 1, y: 0, duration: 0.8, clearProps: "transform,opacity" });
      }
    });
  }, 3500);

  /* 5e. Image parallax inside framed media */
  $$(".g2 > .art img, .founder figure img").forEach(function (img) {
    var box = img.closest(".art, figure"); if (!box) return;
    g.fromTo(img, { yPercent: -7, scale: 1.14 }, { yPercent: 7, scale: 1.14, ease: "none",
      scrollTrigger: { trigger: box, start: "top bottom", end: "bottom top", scrub: true } });
  });

  /* 5f. Distance tiles count up */
  $$(".nb li b").forEach(function (b) {
    var n = parseInt(b.firstChild && b.firstChild.nodeValue, 10); if (!n) return;
    var node = b.firstChild, o = { v: 0 };
    g.to(o, { v: n, duration: 1.6, ease: "power2.out", onUpdate: function () { node.nodeValue = Math.round(o.v); },
      scrollTrigger: { trigger: b, start: "top 92%", once: true } });
    node.nodeValue = "0";
  });

  /* 5g. Project number outline + big stat shimmer on enter */
  $$(".stats b").forEach(function (b) {
    g.from(b, { scale: 0.7, opacity: 0, duration: 1, ease: "back.out(1.6)", scrollTrigger: { trigger: b, start: "top 92%", once: true } });
  });

  /* 5h. Magnetic buttons */
  if (fine) {
    $$(".lxh .btn, .team-cta .btn, .fin .btn, header .cta").forEach(function (b) {
      var qx = g.quickTo(b, "x", { duration: 0.5, ease: "power3.out" }), qy = g.quickTo(b, "y", { duration: 0.5, ease: "power3.out" });
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        qx((e.clientX - r.left - r.width / 2) * 0.22); qy((e.clientY - r.top - r.height / 2) * 0.3);
      });
      b.addEventListener("pointerleave", function () { qx(0); qy(0); });
    });
  }

  /* 5i. Final CTA glow pulse */
  var fin = $("#enquire");
  if (fin) g.fromTo(fin, { "--glow": 0.4 }, { "--glow": 1, duration: 2, ease: "sine.inOut", repeat: -1, yoyo: true });

  /* layout settles after fonts/images -> recalc trigger positions */
  var refresh = function () { try { ST.refresh(); } catch (e) {} };
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(refresh);
  addEventListener("load", function () { setTimeout(refresh, 250); });
})();

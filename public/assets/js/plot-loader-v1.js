/* Tiny non-module loader: nothing heavy (Three.js, data, UI) downloads until the explorer section is near the viewport. */
(function () {
  var root = document.getElementById("pe"); if (!root) return; var started = false;
  function go() {
    if (started) return; started = true; root.classList.add("is-loading");
    import("/assets/js/plot-explorer-v1.js").then(function (m) { return m.mount(root); }).catch(function (e) {
      started = false; root.classList.remove("is-loading"); root.classList.add("is-error"); if (window.console) console.warn("Plot explorer failed to load", e);
    });
  }
  var b = root.querySelector("[data-pe-launch]"); if (b) b.addEventListener("click", go);
  if ("IntersectionObserver" in window) { var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); go(); } }, { rootMargin: "400px" }); io.observe(root); }
  if (/^#plot-/.test(location.hash)) go();
})();

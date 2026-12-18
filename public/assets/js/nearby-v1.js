/* Links the landmark cards and map pins (hover / focus / tap). */
(function () {
  var root = document.querySelector(".nb"); if (!root) return;
  var set = function (k, v) { root.querySelectorAll('[data-k="' + k + '"]').forEach(function (e) { e.classList.toggle("on", v); }); };
  root.querySelectorAll("[data-k]").forEach(function (e) {
    var k = e.getAttribute("data-k");
    e.addEventListener("mouseenter", function () { set(k, true); });
    e.addEventListener("mouseleave", function () { set(k, false); });
    e.addEventListener("focusin", function () { set(k, true); });
    e.addEventListener("focusout", function () { set(k, false); });
    e.addEventListener("click", function () { root.querySelectorAll(".on").forEach(function (x) { x.classList.remove("on"); }); set(k, true); });
  });
})();

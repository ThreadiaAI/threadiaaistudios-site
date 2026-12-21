/* Grouped navigation: five doors, each opening a panel. Hover with intent on a fine pointer, tap elsewhere.
   The scroll spy in app.js marks the active link; the group lights up when one of its links is active. */
(function () {
  var nav = document.getElementById("nav"); if (!nav) return;
  var groups = [].slice.call(nav.querySelectorAll(".nav-g")); if (!groups.length) return;
  var fine = matchMedia("(hover:hover) and (pointer:fine)"), timer;
  var desk = function () { return innerWidth > 1020; };
  var btn = function (g) { return g.querySelector(".nav-gb"); };
  var close = function (g) { g.classList.remove("open"); btn(g).setAttribute("aria-expanded", "false"); };
  var closeAll = function () { groups.forEach(close); };
  var open = function (g) { groups.forEach(function (o) { if (o !== g) close(o); }); g.classList.add("open"); btn(g).setAttribute("aria-expanded", "true"); };
  groups.forEach(function (g) {
    btn(g).addEventListener("click", function (e) { e.stopPropagation(); g.classList.contains("open") ? close(g) : open(g); });
    g.addEventListener("pointerenter", function () { if (!fine.matches || !desk()) return; clearTimeout(timer); timer = setTimeout(function () { open(g); }, 80); });
    g.addEventListener("pointerleave", function () { if (!fine.matches || !desk()) return; clearTimeout(timer); timer = setTimeout(function () { close(g); }, 240); });
    g.addEventListener("focusout", function (e) { if (!g.contains(e.relatedTarget)) close(g); });
  });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) closeAll(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(); });
  nav.querySelectorAll(".nav-panel a").forEach(function (a) { a.addEventListener("click", function () { if (desk()) closeAll(); }); });
  if ("MutationObserver" in window) {
    var paint = function () { groups.forEach(function (g) { btn(g).classList.toggle("active", !!g.querySelector("a.active")); }); };
    var mo = new MutationObserver(paint);
    nav.querySelectorAll(".nav-panel a").forEach(function (a) { mo.observe(a, { attributes: true, attributeFilter: ["class"] }); });
  }
  // Sub pages have no app.js: the burger and the sheet are handled here.
  var mb = document.getElementById("menuBtn"), links = nav.querySelector(".links");
  if (mb && links && nav.hasAttribute("data-navjs")) {
    mb.addEventListener("click", function () { var o = links.classList.toggle("open"); mb.setAttribute("aria-expanded", o); if (o && !desk()) open(groups[0]); });
    links.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { links.classList.remove("open"); mb.setAttribute("aria-expanded", "false"); }); });
  } else if (mb && links) {
    mb.addEventListener("click", function () { if (links.classList.contains("open") && !desk()) open(groups[0]); });
  }
})();

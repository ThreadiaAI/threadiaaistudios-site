/* Home page, 2027: the countdown on the opening, the needle that sews its way down the page, and the one thread that
   runs from the band on A.T.'s wrist to the knot T.IQ got himself into. */
(function () {
  "use strict";
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // countdown: words first, so the page still reads right without it
  var when = document.querySelector(".pw-when[data-opens]");
  if (when) {
    var opens = Date.parse(when.dataset.opens), timer = 0;
    var tick = function () {
      var s = Math.floor((opens - Date.now()) / 1000);
      if (s <= 0) { clearInterval(timer); when.textContent = "Season One, free"; return; }
      var d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, p = function (n) { return (n < 10 ? "0" : "") + n; };
      when.textContent = "Opens January 1, in " + (d ? d + (d === 1 ? " day " : " days ") : "") + p(h) + ":" + p(m) + ":" + p(s % 60);
    };
    timer = setInterval(tick, 1000); tick();
  }

  // the seam
  var seam = document.getElementById("seam");
  if (seam) {
    var needle = seam.querySelector(".seam-n"), links = [].slice.call(seam.querySelectorAll("a")), marks = [], span = 1, queued = false;
    var measure = function () {
      span = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      marks = links.map(function (a) { var t = document.querySelector(a.getAttribute("href")); return Math.min(1, Math.max(0, (t.getBoundingClientRect().top + scrollY) / span)); });
      links.forEach(function (a, i) { a.style.top = marks[i] * 100 + "%"; });
      move();
    };
    var move = function () {
      queued = false; var p = Math.min(1, Math.max(0, scrollY / span)); needle.style.top = p * 100 + "%";
      var on = 0; marks.forEach(function (m, i) { if (p >= m - .012) on = i; });
      links.forEach(function (a, i) { a.classList.toggle("on", i === on); });
    };
    addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(move); } }, { passive: true });
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(document.body); else addEventListener("resize", measure);
    measure();
  }

  // the thread
  var svg = document.getElementById("tdLine"), host = document.getElementById("today");
  var her = document.querySelector(".td-at img"), him = document.querySelector(".td-tiq img");
  if (!svg || !her || !him) return;
  var paths = svg.querySelectorAll("path"), A = null, B = null, amp = 0, raf = 0, vis = false, t0 = 0, len = 0, drawn = reduced;
  function box(el) { // layout box, free of any sway the picture is wearing
    var f = el.parentNode, x = 0, y = 0, e = f; while (e && e !== host) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return { x: x, y: y, w: f.offsetWidth, h: f.offsetHeight };
  }
  function place() {
    var a = box(her), b = box(him);
    A = { x: a.x + a.w * .772, y: a.y + a.h * .238 };   // lower edge of the band on her left wrist
    B = { x: b.x + b.w * .256, y: b.y + b.h * .47 };    // the loop round his elbow
    paint(0);
  }
  function paint(now) {
    if (!A) return;
    var dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, d = "", N = 40;
    for (var i = 0; i <= N; i++) {
      var u = i / N, s = Math.sin(Math.PI * u) * (amp * Math.sin(now * .03 + u * 9) + 26 * u);
      d += (i ? "L" : "M") + (A.x + dx * u + nx * s).toFixed(1) + " " + (A.y + dy * u + ny * s).toFixed(1);
    }
    for (var k = 0; k < paths.length; k++) paths[k].setAttribute("d", d);
    len = L * 1.02;
    var show = drawn ? 1 : 0; if (t0 && !drawn) { show = Math.min(1, (now - t0) / 900); show = 1 - Math.pow(1 - show, 3); if (show >= 1) { drawn = true; amp = 9; } }
    for (k = 0; k < paths.length; k++) { paths[k].style.strokeDasharray = drawn ? "none" : len * show + " " + len * 2; paths[k].style.opacity = show ? "" : 0; }
  }
  function loop(now) {
    raf = 0; if (!vis || document.hidden) return;
    if (!t0) t0 = now;
    amp = Math.max(amp * .965, Math.min(7, (window.__level || 0) * 16)); paint(now);
    if (!drawn || amp > .15 || window.__level > .02) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && vis && !reduced) raf = requestAnimationFrame(loop); }
  function pluck() { if (drawn) { amp = 10; kick(); } }
  new IntersectionObserver(function (es) { vis = es[0].isIntersecting; kick(); }, { threshold: .3 }).observe(document.getElementById("sotd"));
  ["sotd", "botd"].forEach(function (id) { var e = document.getElementById(id); if (e) { e.addEventListener("pointerenter", pluck); e.addEventListener("click", pluck); } });
  if ("ResizeObserver" in window) { var ro = new ResizeObserver(place); ro.observe(host); ro.observe(her.parentNode); ro.observe(him.parentNode); }
  her.addEventListener("load", place); him.addEventListener("load", place); place();
})();

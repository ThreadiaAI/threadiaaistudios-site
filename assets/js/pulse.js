/* Prelycian Pulse section: 1 minute preview of the first single, one thing playing at a time. */
(function () {
  "use strict";
  var btn = document.getElementById("pulsePlay"), fill = document.getElementById("pulseFill"), a = null;
  if (!btn) return;
  function label(t) { var s = btn.querySelector("span"); if (s) s.textContent = t; }
  function stop() { if (a && !a.paused) a.pause(); label("Play 1 min preview"); }
  btn.addEventListener("click", function () {
    if (!a) {
      a = new Audio(btn.dataset.src); a.preload = "none";
      a.ontimeupdate = function () { if (fill) fill.style.width = (a.currentTime / (a.duration || 60) * 100) + "%"; };
      a.onended = function () { label("Play 1 min preview"); };
    }
    if (a.paused) {
      document.querySelectorAll("audio").forEach(function (x) { if (x !== a && !x.paused) x.pause(); });
      window.dispatchEvent(new CustomEvent("tas:media", { detail: "pulse" }));
      a.play(); label("Pause preview");
    } else stop();
  });
  window.addEventListener("tas:media", function (e) { if (e.detail !== "pulse") stop(); });
})();

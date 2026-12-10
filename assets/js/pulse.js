/* Prelycian Pulse section: the first single's 1 minute preview plus a full song on every live subject card.
   One thing plays at a time: starting any Pulse player pauses the others here, every other audio element on the page,
   and (through "tas:media") the site music and videos. Anything else claiming the stage pauses Pulse. */
(function () {
  "use strict";
  var players = [];
  function make(btn, opts) {
    var a = null, p = { btn: btn };
    p.stop = function () { if (a && !a.paused) a.pause(); opts.idle(); };
    btn.addEventListener("click", function () {
      if (!a) {
        a = new Audio(btn.dataset.src); a.preload = "none";
        a.ontimeupdate = function () { if (opts.fill) opts.fill.style.width = (a.currentTime / (a.duration || 1) * 100) + "%"; };
        a.onended = function () { opts.idle(); if (opts.fill) opts.fill.style.width = "0"; };
        a.onpause = function () { opts.idle(); };
      }
      if (a.paused) {
        players.forEach(function (o) { if (o !== p) o.stop(); });
        document.querySelectorAll("audio").forEach(function (x) { if (!x.paused) x.pause(); });
        window.dispatchEvent(new CustomEvent("tas:media", { detail: "pulse" }));
        a.play().then(opts.busy, opts.idle);
      } else p.stop();
    });
    players.push(p);
  }
  var single = document.getElementById("pulsePlay");
  if (single) {
    var lab = function (t) { var s = single.querySelector("span"); if (s) s.textContent = t; };
    make(single, { fill: document.getElementById("pulseFill"), busy: function () { lab("Pause preview"); }, idle: function () { lab("Play 1 min preview"); } });
  }
  document.querySelectorAll(".pv-live .pv-play").forEach(function (btn) {
    var card = btn.closest(".pv-live"), name = btn.getAttribute("aria-label").replace(/^(Play|Pause) /, "");
    make(btn, {
      fill: card.querySelector(".pv-cprog i"),
      busy: function () { card.classList.add("is-playing"); btn.setAttribute("aria-label", "Pause " + name); },
      idle: function () { card.classList.remove("is-playing"); btn.setAttribute("aria-label", "Play " + name); }
    });
  });
  window.addEventListener("tas:media", function (e) { if (e.detail !== "pulse") players.forEach(function (o) { o.stop(); }); });
})();

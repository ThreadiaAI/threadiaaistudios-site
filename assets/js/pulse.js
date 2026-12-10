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
  document.querySelectorAll(".pv-trk .pv-tplay").forEach(function (btn) {
    var row = btn.closest(".pv-trk"), name = btn.getAttribute("aria-label").replace(/^(Play|Pause) /, "");
    make(btn, {
      fill: row.querySelector(".pv-cprog i"),
      busy: function () { row.classList.add("is-playing"); btn.setAttribute("aria-label", "Pause " + name); },
      idle: function () { row.classList.remove("is-playing"); btn.setAttribute("aria-label", "Play " + name); }
    });
  });
  /* Study EP track list: a dialog per subject, opened from its card. Songs keep playing after it closes. */
  var ep = document.getElementById("pvEp"), opener = null;
  function closeEp() { if (!ep || ep.hidden) return; ep.hidden = true; document.body.style.overflow = ""; if (opener) opener.focus(); }
  if (ep) {
    document.querySelectorAll(".pv-open").forEach(function (b) {
      b.addEventListener("click", function () {
        opener = b;
        ep.querySelectorAll(".pv-ep-list").forEach(function (l) { l.hidden = l.dataset.ep !== b.dataset.ep; });
        ep.hidden = false; document.body.style.overflow = "hidden";
        ep.querySelector(".pv-ep-x").focus();
      });
    });
    ep.querySelector(".pv-ep-x").addEventListener("click", closeEp);
    ep.addEventListener("click", function (e) { if (e.target === ep) closeEp(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeEp(); });
  }
  window.addEventListener("tas:media", function (e) { if (e.detail !== "pulse") players.forEach(function (o) { o.stop(); }); });
})();

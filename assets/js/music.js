/* Holiday background music: the N.S.M Christmas instrumental plays as visitors arrive, with a small pause button
   that stays with them (fixed, bottom left beside the sound toggle) as they move around the site.
   Browsers refuse sound before a visitor's first tap, click or key, so it tries straight away and otherwise starts
   on that first gesture. A pause is remembered for the visit (and "off" is remembered for good), the place in the
   track carries across pages, and it steps aside for a song preview or a video and comes back by itself the moment
   that preview or video stops (Luke 2026-12-01), unless the visitor turned the music off with the pill. */
(function () {
  "use strict";
  var SRC = (document.querySelector('meta[name="bgm"]') || {}).content || "/assets/audio/nsm-christmas-instrumental-suno.mp3";
  var TITLE = "N.S.M Christmas (Instrumental)";
  var VOL = 0.32, K_OFF = "tas_bgm_off", K_T = "tas_bgm_t", K_P = "tas_bgm_paused";
  var store = { get: function (s, k) { try { return s.getItem(k); } catch (e) { return null; } }, set: function (s, k, v) { try { s.setItem(k, v); } catch (e) {} } };
  if (!document.documentElement.classList.contains("xmas-on") && !/[?&]xmas=1/.test(location.search)) {
    var d = new Date(), m = d.getMonth() + 1, day = d.getDate();
    if (!((m === 11 && day >= 20) || m === 12 || (m === 1 && day <= 6))) return;
  }
  var a = new Audio(); a.src = SRC; a.loop = true; a.preload = "auto"; a.volume = 0; a.setAttribute("data-bgm", "");
  var t0 = parseFloat(store.get(sessionStorage, K_T) || "0"); if (t0 > 0) a.addEventListener("loadedmetadata", function () { if (t0 < a.duration) a.currentTime = t0; }, { once: true });
  function userOff() { return store.get(localStorage, K_OFF) === "1" || store.get(sessionStorage, K_P) === "1"; }
  var wantOff = userOff();
  var fadeT = 0, want = false, stepped = false;   // want: we still mean to be playing when play() resolves; stepped: something else took over
  function fade(to, ms, done) {
    clearInterval(fadeT); var from = a.volume, steps = Math.max(1, Math.round(ms / 40)), n = 0;
    fadeT = setInterval(function () { n++; a.volume = Math.max(0, Math.min(1, from + (to - from) * n / steps)); if (n >= steps) { clearInterval(fadeT); if (done) done(); } }, 40);
  }
  // A play() promise can resolve AFTER a preview has asked the music to step aside (the first tap on a phone both
  // unlocks the music and starts the preview); without the want check the late fade in overrode the pause and the
  // two played over each other.
  function play(ms, done, fail) {
    want = true; stepped = false;
    var ok = function () { if (!want) { a.pause(); paint(); if (done) done(); return; } fade(VOL, ms || 1800); paint(); if (done) done(); };
    var p = a.play(); if (p && p.then) p.then(ok).catch(function () { want = false; paint(); if (fail) fail(); }); else ok();
  }
  function pause(remember) { want = false; fade(0, 450, function () { a.pause(); paint(); }); if (remember) store.set(sessionStorage, K_P, "1"); }
  function stepAside() { stepped = true; clearTimeout(backT); if (want || !a.paused) pause(false); }
  // Come back when the preview or video that pushed the music aside has stopped and nothing else is playing.
  var others = [], videoBusy = false, backT = 0;
  function busy() { return videoBusy || others.some(function (m) { return !m.paused && !m.ended; }); }
  function comeBack() {
    clearTimeout(backT);
    // never while the site is in the background: a phone pausing or resuming media there must not start a tug of war
    backT = setTimeout(function () { if (!document.hidden && stepped && !busy() && !userOff() && a.paused && !want) play(1500); }, 900);
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) clearTimeout(backT); else if (stepped) comeBack(); });
  // The pill asking for the music back stops whatever else is playing (one thing at a time).
  function hush() {
    others.forEach(function (m) { if (!m.paused) m.pause(); });
    videoBusy = false;
    document.querySelectorAll('iframe[src^="https://www.youtube-nocookie.com/"]').forEach(function (f) {
      try { f.contentWindow.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), "https://www.youtube-nocookie.com"); } catch (e) {}
    });
  }
  function watch(m) { if (others.indexOf(m) >= 0) return; others.push(m); m.addEventListener("pause", comeBack); m.addEventListener("ended", comeBack); }

  var b = document.createElement("button");
  b.type = "button"; b.className = "bgm";
  function paint() {
    var on = !a.paused;
    b.classList.toggle("on", on);
    b.setAttribute("aria-label", (on ? "Pause music: " : "Play music: ") + TITLE);
    b.title = (on ? "Pause " : "Play ") + TITLE;
    b.innerHTML = (on ? '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>'
                      : '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 5v14l12-7z" fill="currentColor"/></svg>')
      + '<span class="bgm-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="bgm-txt">' + (on ? "Pause music" : "Play music") + "</span>";
  }
  b.addEventListener("click", function () {
    if (a.paused && !want) { hush(); store.set(sessionStorage, K_P, "0"); try { localStorage.removeItem(K_OFF); } catch (e) {} play(); }
    else pause(true);
  });
  a.addEventListener("play", paint); a.addEventListener("pause", paint);
  setInterval(function () { if (!a.paused) store.set(sessionStorage, K_T, String(a.currentTime)); }, 1000);
  addEventListener("pagehide", function () { store.set(sessionStorage, K_T, String(a.currentTime)); });

  // step aside for previews and videos
  // The site's preview player is an Audio() that never joins the DOM, so its play events cannot be heard from the
  // document; wrapping play() catches every other media element on the page, attached or not.
  var nativePlay = HTMLMediaElement.prototype.play;
  // Muted media (the live A.T. and T.IQ footage) is picture only and must not silence the music.
  HTMLMediaElement.prototype.play = function () { if (this !== a && !this.muted) { watch(this); stepAside(); } return nativePlay.apply(this, arguments); };
  var vmWas = false;
  new MutationObserver(function () {
    var vm = document.documentElement.classList.contains("vm-open");
    if (vm && !vmWas) { videoBusy = true; stepAside(); } else if (!vm && vmWas) { videoBusy = false; comeBack(); }
    vmWas = vm;
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("click", function (e) { if (e.target.closest(".sotd-poster")) { videoBusy = true; stepAside(); } }, true);
  // app.js and song.js: "video" when a YouTube video starts, "video-idle" when every video has paused or ended
  addEventListener("tas:media", function (e) {
    if (e.detail === "video-idle") { videoBusy = false; comeBack(); return; }
    if (e.detail === "video") videoBusy = true;
    stepAside();
  });

  // Phones refuse sound until a real touch, so the music starts on the visitor's FIRST touch of any kind (a scroll
  // included where the browser allows it). The listeners stay until play() actually succeeds, so a touch the browser
  // does not count (a swipe on some phones) no longer uses up the only chance.
  function gesture(e) {
    if (e && e.target && e.target.closest && e.target.closest(".bgm")) { off(); return; }
    if (wantOff || stepped) { off(); return; }
    if (!a.paused || want) return;
    play(1800, off);
  }
  var GEST = ["pointerdown", "pointerup", "touchstart", "touchend", "click", "keydown"];
  function off() { GEST.forEach(function (ev) { removeEventListener(ev, gesture, true); }); }
  function mount() {
    document.body.appendChild(b); paint();
    var pl = document.getElementById("player");
    var lift = function () { b.classList.toggle("lift", !!pl && !pl.hidden); };
    if (pl) new MutationObserver(lift).observe(pl, { attributes: true, attributeFilter: ["hidden"] });
    lift();
    if (!wantOff) {
      GEST.forEach(function (ev) { addEventListener(ev, gesture, { capture: true, passive: true }); });
      play(2200, off);   // desktop browsers that already trust the site play straight away; phones wait for the first touch
    }
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();

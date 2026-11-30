/* Article page: reading progress bar, copy link, and "Read the article to me, A.T." (a pre-made narration MP3). */
(function () {
  var p = document.getElementById("readProgress");
  addEventListener("scroll", function () { var h = document.documentElement; p.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + "%"; }, { passive: true });
  var c = document.getElementById("copyLink");
  if (c) c.onclick = function () { navigator.clipboard && navigator.clipboard.writeText(location.href.split("#")[0]).then(function () { c.textContent = "Copied"; }); };

  // Listen: the button only appears once the column's narration file is known to exist.
  var box = document.getElementById("listen");
  if (!box || !window.fetch) return;
  var src = box.getAttribute("data-src");
  fetch(src, { method: "HEAD" }).then(function (r) { if (r.ok) setup(); }).catch(function () {});

  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  var PLAY = '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M7 5v14l12-7z" fill="currentColor"/></svg>';
  var PAUSE = '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';

  function setup() {
    box.hidden = false;
    var btn = box.querySelector(".listen-btn"), ico = box.querySelector(".listen-ico"), txt = box.querySelector(".listen-txt");
    var ctl = box.querySelector(".listen-ctl"), seek = box.querySelector(".listen-seek"), time = box.querySelector(".listen-time"), rateB = box.querySelector(".listen-rate");
    var rates = [1, 1.25, 1.5, 0.85], ri = 0, a = null, seeking = false;
    ico.innerHTML = PLAY;
    function paint() {
      var on = a && !a.paused;
      ico.innerHTML = on ? PAUSE : PLAY;
      txt.textContent = !a ? "Read the article to me, A.T." : on ? "Pause A.T." : (a.ended ? "Listen again" : "Resume A.T.");
      box.classList.toggle("playing", !!on);
      document.body.classList.toggle("listening", !!on);
    }
    function tick() {
      if (!a || seeking) return;
      var d = a.duration || 0;
      if (d) seek.value = Math.round(a.currentTime / d * 1000);
      time.textContent = fmt(a.currentTime) + (d ? " / " + fmt(d) : "");
    }
    function start() {
      a = new Audio(src); a.preload = "auto";
      a.addEventListener("play", paint); a.addEventListener("pause", paint); a.addEventListener("ended", paint);
      a.addEventListener("timeupdate", tick); a.addEventListener("loadedmetadata", tick);
      ctl.hidden = false;
      if ("mediaSession" in navigator) {
        try { navigator.mediaSession.metadata = new MediaMetadata({ title: box.getAttribute("data-title"), artist: "A.T. · Pulling Threads", album: "Threadia Ai Studios",
          artwork: [{ src: "../assets/img/at.jpg", sizes: "512x512", type: "image/jpeg" }] }); } catch (e) {}
      }
    }
    btn.addEventListener("click", function () {
      if (!a) start();
      if (a.paused) { if (a.ended) a.currentTime = 0; a.play(); } else a.pause();
    });
    seek.addEventListener("input", function () { seeking = true; if (a && a.duration) time.textContent = fmt(seek.value / 1000 * a.duration) + " / " + fmt(a.duration); });
    seek.addEventListener("change", function () { if (a && a.duration) a.currentTime = seek.value / 1000 * a.duration; seeking = false; });
    rateB.addEventListener("click", function () { ri = (ri + 1) % rates.length; rateB.textContent = rates[ri] + "x"; if (a) a.playbackRate = rates[ri]; });
    // While listening, keep the controls in reach: once the hero scrolls away the player docks to the bottom of the screen.
    var dockAt = box.getBoundingClientRect().bottom + scrollY;
    addEventListener("scroll", function () {
      var dock = !!a && scrollY > dockAt;
      if (dock && !box.classList.contains("docked")) box.style.minHeight = box.offsetHeight + "px";   // hold its place so the page never jumps
      box.classList.toggle("docked", dock);
    }, { passive: true });
  }
})();

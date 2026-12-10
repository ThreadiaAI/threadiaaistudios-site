/* Audio Books: one book page. Rising embers, a tilting book, chapter films in a lightbox, and a listening player that
   remembers where you stopped and plays straight on into the next chapter. No dependencies. */
(function () {
  "use strict";
  var B = JSON.parse(document.getElementById("bookData").textContent);
  var CH = B.chapters, KEY = "tas_book_" + B.slug, FOCUS = +document.body.getAttribute("data-focus") || 0;
  var BOOK_URL = location.origin + "/audiobooks/" + B.slug + "/";
  function chUrl(n) { return BOOK_URL + "chapter-" + n + "/"; }
  function shareCh(c, anchor) {
    if (!window.TASShare || !c) return;
    TASShare.open({ url: chUrl(c.n), title: "Chapter " + WORDS[c.n] + ": " + c.title + " · " + B.title,
      text: "Chapter " + WORDS[c.n] + " of " + B.title + ": " + c.title, label: "Chapter " + WORDS[c.n] }, anchor);
  }
  var WORDS = "Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen Twenty".split(" ");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = { get: function () { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } },
                set: function (v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} } };
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  function byN(n) { for (var i = 0; i < CH.length; i++) if (CH[i].n === n) return CH[i]; return null; }
  function label(c) { return "Chapter " + (WORDS[c.n] || c.n) + ": " + c.title; }

  // ---- embers rising through the hero
  var cv = $("#embers");
  if (cv && !reduce) {
    var PH = matchMedia("(hover:none),(pointer:coarse)").matches, lastE = 0;
    var ctx = cv.getContext("2d"), parts = [], W = 0, H = 0, dpr = PH ? 1 : Math.min(2, devicePixelRatio || 1), running = true;
    var size = function () { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    var spawn = function (y) { return { x: Math.random() * W, y: y == null ? H + 10 : y, r: Math.random() * 1.8 + .4, vy: Math.random() * .6 + .25,
      vx: (Math.random() - .5) * .25, life: Math.random() * .6 + .4, ph: Math.random() * 6.28, hue: 18 + Math.random() * 26 }; };
    size(); addEventListener("resize", size);
    for (var i = 0; i < (PH ? 36 : 90); i++) parts.push(spawn(Math.random() * H));
    new IntersectionObserver(function (e) { running = e[0].isIntersecting; if (running) requestAnimationFrame(tick); }).observe(cv);
    var tick = function (t) {
      if (!running) return;
      if (PH && t - lastE < 32) { requestAnimationFrame(tick); return; }
      lastE = t;
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = "lighter";
      parts.forEach(function (p, i) {
        p.y -= p.vy; p.x += p.vx + Math.sin(t / 1400 + p.ph) * .18;
        var a = Math.max(0, Math.min(1, p.y / H)) * p.life * (.6 + .4 * Math.sin(t / 300 + p.ph));
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        g.addColorStop(0, "hsla(" + p.hue + ",100%,70%," + a + ")"); g.addColorStop(1, "hsla(" + p.hue + ",100%,50%,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, 6.283); ctx.fill();
        if (p.y < -20) parts[i] = spawn();
      });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ---- the book tilts toward the pointer
  var book = $("#book");
  if (book && !reduce && matchMedia("(hover: hover)").matches) {
    var wrap = book.parentNode;
    wrap.addEventListener("pointermove", function (e) {
      var r = wrap.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      book.style.transform = "rotateY(" + (-14 + x * 22) + "deg) rotateX(" + (-y * 12) + "deg)";
      book.style.setProperty("--sx", (x * 100 + 50) + "%");
    });
    wrap.addEventListener("pointerleave", function () { book.style.transform = ""; });
  }

  // ---- reveal on scroll
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else $$(".reveal").forEach(function (el) { el.classList.add("in"); });

  // ---- modal shell shared by the film and the pictures
  var M = document.createElement("div");
  M.className = "vmodal bk-modal"; M.hidden = true; M.setAttribute("role", "dialog"); M.setAttribute("aria-modal", "true");
  M.innerHTML = '<div class="vm-box"><div class="vm-head"><span class="vm-title"></span><span class="vm-acts"><button class="vm-share" type="button" aria-label="Share this chapter">' + (window.TASShare ? TASShare.icon : "") + ' Share</button><button class="vm-x" type="button" aria-label="Close">×</button></span></div><div class="vm-frame"></div></div>';
  var modalCh = null;
  document.body.appendChild(M);
  var back = null, onKey = null;
  function openModal(title, node, kind) {
    back = document.activeElement; M.dataset.kind = kind;
    $(".vm-title", M).textContent = title; $(".vm-frame", M).replaceChildren(node);
    M.hidden = false; document.documentElement.classList.add("vm-open"); $(".vm-x", M).focus();
  }
  function closeModal() {
    if (M.hidden) return;
    $(".vm-frame", M).replaceChildren(); M.hidden = true; document.documentElement.classList.remove("vm-open"); onKey = null;
    if (back && back.focus) back.focus();
  }
  M.addEventListener("click", function (e) {
    if (e.target.closest(".vm-share")) return shareCh(modalCh, e.target.closest(".vm-share"));
    if (e.target === M || e.target.closest(".vm-x")) closeModal();
  });
  addEventListener("keydown", function (e) { if (M.hidden) return; if (e.key === "Escape") closeModal(); else if (onKey) onKey(e); });

  function watch(n) {
    var c = byN(n); if (!c || !/^[A-Za-z0-9_-]{6,20}$/.test(c.yt)) return; modalCh = c;
    if (A && !A.paused) A.pause();
    var f = document.createElement("iframe");
    // enablejsapi lets music.js pause this video when anything else starts, and hear when it starts (one thing at a time)
    f.src = "https://www.youtube-nocookie.com/embed/" + c.yt + "?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
    f.addEventListener("load", function () { try { f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: c.yt, channel: "widget" }), "https://www.youtube-nocookie.com"); } catch (e) {} });
    f.title = label(c); f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true; f.referrerPolicy = "strict-origin-when-cross-origin";
    openModal(label(c), f, "video");
  }

  // ---- the listening player
  var P = $("#player"), A = null, cur = null, rates = [1, 1.25, 1.5, .85], ri = 0, seeking = false;
  var saved = store.get();               // { pos: {n: seconds}, done: {n: 1}, last: n }
  saved.pos = saved.pos || {}; saved.done = saved.done || {};
  var ICON_PLAY = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 5v14l12-7z" fill="currentColor"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
  function paintProg() {
    CH.forEach(function (c) {
      var el = $("#ch-" + c.n + " .bk-ch-prog i"); if (!el) return;
      var p = saved.done[c.n] ? 1 : Math.min(1, (saved.pos[c.n] || 0) / c.secs);
      el.style.width = (p * 100) + "%"; el.parentNode.classList.toggle("on", p > 0);
      var li = $("#ch-" + c.n); li.classList.toggle("done", !!saved.done[c.n]); li.classList.toggle("now", !!cur && cur.n === c.n);
    });
    $$("[data-listen]").forEach(function (b) {
      var n = +b.dataset.listen, s = $("span", b); if (!s || b.closest(".bk-cta")) return;
      s.textContent = cur && cur.n === n && A && !A.paused ? "Pause" : (saved.pos[n] > 5 && !saved.done[n] ? "Resume" : "Listen");
    });
  }
  function paintPlayer() {
    $("#pPlay").innerHTML = A && !A.paused ? ICON_PAUSE : ICON_PLAY;
    $("#pPlay").setAttribute("aria-label", A && !A.paused ? "Pause" : "Play");
    document.body.classList.toggle("bk-listening", !!(A && !A.paused));
    paintProg();
  }
  function save() { if (!A || !cur) return; saved.pos[cur.n] = A.currentTime; saved.last = cur.n; store.set(saved); }
  function load(n, autoplay) {
    var c = byN(n); if (!c) return;
    if (A) { save(); A.pause(); }
    cur = c; A = new Audio(c.audio); A.preload = "auto"; A.playbackRate = rates[ri];
    var start = saved.done[n] ? 0 : (saved.pos[n] || 0);
    A.addEventListener("loadedmetadata", function () { if (start > 3 && start < A.duration - 5) A.currentTime = start - 2; });
    A.addEventListener("timeupdate", function () {
      if (seeking) return; var d = A.duration || c.secs;
      $("#pSeek").value = Math.round(A.currentTime / d * 1000); $("#pTime").textContent = fmt(A.currentTime) + " / " + fmt(d);
      if (Math.floor(A.currentTime) % 5 === 0) { save(); paintProg(); }
    });
    A.addEventListener("play", paintPlayer); A.addEventListener("pause", function () { save(); paintPlayer(); });
    A.addEventListener("ended", function () {
      saved.done[c.n] = 1; saved.pos[c.n] = 0; store.set(saved);
      var nx = byN(c.n + 1); if (nx) load(nx.n, true); else paintPlayer();
    });
    $("#pArt").src = c.art[c.card]; $("#pTitle").textContent = label(c); $("#pTime").textContent = "0:00 / " + fmt(c.secs);
    P.hidden = false; document.body.classList.add("bk-has-player");
    if ("mediaSession" in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: label(c), artist: "A.T.", album: B.title,
          artwork: [{ src: c.art[c.card], sizes: "1280x720", type: "image/jpeg" }] });
        navigator.mediaSession.setActionHandler("previoustrack", function () { step(-1); });
        navigator.mediaSession.setActionHandler("nexttrack", function () { step(1); });
      } catch (e) {}
    }
    if (autoplay) A.play().catch(function () {});
    paintPlayer();
  }
  function step(d) { if (!cur) return load(CH[0].n, true); var nx = byN(cur.n + d); if (nx) load(nx.n, true); }
  function listen(n) {
    if (cur && cur.n === n && A) { if (A.paused) A.play(); else A.pause(); return; }
    load(n, true);
  }
  $("#pPlay").addEventListener("click", function () { if (!A) return; if (A.paused) A.play(); else A.pause(); });
  $("#pPrev").addEventListener("click", function () { if (A && A.currentTime > 8) A.currentTime = 0; else step(-1); });
  $("#pNext").addEventListener("click", function () { step(1); });
  $("#pSeek").addEventListener("input", function (e) { seeking = true; if (A && A.duration) $("#pTime").textContent = fmt(e.target.value / 1000 * A.duration) + " / " + fmt(A.duration); });
  $("#pSeek").addEventListener("change", function (e) { if (A && A.duration) A.currentTime = e.target.value / 1000 * A.duration; seeking = false; });
  $("#pRate").addEventListener("click", function () { ri = (ri + 1) % rates.length; this.textContent = rates[ri] + "x"; if (A) A.playbackRate = rates[ri]; });
  $("#pShare").addEventListener("click", function () { shareCh(cur || byN(FOCUS) || CH[0], this); });
  $("#pClose").addEventListener("click", function () { if (A) { save(); A.pause(); } P.hidden = true; document.body.classList.remove("bk-has-player", "bk-listening"); });
  addEventListener("pagehide", save);

  document.addEventListener("click", function (e) {
    var w = e.target.closest("[data-watch-ch]"); if (w) { e.preventDefault(); watch(+w.dataset.watchCh); return; }
    var l = e.target.closest("[data-listen]"); if (l) { e.preventDefault(); var n = +l.dataset.listen;
      if (l.closest(".bk-cta") && !FOCUS && saved.last && !cur) n = saved.last; listen(n); }
  });

  // offer to pick up where the visitor stopped
  if (saved.last && byN(saved.last) && !saved.done[saved.last] && saved.pos[saved.last] > 10) {
    var r = $("#resume"), c0 = byN(saved.last);
    r.innerHTML = 'You stopped in <b></b> at ' + fmt(saved.pos[saved.last]) + '. <button type="button" class="link" data-listen="' + c0.n + '">Pick up where you left off</button>';
    $("b", r).textContent = "Chapter " + WORDS[c0.n]; r.hidden = false;
  }
  paintProg();

  // deep link: #ch-4 scrolls there and glows it
  if (FOCUS && !/^#ch-\d+$/.test(location.hash)) { var tf = $("#ch-" + FOCUS); if (tf) { tf.classList.add("in", "flash", "now"); setTimeout(function () { tf.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" }); }, 900); } }
  if (/^#ch-\d+$/.test(location.hash)) { var t = $(location.hash); if (t) { t.classList.add("in", "flash"); setTimeout(function () { t.scrollIntoView({ block: "center" }); }, 60); } }

  // ---- the pictures
  var G = $("#gallery"), tabs = $("#galTabs"), shots = [];
  CH.forEach(function (c) { c.art.forEach(function (src, k) { shots.push({ n: c.n, src: src, k: k }); }); });
  function chip(k, txt, on) { var b = document.createElement("button"); b.className = "chip" + (on ? " on" : ""); b.type = "button"; b.dataset.k = k; b.textContent = txt; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", on ? "true" : "false"); return b; }
  tabs.appendChild(chip("all", "All chapters", true));
  CH.forEach(function (c) { tabs.appendChild(chip(String(c.n), "Chapter " + WORDS[c.n], false)); });
  var shown = shots;
  function drawGallery(k) {
    shown = k === "all" ? shots : shots.filter(function (s) { return String(s.n) === k; });
    G.replaceChildren.apply(G, shown.map(function (s, i) {
      var b = document.createElement("button"); b.type = "button"; b.className = "bk-shot"; b.dataset.i = i;
      b.setAttribute("aria-label", "Open picture from Chapter " + WORDS[s.n]);
      b.innerHTML = '<img loading="lazy" alt="" width="1280" height="720"><span>Ch. ' + s.n + "</span>"; $("img", b).src = s.src;
      return b;
    }));
  }
  tabs.addEventListener("click", function (e) {
    var b = e.target.closest(".chip"); if (!b) return;
    $$(".chip", tabs).forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b ? "true" : "false"); });
    drawGallery(b.dataset.k);
  });
  function showShot(i) {
    i = (i + shown.length) % shown.length; var s = shown[i], c = byN(s.n); modalCh = c;
    var fig = document.createElement("figure"); fig.className = "bk-fig";
    fig.innerHTML = '<img alt=""><figcaption></figcaption><button type="button" class="bk-nav bk-prev" aria-label="Previous picture">‹</button><button type="button" class="bk-nav bk-next" aria-label="Next picture">›</button>';
    $("img", fig).src = s.src; $("figcaption", fig).textContent = label(c);
    $(".bk-prev", fig).onclick = function () { showShot(i - 1); }; $(".bk-next", fig).onclick = function () { showShot(i + 1); };
    if (M.hidden) openModal(label(c), fig, "pic"); else { $(".vm-title", M).textContent = label(c); $(".vm-frame", M).replaceChildren(fig); }
    onKey = function (e) { if (e.key === "ArrowLeft") showShot(i - 1); if (e.key === "ArrowRight") showShot(i + 1); };
  }
  G.addEventListener("click", function (e) { var b = e.target.closest(".bk-shot"); if (b) showShot(+b.dataset.i); });
  drawGallery("all");
})();

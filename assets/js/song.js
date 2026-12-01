/* Song page: preview player, video facade (loads YouTube only on click), Stripe buy buttons. */
(function () {
  "use strict";
  var b = document.body, id = b.dataset.song;
  var btn = document.getElementById("songPlay"), fill = document.getElementById("songFill"), audio = null;
  if (btn) btn.onclick = function () {
    if (!btn.dataset.src) return;
    if (!audio) { audio = new Audio(btn.dataset.src); audio.ontimeupdate = function () { fill.style.width = (audio.currentTime / (audio.duration || 60) * 100) + "%"; };
      audio.onended = function () { btn.querySelector("span").textContent = "Play 1 min preview"; }; }
    if (audio.paused) { pauseVideo(); audio.play(); btn.querySelector("span").textContent = "Pause preview"; } else stopPreview();
  };
  function stopPreview() { if (audio && !audio.paused) audio.pause(); if (btn) btn.querySelector("span").textContent = "Play 1 min preview"; }
  // One thing plays at a time: the preview pauses the video and the video (even its own play button) stops the preview.
  var YT = "https://www.youtube-nocookie.com", frame = null;
  function pauseVideo() { if (frame) try { frame.contentWindow.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), YT); } catch (e) {} }
  addEventListener("message", function (e) {
    if (!frame || e.origin !== YT || e.source !== frame.contentWindow || typeof e.data !== "string") return;
    var d; try { d = JSON.parse(e.data); } catch (x) { return; }
    var st = d && (d.event === "onStateChange" ? d.info : d.info && d.info.playerState);
    if (st === 1) { stopPreview(); window.dispatchEvent(new CustomEvent("tas:media", { detail: "video" })); }
    else if (st === 0 || st === 2) window.dispatchEvent(new CustomEvent("tas:media", { detail: "video-idle" }));
  });
  function buy(link, ref) { var u = new URL(link); u.searchParams.set("client_reference_id", ref.replace(/[^A-Za-z0-9_-]/g, "_")); window.open(u.toString(), "_blank", "noopener"); }
  var sb = document.getElementById("songBuy"); if (sb) sb.onclick = function () { buy(b.dataset.buy, id); };
  var ab = document.getElementById("albumBuy"); if (ab) ab.onclick = function () { buy(b.dataset.albumBuy, b.dataset.album); };
  var v = document.getElementById("video");
  function load() {
    if (frame) return;
    stopPreview(); window.dispatchEvent(new CustomEvent("tas:media", { detail: "video" }));
    var f = document.createElement("iframe"); frame = f;
    f.src = YT + "/embed/" + encodeURIComponent(v.dataset.yt) + "?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
    f.allow = "autoplay; encrypted-media; picture-in-picture"; f.allowFullscreen = true; f.title = "Music video"; f.referrerPolicy = "strict-origin-when-cross-origin";
    f.addEventListener("load", function () { try { f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: "v", channel: "widget" }), YT); } catch (e) {} });
    v.innerHTML = ""; v.appendChild(f); v.classList.add("on"); }
  if (v) { v.onclick = load; v.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); load(); } }; }
})();

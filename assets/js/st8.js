/* Free episodes (St8, Did You Know, Tell Me More): every .video-facade[data-yt] loads on click. An episode still scheduled on
   YouTube carries data-live (its release time) and data-mp4 (our copy): it plays from here until then, from YouTube after. */
(function () {
  "use strict";
  var YT = "https://www.youtube-nocookie.com", files = [];
  function waiting(el) { return !!el.dataset.live && Date.now() < Date.parse(el.dataset.live); }
  function say(d) { window.dispatchEvent(new CustomEvent("tas:media", { detail: d })); }
  function load(v) {
    if (v.classList.contains("on")) return;
    say("video");
    var f, name = v.getAttribute("aria-label") || "Episode";
    if (v.dataset.mp4 && waiting(v)) {
      f = document.createElement("video");
      f.src = v.dataset.mp4; f.controls = true; f.autoplay = true; f.playsInline = true; f.setAttribute("aria-label", name);
      f.style.cssText = "position:absolute;inset:0;width:100%;height:100%;background:#000";
      f.addEventListener("play", function () { files.forEach(function (o) { if (o !== f) o.pause(); }); say("video"); });
      f.addEventListener("pause", function () { say("video-idle"); });
      files.push(f);
    } else {
      files.forEach(function (o) { o.pause(); });
      f = document.createElement("iframe");
      f.src = YT + "/embed/" + encodeURIComponent(v.dataset.yt) + "?autoplay=1&rel=0&playsinline=1";
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true;
      f.title = name; f.referrerPolicy = "strict-origin-when-cross-origin";
    }
    v.innerHTML = ""; v.appendChild(f); v.classList.add("on"); v.removeAttribute("role"); v.removeAttribute("tabindex");
  }
  document.querySelectorAll("a[data-live]").forEach(function (a) { if (waiting(a)) a.style.display = "none"; });
  document.querySelectorAll(".video-facade.st8-ep[data-yt]").forEach(function (v) {
    v.onclick = function () { load(v); };
    v.onkeydown = function (e) { if (!v.classList.contains("on") && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); load(v); } };
  });
})();

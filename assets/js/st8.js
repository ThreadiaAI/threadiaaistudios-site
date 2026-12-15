/* A.T. Sets The Record St8: every .video-facade[data-yt] loads its YouTube episode only on click (free, no paywall). */
(function () {
  "use strict";
  var YT = "https://www.youtube-nocookie.com";
  function load(v) {
    if (v.classList.contains("on")) return;
    window.dispatchEvent(new CustomEvent("tas:media", { detail: "video" }));
    var f = document.createElement("iframe");
    f.src = YT + "/embed/" + encodeURIComponent(v.dataset.yt) + "?autoplay=1&rel=0&playsinline=1";
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true;
    f.title = v.getAttribute("aria-label") || "Episode"; f.referrerPolicy = "strict-origin-when-cross-origin";
    v.innerHTML = ""; v.appendChild(f); v.classList.add("on");
  }
  document.querySelectorAll(".video-facade.st8-ep[data-yt]").forEach(function (v) {
    v.onclick = function () { load(v); };
    v.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); load(v); } };
  });
})();

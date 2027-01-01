/* Share button in the game. The menu itself is the site's own (assets/js/share.js). */
(function () {
  "use strict";
  var b = document.querySelector("#share"); if (!b || !window.TASShare) return;
  var it = { url: "https://threadiaaistudios.com/games/agent-threads/", title: "Agent Threads, the game",
    text: "Agent Threads. A free beat em up you play right in your browser. Ten stages, seven killers, one blade. 18 and up.", label: "the game" };
  var mouse = !matchMedia("(hover: none)").matches;
  b.addEventListener("click", function () {
    b.blur(); window.dispatchEvent(new Event("blur"));   // the game pauses itself on blur
    // full screen shows only the game, so the menu would open out of sight
    if (mouse && document.fullscreenElement) document.exitFullscreen().then(function () { setTimeout(function () { TASShare.open(it, b); }, 200); });
    else TASShare.open(it, b);
  });
  // keys typed in the menu belong to the menu, not to the fight
  document.addEventListener("keydown", function (e) {
    if (!e.target.closest || !e.target.closest(".tas-share")) return;
    e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); TASShare.close(); b.blur(); }
  });
})();

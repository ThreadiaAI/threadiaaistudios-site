/* Clickjacking guard. GitHub Pages cannot send frame-ancestors or X-Frame-Options, so a page inside another site's
   frame hides itself (nothing left to trick a click onto) and tries to take the visitor to the real page. Chrome
   silently blocks that navigation without user activation, so hiding comes first, not as a fallback. */
(function () {
  if (window.top === window.self) return;
  document.documentElement.style.display = "none";
  try { window.top.location = window.self.location.href; } catch (e) {}
})();

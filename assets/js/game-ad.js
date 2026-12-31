/* Plays the game ad only while it is on screen, and never for people who ask for less motion or less data */
(function () {
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator.connection && navigator.connection.saveData);
  if (calm || !window.IntersectionObserver) return;
  var seen = new IntersectionObserver(function (list) {
    list.forEach(function (e) { if (e.isIntersecting) { var p = e.target.play(); if (p) p.catch(function () {}); } else e.target.pause(); });
  }, { threshold: 0.25 });
  document.querySelectorAll(".gad video").forEach(function (v) { seen.observe(v); });
})();

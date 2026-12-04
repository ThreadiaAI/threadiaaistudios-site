/* Even rows (Luke 2026-12-04: "any section on the site that is uneven fix it"). Grids marked data-even keep their CSS
   column count as the most they may use at this width, then step down by at most two columns to the count that
   divides their items evenly (16 albums: 4 x 4, not 5 + 5 + 5 + 1). If no count within that range divides evenly,
   it takes the one whose last row is fullest. Items that span columns count as that many slots. Re-runs when the grid resizes or its items change (filters, Show more). */
(function () {
  "use strict";
  function cols(g) {
    g.style.gridTemplateColumns = "";
    var t = getComputedStyle(g).gridTemplateColumns;
    return t && t !== "none" ? t.trim().split(/\s+/).length : 1;
  }
  function span(el) {
    var cs = getComputedStyle(el), m = /span\s+(\d+)/.exec((cs.gridColumnStart || "") + " " + (cs.gridColumnEnd || ""));
    return m ? +m[1] : 1;  // "grid-column: span 2" lands on the start, an explicit end on the end
  }
  function fit(g) {
    var k = [].filter.call(g.children, function (el) { return getComputedStyle(el).display !== "none"; });
    k.forEach(function (el) { if (el.dataset.evenFill) { el.style.gridColumn = ""; delete el.dataset.evenFill; } });
    var max = cols(g), n = 0;
    k.forEach(function (el) { n += Math.min(span(el), max); });
    if (k.length < 2 || max < 2) return;
    var best = max, bestFill = -1, lo = Math.max(2, max - 2);
    for (var c = max; c >= lo; c--) {
      var r = n % c, fill = r === 0 ? 1 : r / c;
      if (fill > bestFill + 1e-9 && (r === 0 || g.dataset.even !== "fill" || c === max)) { best = c; bestFill = fill; }
      if (r === 0) break;
    }
    if (best !== max) g.style.gridTemplateColumns = "repeat(" + best + ",minmax(0,1fr))";
    // data-even="fill": if the last row still comes up short, the last item widens to close it
    var rem = n % best, last = k[k.length - 1];
    if (g.dataset.even === "fill" && rem && last && span(last) === 1) {
      last.style.gridColumn = "span " + (best - rem + 1); last.dataset.evenFill = "1";
    }
  }
  function boot() {
    var grids = document.querySelectorAll("[data-even]");
    grids.forEach(function (g) {
      var q = 0, run = function () { if (!q) q = requestAnimationFrame(function () { q = 0; fit(g); }); };
      new MutationObserver(run).observe(g, { childList: true });
      if (window.ResizeObserver) new ResizeObserver(run).observe(g.parentNode); else addEventListener("resize", run);
      run();
    });
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();

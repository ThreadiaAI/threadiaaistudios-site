/* Book buy button: mirrors the music buy flow. Reads the book Stripe link from data/store.json and
   opens it with client_reference_id=book-peep-game. While the stored link is the PENDING_DOM_STRIPE_LINK
   placeholder, every mount renders a clearly worded non clickable note instead of a dead link. When Dom
   drops a real https buy link into store.json under links.book, the same button turns live with no code
   change. Script only, because the page CSP is script-src 'self' and inline scripts are blocked. */
(function () {
  "use strict";
  var REF = "book-peep-game", PLACEHOLDER = "PENDING_DOM_STRIPE_LINK";
  var mounts = Array.prototype.slice.call(document.querySelectorAll("[data-book-buy]"));
  if (!mounts.length) return;

  function isLive(link) { return typeof link === "string" && /^https:\/\//i.test(link) && link !== PLACEHOLDER; }
  function price(store) {
    var p = store && store.prices && store.prices.book;
    if (p == null) return "$5";
    return (p % 1 === 0) ? ("$" + p) : ("$" + p.toFixed(2));
  }

  function renderLive(mount, link, priceLabel) {
    var cls = mount.getAttribute("data-live-class") || "btn btn-primary";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = cls;
    btn.textContent = "Buy the full book · " + priceLabel + " · PDF + audiobook";
    btn.addEventListener("click", function () {
      var u = new URL(link);
      u.searchParams.set("client_reference_id", REF.replace(/[^A-Za-z0-9_-]/g, "_"));
      window.open(u.toString(), "_blank", "noopener");
    });
    mount.innerHTML = "";
    mount.appendChild(btn);
  }

  function renderPending(mount, priceLabel) {
    var cls = mount.getAttribute("data-pending-class") || "btn btn-ghost";
    var note = document.createElement("span");
    note.className = cls + " is-pending";
    note.setAttribute("role", "note");
    note.setAttribute("aria-disabled", "true");
    note.textContent = "Buy the full book · " + priceLabel + " · available shortly";
    mount.innerHTML = "";
    mount.appendChild(note);
  }

  fetch("/data/store.json", { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(function (store) {
      var link = store && store.links && store.links.book;
      var priceLabel = price(store);
      mounts.forEach(function (mount) {
        if (isLive(link)) renderLive(mount, link, priceLabel); else renderPending(mount, priceLabel);
      });
    })
    .catch(function () {
      mounts.forEach(function (mount) { renderPending(mount, "$5"); });
    });
})();

/* Book buy button: mirrors the music buy flow. Reads the book Stripe link from data/store.json and
   opens it with client_reference_id=book-peep-game. While the stored link is the PENDING_DOM_STRIPE_LINK
   placeholder, every mount renders a clearly worded non clickable note instead of a dead link. When Dom
   drops a real https buy link into store.json under links.book, the same button turns live with no code
   change. Script only, because the page CSP is script-src 'self' and inline scripts are blocked. */
(function () {
  "use strict";
  var PLACEHOLDER = "PENDING_DOM_STRIPE_LINK";
  var mounts = Array.prototype.slice.call(document.querySelectorAll("[data-book-buy]"));
  if (!mounts.length) return;
  /* Per book settings ride on the mount, defaults are PEEP GAME so its page needs no change:
     data-book-ref (client_reference_id), data-book-link (key in store.links),
     data-book-price (key in store.prices), data-book-label (button text, {price} is filled in). */
  function opt(m, k, d) { return m.getAttribute(k) || d; }

  function isLive(link) { return typeof link === "string" && /^https:\/\//i.test(link) && link !== PLACEHOLDER; }
  function price(store, key) {
    var p = store && store.prices && store.prices[key || "book"];
    if (p == null) return "$5";
    return (p % 1 === 0) ? ("$" + p) : ("$" + p.toFixed(2));
  }

  function renderLive(mount, link, priceLabel) {
    var cls = mount.getAttribute("data-live-class") || "btn btn-primary";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = cls;
    btn.textContent = opt(mount, "data-book-label", "Buy the full book · {price} · PDF + audiobook").replace("{price}", priceLabel);
    var ref = opt(mount, "data-book-ref", "book-peep-game");
    btn.addEventListener("click", function () {
      var u = new URL(link);
      u.searchParams.set("client_reference_id", ref.replace(/[^A-Za-z0-9_-]/g, "_"));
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
    note.textContent = opt(mount, "data-book-label", "Buy the full book · {price}").replace("{price}", priceLabel).split(" · ").slice(0, 2).join(" · ") + " · available shortly";
    mount.innerHTML = "";
    mount.appendChild(note);
  }

  fetch("/data/store.json", { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(function (store) {
      mounts.forEach(function (mount) {
        var link = store && store.links && store.links[opt(mount, "data-book-link", "book")];
        var priceLabel = price(store, opt(mount, "data-book-price", "book"));
        if (isLive(link)) renderLive(mount, link, priceLabel); else renderPending(mount, priceLabel);
      });
    })
    .catch(function () {
      mounts.forEach(function (mount) { renderPending(mount, "$5"); });
    });
})();

/* One share helper for the whole site: TASShare.open({ url, title, text }, anchorButton).
   Phones (and anything else with a native share sheet and no mouse) get the system sheet. Everywhere else a small menu
   opens beside the button: Copy link, X, Facebook, WhatsApp, Reddit, Email. Also exposes TASShare.icon (svg) and
   TASShare.button(label, attrs) for markup. */
(function () {
  "use strict";
  if (window.TASShare) return;
  var ICON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3l4 4-1.4 1.4L13 6.8V15h-2V6.8L9.4 8.4 8 7zM5 13h2v6h10v-6h2v8H5z" fill="currentColor"/></svg>';
  var touch = matchMedia("(hover: none)").matches;
  var menu = null, back = null;

  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("on"); }, 2400);
  }
  function copy(url) {
    var done = function () { toast("Link copied. Paste it anywhere to share"); };
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(url).then(done, fallback);
    fallback();
    function fallback() {
      var ta = document.createElement("textarea"); ta.value = url; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} ta.remove();
      toast(ok ? "Link copied. Paste it anywhere to share" : url);
    }
  }
  function close() {
    if (!menu) return; menu.remove(); menu = null;
    document.removeEventListener("pointerdown", outside, true); removeEventListener("keydown", esc); removeEventListener("scroll", close, true);
    if (back && back.focus) back.focus();
  }
  function outside(e) { if (menu && !menu.contains(e.target)) close(); }
  function esc(e) { if (e.key === "Escape") close(); }

  function open(it, anchor) {
    var url = it.url, title = it.title || document.title, text = it.text || title;
    if (navigator.share && touch) {
      return navigator.share({ title: title, text: text, url: url }).catch(function (e) { if (!e || e.name !== "AbortError") copy(url); });
    }
    close(); back = anchor || document.activeElement;
    var u = encodeURIComponent(url), t = encodeURIComponent(text);
    var items = [
      ["Copy link", null],
      ["X", "https://x.com/intent/post?text=" + t + "&url=" + u + "&via=AgentThreads"],
      ["Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + u],
      ["LinkedIn", "https://www.linkedin.com/sharing/share-offsite/?url=" + u],
      ["WhatsApp", "https://wa.me/?text=" + encodeURIComponent(text + " " + url)],
      ["Reddit", "https://www.reddit.com/submit?url=" + u + "&title=" + encodeURIComponent(title)],
      ["Email", "mailto:?subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(text + "\n\n" + url)]
    ];
    menu = document.createElement("div"); menu.className = "tas-share"; menu.setAttribute("role", "menu"); menu.setAttribute("aria-label", "Share");
    menu.innerHTML = '<p class="tas-share-h"></p>';
    menu.firstChild.textContent = "Share " + (it.label || title);
    items.forEach(function (x) {
      var el = x[1] ? document.createElement("a") : document.createElement("button");
      el.className = "tas-share-i"; el.setAttribute("role", "menuitem"); el.textContent = x[0];
      if (x[1]) { el.href = x[1]; if (x[0] !== "Email") { el.target = "_blank"; el.rel = "noopener"; } el.addEventListener("click", function () { setTimeout(close, 50); }); }
      else { el.type = "button"; el.addEventListener("click", function () { copy(url); close(); }); }
      menu.appendChild(el);
    });
    document.body.appendChild(menu);
    var r = (anchor && anchor.getBoundingClientRect()) || { left: innerWidth / 2, right: innerWidth / 2, top: innerHeight / 2, bottom: innerHeight / 2 };
    var mw = menu.offsetWidth, mh = menu.offsetHeight;
    var x = Math.min(innerWidth - mw - 10, Math.max(10, r.left + (r.right - r.left) / 2 - mw / 2));
    var y = r.bottom + 8 + mh < innerHeight ? r.bottom + 8 : Math.max(10, r.top - mh - 8);
    menu.style.left = x + "px"; menu.style.top = y + "px";
    menu.querySelector(".tas-share-i").focus();
    setTimeout(function () { document.addEventListener("pointerdown", outside, true); addEventListener("keydown", esc); addEventListener("scroll", close, true); }, 0);
  }
  function button(label, attrs, cls) {
    return '<button type="button" class="' + (cls || "btn btn-ghost share-btn") + '" aria-label="' + String(label).replace(/"/g, "&quot;") + '"' + (attrs ? " " + attrs : "") + ">" + ICON + " Share</button>";
  }
  // any element with data-share-url is a share button: data-share-title, data-share-text and data-share-label are optional
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-share-url]"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    open({ url: new URL(b.getAttribute("data-share-url"), location.href).href, title: b.getAttribute("data-share-title") || document.title,
           text: b.getAttribute("data-share-text") || b.getAttribute("data-share-title") || document.title, label: b.getAttribute("data-share-label") }, b);
  }, true);
  window.TASShare = { open: open, copy: copy, toast: toast, icon: ICON, button: button, close: close };
})();

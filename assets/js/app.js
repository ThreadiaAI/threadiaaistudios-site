/* Threadia Ai Studios: catalogue, store, player and motion. Vanilla JS, no build step. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) document.documentElement.classList.add("reduced");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => "$" + Number(n).toFixed(2);
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const ICON_PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 5v14l12-7z" fill="currentColor"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';

  let CAT, NEWS, STORE;
  const art = it => it.art || it.thumb || it.cover || "";
  // cards use the 640px WebP thumbnail (art/s), about a third of the weight; drawers and featured spots keep the full art
  const thumb = it => { const a = art(it); return /^art\/t\/[^/]+\.(jpe?g|png)$/i.test(a) ? a.replace("art/t/", "art/s/").replace(/\.(jpe?g|png)$/i, ".webp") : a; };
  const TOUCH = matchMedia("(hover:none),(pointer:coarse)").matches;

  /* ---------------- toast ---------------- */
  let toastT;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2400); }

  /* ---------------- share ----------------
     Every album, song and beat has its own link: song pages where they exist, otherwise #album= / #song= / #beat= on the
     home page, which opens that item's drawer on arrival (see openDeepLink). Phones get the native share sheet; everything
     else copies the link. */
  const ICON_SHARE = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3l4 4-1.4 1.4L13 6.8V15h-2V6.8L9.4 8.4 8 7zM5 13h2v6h10v-6h2v8H5z" fill="currentColor"/></svg>';
  const HOME = location.origin + location.pathname.replace(/index\.html$/, "");
  const slugOf = t => String(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
  let shareAnchor = null;
  document.addEventListener("pointerdown", e => { const b = e.target.closest && e.target.closest(".share-btn,.share-mini,.vm-share"); if (b) shareAnchor = b; }, true);
  function shareUrl(kind, it) {
    if (kind === "song" && it.page) return new URL(it.page, HOME).href;
    if (kind === "news") return HOME + "#news=" + slugOf(it.title);
    if (kind === "column") return new URL(it.url, HOME).href;
    if (kind === "video") return "https://www.youtube.com/watch?v=" + it.id;
    return HOME + "#" + kind + "=" + encodeURIComponent(it.id);
  }
  async function share(kind, it) {
    const url = shareUrl(kind, it), title = it.title + " · Threadia Ai Studios";
    const text = kind === "album" ? `Listen to ${it.title} by Agent Threads` : kind === "beat" ? `${it.title}, a beat by Grey Beard` : kind === "news" ? `${it.title} (AI Music News on Threadia Ai Studios)` : kind === "column" ? `${it.title}, Pulling Threads by A.T.` : kind === "video" ? `Watch ${it.title} by Agent Threads` : `Listen to ${it.title} by Agent Threads`;
    if (window.TASShare) { TASShare.open({ url, title, text, label: it.title }, shareAnchor || document.activeElement); return; }
    if (navigator.share && matchMedia("(hover:none)").matches) { try { await navigator.share({ title, text, url }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(url); toast("Link copied. Paste it anywhere to share"); return; } catch {}
    const ta = document.createElement("textarea"); ta.value = url; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch {} ta.remove();
    toast(ok ? "Link copied. Paste it anywhere to share" : url);
  }
  const safeUrl = u => /^https:\/\//i.test(String(u || "")) ? u : "#";   // news links come from an agent: https only, never javascript:
  const shareBtn = (id, label) => `<button class="btn btn-ghost share-btn" id="${id}" aria-label="${esc(label)}">${ICON_SHARE} Share</button>`;

  /* ---------------- player ---------------- */
  const audio = new Audio(); audio.preload = "none"; audio.crossOrigin = "anonymous";
  const P = { queue: [], i: -1, ctx: null, an: null, data: null };
  // Phones play the preview straight from the audio element. Routed through Web Audio (for the visualiser) the sound
  // depends on an AudioContext the phone suspends and resumes when the site goes to the background, and the beat
  // stuttered and "tripped" while Luke answered a text (2026-12-01). The bars on phones are drawn without it.
  function ensureAnalyser() {
    if (P.ctx || TOUCH) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; P.ctx = new AC();
      const src = P.ctx.createMediaElementSource(audio); P.an = P.ctx.createAnalyser(); P.an.fftSize = 64;
      src.connect(P.an); P.an.connect(P.ctx.destination); P.data = new Uint8Array(P.an.frequencyBinCount);
    } catch { P.ctx = null; }
  }
  function playQueue(list, start = 0) {
    P.queue = list.filter(x => x.preview); if (!P.queue.length) { toast("Preview coming soon"); return; }
    P.i = Math.max(0, Math.min(start, P.queue.length - 1)); load();
  }
  function load() {
    const it = P.queue[P.i]; if (!it) return;
    ensureAnalyser(); if (P.ctx && P.ctx.state === "suspended") P.ctx.resume();
    audio.src = it.preview; audio.play().catch(() => {});
    const pl = $("#player"); pl.hidden = false;
    $("#pTitle").textContent = it.title;
    $("#pSub").textContent = (it.sub || "Agent Threads") + " · 1 min preview";
    $("#pArt").style.backgroundImage = `url("${thumb(it)}")`;
    const w = $("#pWatch"); if (it.yt) { w.hidden = false; w.href = "https://www.youtube.com/watch?v=" + it.yt; w.dataset.watch = it.yt; w.dataset.title = it.title; } else w.hidden = true;
    $("#pBuy").onclick = () => addToCart(it.buy || it);
    $("#pShare").onclick = () => it.buy && it.buy.kind === "album" ? share("album", it.buy) : share(it.kind === "beat" ? "beat" : "song", CAT.songs.find(x => x.id === it.id) || CAT.beats.find(x => x.id === it.id) || it);
    markPlaying();
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: it.title, artist: "Agent Threads", album: "Threadia Ai Studios", artwork: art(it) ? [{ src: art(it), sizes: "512x512" }] : [] });
      navigator.mediaSession.setActionHandler("nexttrack", next); navigator.mediaSession.setActionHandler("previoustrack", prev);
    }
  }
  const cur = () => P.queue[P.i];
  function toggle() { if (!cur()) { playQueue(allSongsQueue()); return; } audio.paused ? audio.play() : audio.pause(); }
  function next() { if (P.i < P.queue.length - 1) { P.i++; load(); } else { audio.pause(); } }
  function prev() { if (audio.currentTime > 3) audio.currentTime = 0; else if (P.i > 0) { P.i--; load(); } }
  function setIcon() {
    const playing = !audio.paused;
    $("#pIcon").innerHTML = playing ? '<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/>' : '<path d="M7 5v14l12-7z" fill="currentColor"/>';
    $("#pPlay").setAttribute("aria-label", playing ? "Pause" : "Play"); markPlaying();
  }
  function markPlaying() {
    const id = cur()?.id, on = id && !audio.paused;
    $$("[data-pid]").forEach(el => {
      const me = el.dataset.pid === id && on; el.classList.toggle("playing", me);
      const b = el.querySelector(".pbtn,.bp"); if (b) b.innerHTML = me ? ICON_PAUSE : ICON_PLAY;
    });
  }
  audio.addEventListener("play", setIcon); audio.addEventListener("pause", setIcon); audio.addEventListener("ended", next);
  audio.addEventListener("timeupdate", () => {
    const d = audio.duration || 60, t = audio.currentTime;
    $("#pFill").style.width = (t / d * 100) + "%"; $("#pSeek").value = Math.round(t / d * 1000); $("#pTime").textContent = fmt(t) + " / " + fmt(d);
  });
  $("#pSeek").addEventListener("input", e => { if (audio.duration) audio.currentTime = e.target.value / 1000 * audio.duration; });
  $("#pPlay").onclick = toggle; $("#pNext").onclick = next; $("#pPrev").onclick = prev;
  /* One thing plays at a time (Luke 2026-12-01: "once a visitor presses an action the other action should
     automatically stop"). Every YouTube frame is made by ytFrame() with the JS API on, so a preview starting pauses
     every video, and a video starting (even from its own play button, which the page cannot see) pauses the preview
     and the other videos. "tas:media" tells music.js to step aside. */
  const YT = "https://www.youtube-nocookie.com";
  function ytFrame(id, title) {
    const f = document.createElement("iframe");
    f.src = YT + "/embed/" + id + "?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
    f.title = title || "Video"; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true; f.referrerPolicy = "strict-origin-when-cross-origin";
    f.addEventListener("load", () => { try { f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: id, channel: "widget" }), YT); } catch {} });
    return f;
  }
  function pauseFrames(except) {
    $$('iframe[src^="' + YT + '/"]').forEach(f => { if (f !== except) try { f.contentWindow.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), YT); } catch {} });
  }
  function claim(who) { window.dispatchEvent(new CustomEvent("tas:media", { detail: who })); }
  addEventListener("message", e => {
    if (e.origin !== YT || typeof e.data !== "string") return;
    let d; try { d = JSON.parse(e.data); } catch { return; }
    const st = d && (d.event === "onStateChange" ? d.info : d.info && d.info.playerState);
    const src = $$('iframe[src^="' + YT + '/"]').find(f => f.contentWindow === e.source);
    if (!src || typeof st !== "number") return;
    ytState.set(src, st);
    if (st === 1) { if (!audio.paused) audio.pause(); pauseFrames(src); claim("video"); }
    else if ((st === 0 || st === 2) && !videoPlaying()) claim("video-idle");   // the music comes back (music.js)
  });
  const ytState = new WeakMap();
  const videoPlaying = () => $$('iframe[src^="' + YT + '/"]').some(f => ytState.get(f) === 1);
  audio.addEventListener("play", () => { pauseFrames(); claim("preview"); });
  // On-site video: every [data-watch] link plays in a lightbox (youtube-nocookie) instead of leaving for YouTube.
  const VM = document.createElement("div");
  VM.className = "vmodal"; VM.hidden = true; VM.setAttribute("role", "dialog"); VM.setAttribute("aria-modal", "true"); VM.setAttribute("aria-label", "Video");
  VM.innerHTML = '<div class="vm-box"><div class="vm-head"><span class="vm-title"></span><span class="vm-acts"><button class="vm-share" type="button" aria-label="Share this video">' + ICON_SHARE + ' Share</button><button class="vm-x" aria-label="Close video">×</button></span></div><div class="vm-frame"></div></div>';
  document.body.appendChild(VM);
  let vmBack = null;
  let vmCur = null;
  function openVideo(id, title) {
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) return false;
    vmCur = { id, title };
    if (!audio.paused) audio.pause(); pauseFrames(); claim("video");
    vmBack = document.activeElement;
    VM.querySelector(".vm-title").textContent = title || "";
    VM.querySelector(".vm-frame").replaceChildren(ytFrame(id, title));
    VM.hidden = false; document.documentElement.classList.add("vm-open");
    VM.querySelector(".vm-x").focus();
    return true;
  }
  function closeVideo() {
    if (VM.hidden) return;
    VM.querySelector(".vm-frame").replaceChildren(); VM.hidden = true; document.documentElement.classList.remove("vm-open");
    if (!videoPlaying()) claim("video-idle");
    if (vmBack && vmBack.focus) vmBack.focus();
  }
  document.addEventListener("click", e => {
    const a = e.target.closest("[data-watch]");
    if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey && openVideo(a.dataset.watch, a.dataset.title)) e.preventDefault();
  });
  VM.addEventListener("click", e => {
    if (e.target.closest(".vm-share") && vmCur) {  // share the song's own page when it has one, else its home link, else the video
      const sg = CAT && CAT.songs.find(x => x.yt === vmCur.id), bt = !sg && CAT && CAT.beats.find(x => x.yt === vmCur.id);
      return sg ? share("song", sg) : bt ? share("beat", bt) : share("video", vmCur);
    }
    if (e.target === VM || e.target.closest(".vm-x")) closeVideo();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeVideo(); });
  document.addEventListener("keydown", e => { if (e.code === "Space" && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName) && cur()) { e.preventDefault(); toggle(); } if (e.key === "Escape") closeDrawer(); });
  // visualiser + hero swell
  const vz = $("#pViz"), vctx = vz.getContext("2d");
  (function viz() {
    requestAnimationFrame(viz);
    let level = 0;
    vctx.clearRect(0, 0, vz.width, vz.height);
    if (P.an && !audio.paused) {
      P.an.getByteFrequencyData(P.data);
      const n = 20, bw = vz.width / n;
      const g = vctx.createLinearGradient(0, 0, vz.width, 0); g.addColorStop(0, "#2f6bff"); g.addColorStop(.5, "#18c8c4"); g.addColorStop(1, "#6be38a"); vctx.fillStyle = g;
      for (let i = 0; i < n; i++) { const v = P.data[i + 1] / 255; level += v; const h = Math.max(2, v * vz.height); vctx.fillRect(i * bw + 1, vz.height - h, bw - 2, h); }
      level /= n;
    } else if (TOUCH && !audio.paused && !document.hidden) {
      const n = 20, bw = vz.width / n, t = performance.now() / 1000;
      const g = vctx.createLinearGradient(0, 0, vz.width, 0); g.addColorStop(0, "#2f6bff"); g.addColorStop(.5, "#18c8c4"); g.addColorStop(1, "#6be38a"); vctx.fillStyle = g;
      for (let i = 0; i < n; i++) { const v = .35 + .3 * Math.sin(t * (3 + i % 5) + i * 1.7) * Math.sin(t * 1.3 + i); const h = Math.max(2, v * vz.height); vctx.fillRect(i * bw + 1, vz.height - h, bw - 2, h); }
      level = .3;
    }
    window.__level = level;
  })();

  /* ---------------- cart ---------------- */
  let cart = store.get("tas_cart", []);
  function priceOf(it) {
    if (it.kind === "album") return it.price;
    if (it.kind === "beat") return STORE.prices.beat_lease;
    return STORE.prices.single;
  }
  function addToCart(it) {
    const item = { id: it.id, title: it.title, kind: it.kind || (it.id?.startsWith("b-") ? "beat" : "single"), art: art(it) };
    item.price = it.price != null ? it.price : priceOf(item);
    // Stripe Payment Link for this product type; the item id rides along as client_reference_id
    let key = item.kind === "album" ? ((CAT.albums.find(a => a.id === item.id) || {}).kind === "instrumental" ? "instrumental" : "album")
      : item.kind === "beat" ? "beat-" + ((item.id.match(/-(mp3|wav|stems)$/) || [])[1] || "mp3") : "single";
    const link = STORE.links[item.id] || STORE.links[key];
    if (link) {
      const u = new URL(link); u.searchParams.set("client_reference_id", String(item.id).replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 200));
      toast("Opening secure checkout…");
      window.open(u.toString(), "_blank", "noopener");
      return;
    }
    if (cart.some(c => c.id === item.id)) { toast("Already in your cart"); openCart(); return; }
    cart.push(item); store.set("tas_cart", cart); renderCartCount(); toast("Added: " + item.title);
    gsap?.fromTo("#cartBtn", { scale: 1.25 }, { scale: 1, duration: .6, ease: "elastic.out(1,.4)" });
  }
  function renderCartCount() { $("#cartCount").textContent = cart.length; }
  function openCart() {
    const total = cart.reduce((s, c) => s + c.price, 0);
    openDrawer(`<p class="kicker">Your cart</p><h2 class="d-title">Cart</h2>
      ${cart.length ? cart.map((c, i) => `<div class="cart-item"><div class="ci" style="background-image:url('${esc(c.art)}')"></div><div><b>${esc(c.title)}</b><br><small>${c.kind === "album" ? "Album · instant download" : c.kind === "beat" ? "Beat lease · tagged free, untagged on purchase" : "Single · instant download"}</small></div><div style="text-align:right">${money(c.price)}<br><button data-rm="${i}">Remove</button></div></div>`).join("")
        : `<p class="d-sub" style="margin:24px 0">Your cart is empty. Find something you love in the catalogue.</p>`}
      ${cart.length ? `<div class="cart-total"><span>Total</span><b>${money(total)}</b></div><button class="btn btn-primary" id="checkout" style="width:100%;justify-content:center">Checkout</button>` : ""}
      <p class="note">Every purchase supports independent music from Threadia Ai Studios. Questions about licensing or exclusive beat rights? <a class="link" href="mailto:admin@threadiaai.com?subject=Threadia%20Ai%20Studios%20licensing">Email the studio</a>.</p>`);
    $$("[data-rm]").forEach(b => b.onclick = () => { cart.splice(+b.dataset.rm, 1); store.set("tas_cart", cart); renderCartCount(); openCart(); });
    const co = $("#checkout"); if (co) co.onclick = () => {
      if (STORE.checkout) { const u = new URL(STORE.checkout); u.searchParams.set("items", cart.map(c => c.id).join(",")); location.href = u; return; }
      $(".note").innerHTML = "<b>Checkout opens very soon.</b> Your cart is saved on this device. Until then, every song streams free on YouTube, and you can reserve an album or license a beat by email: <a class='link' href='mailto:admin@threadiaai.com?subject=Order%3A%20" + encodeURIComponent(cart.map(c => c.title).join(", ")) + "'>send this order</a>.";
    };
  }
  $("#cartBtn").onclick = openCart;

  /* ---------------- drawer ---------------- */
  function openDrawer(html) {
    $("#drawerBody").innerHTML = html; const d = $("#drawer"), s = $("#scrim");
    s.hidden = false; requestAnimationFrame(() => { s.classList.add("on"); d.classList.add("on"); }); d.setAttribute("aria-hidden", "false");
    lenis?.stop(); setTimeout(() => $("#drawerX").focus(), 50);
  }
  function closeDrawer() {
    const d = $("#drawer"), s = $("#scrim"); if (!d.classList.contains("on")) return;
    d.classList.remove("on"); s.classList.remove("on"); d.setAttribute("aria-hidden", "true"); setTimeout(() => s.hidden = true, 400); lenis?.start();
  }
  $("#drawerX").onclick = closeDrawer; $("#scrim").onclick = closeDrawer;

  /* ---------------- albums ---------------- */
  const albumQueue = a => a.tracks.map(t => ({ id: a.id + "-" + t.n, title: t.title, preview: t.preview, yt: t.yt, sub: a.title, art: a.cover, cover: a.cover, buy: a.status === "In progress" ? (CAT.songs.find(x => x.id === t.id) || { ...a, kind: "album", art: a.cover }) : { ...a, kind: "album", art: a.cover } }));
  function openAlbum(a) {
    openDrawer(`<p class="kicker">${esc(a.kind === "studio" ? "Vocal album" : "Instrumental series")} · ${esc(a.genre)}</p>
      <h2 class="d-title">${esc(a.title)}</h2><p class="d-sub">Agent Threads · ${a.track_count} tracks · ${esc(a.status)}</p>
      <div class="d-cover" style="background-image:url('${esc(a.cover)}')"></div>
      <p class="d-sub">${esc(a.about)}</p>
      ${a.status === "In progress" ? `<div class="d-buy"><div><small class="mutedish">Album in progress, new songs added as they land</small><div class="pr" style="font-size:1rem">Get each song as a single</div></div><div class="d-btns">${shareBtn("dShare", "Share " + a.title)}</div></div>` : `<div class="d-buy"><div><small class="mutedish">Instant download after purchase</small><div class="pr">${money(a.price)}</div></div><div class="d-btns">${shareBtn("dShare", "Share " + a.title)}<button class="btn btn-primary" id="dBuy">Buy album</button></div></div>`}
      <button class="btn btn-ghost" id="dPlay" style="margin-bottom:12px">${ICON_PLAY} Play all previews</button>
      <ol class="tracklist">${a.tracks.map((t, i) => `<li data-i="${i}" data-pid="${esc(a.id + "-" + t.n)}"><span class="n">${String(t.n).padStart(2, "0")}</span><span class="t">${esc(t.title)}</span><span class="d">${(CAT.songs.find(x => x.id === t.id) || {}).page ? `<a class="link lyr" href="${esc(CAT.songs.find(x => x.id === t.id).page)}">Lyrics</a>` : (t.preview ? "1:00" : "")}</span></li>`).join("")}</ol>`);
    const q = albumQueue(a);
    if ($("#dBuy")) $("#dBuy").onclick = () => addToCart({ ...a, kind: "album", art: a.cover });
    $("#dShare").onclick = () => share("album", a);
    $("#dPlay").onclick = () => playQueue(q, 0);
    $$("#drawerBody .tracklist li").forEach(li => li.onclick = () => playQueue(q, +li.dataset.i));
    $$("#drawerBody .tracklist a.lyr").forEach(l => l.onclick = e => e.stopPropagation());   // inline onclick is blocked by our CSP
    markPlaying();
  }
  function renderAlbums(kind = "all") {
    const list = CAT.albums.filter(a => kind === "all" || a.kind === kind);
    $("#albumGrid").innerHTML = list.map(a => `<article class="album reveal-card" data-id="${esc(a.id)}" tabindex="0" aria-label="${esc(a.title)}">
      <div class="cov" style="background-image:url('${esc(a.cover)}')"><span class="tag">${a.kind === "studio" ? esc(a.status) : "Instrumental"}</span>
      <button class="play-fab" aria-label="Play ${esc(a.title)}">${ICON_PLAY}</button></div>
      <div class="meta"><h3>${esc(a.title)}</h3><div class="sub"><span>${esc(a.genre)} · ${a.track_count} tracks</span><span class="price">${money(a.price)}</span></div></div></article>`).join("");
    $$("#albumGrid .album").forEach(el => {
      const a = CAT.albums.find(x => x.id === el.dataset.id);
      el.onclick = e => { if (e.target.closest(".play-fab")) { e.stopPropagation(); playQueue(albumQueue(a)); } else openAlbum(a); };
      el.onkeydown = e => { if (e.key === "Enter") openAlbum(a); };
    });
    animateIn("#albumGrid .album");
  }
  $$("#albumTabs .chip").forEach(b => b.onclick = () => { $$("#albumTabs .chip").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); }); renderAlbums(b.dataset.k); });

  /* ---------------- spotlight ---------------- */
  function renderSpotlight() {
    const a = CAT.albums.find(x => x.id === "heart-on-pause") || CAT.albums[0];
    $("#spotArt").style.backgroundImage = `url("${a.wide || a.cover}")`;
    $("#spotTitle").textContent = a.title; $("#spotAbout").textContent = a.about;
    const q = albumQueue(a);
    $("#spotTracks").innerHTML = a.tracks.map((t, i) => `<li data-i="${i}" data-pid="${esc(a.id + "-" + t.n)}"><span class="n">${String(t.n).padStart(2, "0")}</span><span class="t">${esc(t.title)}</span><span class="d">1:00</span></li>`).join("");
    $$("#spotTracks li").forEach(li => li.onclick = () => playQueue(q, +li.dataset.i));
    $("#spotPlay").onclick = () => playQueue(q, 0);
    $("#spotBuy").textContent = "Buy album · " + money(a.price);
    $("#spotBuy").onclick = () => addToCart({ ...a, kind: "album", art: a.cover });
  }

  /* ---------------- catalogue ---------------- */
  const S = { fam: "All", q: "", sort: "new", shown: 24 };
  const songQ = s => ({ ...s, sub: s.genre, kind: "single" });
  function filtered() {
    const q = S.q.trim().toLowerCase();
    let list = CAT.songs.filter(s => (S.fam === "All" || s.family === S.fam) && (!q || (s.title + " " + s.genre + " " + s.family + (s.feat ? " t.iq teek" : "")).toLowerCase().includes(q)));
    const by = { new: (a, b) => b.date.localeCompare(a.date), old: (a, b) => a.date.localeCompare(b.date), pop: (a, b) => b.views - a.views, az: (a, b) => a.title.localeCompare(b.title) }[S.sort];
    return list.sort(by);
  }
  function renderSongs() {
    const list = filtered(), vis = list.slice(0, S.shown);
    $("#songGrid").innerHTML = vis.length ? vis.map(s => `<article class="song" data-pid="${esc(s.id)}">
      <div class="th" style="background-image:url('${esc(thumb(s))}')" data-play="${esc(s.id)}" role="button" tabindex="0" aria-label="Play preview of ${esc(s.title)}">
        <span class="pbtn">${ICON_PLAY}</span><span class="yr">${new Date(s.date + "T12:00:00").toLocaleDateString("en-US", { month: "short", year: "numeric" })}</span></div>
      <div class="body"><h3>${s.page ? `<a class="song-link" href="${esc(s.page)}">${esc(s.title)}</a>` : esc(s.title)}</h3><p class="g">${esc(s.genre)}${s.feat ? " · feat. T.IQ" : ""}</p>
      <div class="acts"><a class="mini" href="https://www.youtube.com/watch?v=${esc(s.yt)}" data-watch="${esc(s.yt)}" data-title="${esc(s.title)}" target="_blank" rel="noopener">Watch</a><button class="mini share-mini" data-share-song="${esc(s.id)}" aria-label="Share ${esc(s.title)}">${ICON_SHARE}</button><button class="mini buy" data-buy="${esc(s.id)}" title="High quality MP3">${money(STORE.prices.single)} · ${s.format || "MP3"}</button></div></div></article>`).join("")
      : `<p class="empty">No songs match that search yet.</p>`;
    $("#moreBtn").style.display = list.length > S.shown ? "" : "none";
    $("#moreBtn").textContent = `Show more (${list.length - S.shown} left)`;
    $$("#songGrid [data-play]").forEach(el => {
      const go = () => { const id = el.dataset.play; if (cur()?.id === id) { toggle(); return; } const l = filtered().map(songQ); playQueue(l, l.findIndex(x => x.id === id)); };
      el.onclick = go; el.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
    });
    $$("#songGrid [data-buy]").forEach(b => b.onclick = () => addToCart(songQ(CAT.songs.find(s => s.id === b.dataset.buy))));
    $$("#songGrid [data-share-song]").forEach(b => b.onclick = e => { e.stopPropagation(); share("song", CAT.songs.find(s => s.id === b.dataset.shareSong)); });
    markPlaying(); animateIn("#songGrid .song");
  }
  function renderFamilies() {
    const fams = ["All", ...[...new Set(CAT.songs.map(s => s.family))].sort((a, b) => CAT.songs.filter(s => s.family === b).length - CAT.songs.filter(s => s.family === a).length)];
    $("#famChips").innerHTML = fams.map(f => `<button class="chip ${f === S.fam ? "on" : ""}" data-f="${esc(f)}">${esc(f)}${f !== "All" ? ` <span class="mutedish">${CAT.songs.filter(s => s.family === f).length}</span>` : ""}</button>`).join("");
    $$("#famChips .chip").forEach(b => b.onclick = () => { S.fam = b.dataset.f; S.shown = 24; renderFamilies(); renderSongs(); });
  }
  let qT; $("#q").addEventListener("input", e => { clearTimeout(qT); qT = setTimeout(() => { S.q = e.target.value; S.shown = 24; renderSongs(); }, 120); });
  $("#sort").onchange = e => { S.sort = e.target.value; renderSongs(); };
  $("#moreBtn").onclick = () => { S.shown += 24; renderSongs(); };
  const allSongsQueue = () => [...CAT.songs].sort((a, b) => b.views - a.views).map(songQ);

  /* ---------------- beats ---------------- */
  let beatsAll = false;
  const beatQ = b => ({ ...b, sub: `${b.style} type beat · ${b.bpm} BPM`, kind: "beat" });
  function renderBeats() {
    const list = [...CAT.beats].sort((a, b) => b.date.localeCompare(a.date)), vis = beatsAll ? list : list.slice(0, 10);
    $("#beatRows").innerHTML = vis.map(b => `<div class="beat-row" role="row" data-pid="${esc(b.id)}">
      <button class="bp" data-bplay="${esc(b.id)}" aria-label="Play ${esc(b.title)}">${ICON_PLAY}</button>
      <span class="bt"><i class="bth" style="background-image:url('${esc(thumb(b))}')"></i>${esc(b.title)}</span><span class="bs hide-sm">${esc(b.style)}</span><span class="mono">${b.bpm}</span><span class="mono hide-sm">${esc(b.key)}</span>
      <span class="bacts">${b.yt ? `<a class="mini hide-sm" href="https://www.youtube.com/watch?v=${esc(b.yt)}" data-watch="${esc(b.yt)}" data-title="${esc(b.title)}" target="_blank" rel="noopener">Free</a>` : ""}<button class="mini share-mini" data-share-beat="${esc(b.id)}" aria-label="Share ${esc(b.title)}">${ICON_SHARE}</button><button class="mini buy" data-blease="${esc(b.id)}">License · from ${money(STORE.prices.beat_lease)}</button></span></div>`).join("");
    $("#beatMore").style.display = list.length > 10 ? "" : "none"; $("#beatMore").textContent = beatsAll ? "Show fewer" : `Show all ${list.length} beats`;
    $$("[data-bplay]").forEach(el => el.onclick = () => { const id = el.dataset.bplay; if (cur()?.id === id) { toggle(); return; } const l = list.map(beatQ); playQueue(l, l.findIndex(x => x.id === id)); });
    $$("[data-blease]").forEach(el => el.onclick = () => openBeat(CAT.beats.find(b => b.id === el.dataset.blease)));
    $$("[data-share-beat]").forEach(el => el.onclick = e => { e.stopPropagation(); share("beat", CAT.beats.find(b => b.id === el.dataset.shareBeat)); });
    markPlaying();
  }
  $("#beatMore").onclick = () => { beatsAll = !beatsAll; renderBeats(); };
  let LIC = null;
  async function openLicense(focus, fromBeat) {
    if (!LIC) { try { LIC = await (await fetch("data/license.json")).json(); } catch { toast("License terms could not load"); return; } }
    const tiers = STORE.beat_tiers || [];
    const order = focus ? [tiers.find(t => t.key === focus), ...tiers.filter(t => t.key !== focus)].filter(Boolean) : tiers;
    openDrawer(`${fromBeat ? `<button class="mini" id="licBack">← Back to ${esc(fromBeat.title)}</button>` : ""}
      <p class="kicker" style="margin-top:18px">Licensing</p><h2 class="d-title">${esc(LIC.title)}</h2>
      <p class="d-sub" style="margin-top:14px">${esc(LIC.intro)}</p>
      <h3 class="lic-h">License tiers</h3>
      ${order.map(t => `<div class="lic-tier ${t.key === focus ? "on" : ""}"><b>${esc(t.name)}${t.price != null ? ` · ${money(t.price)}` : " · On request"}</b>
        <ul>${(LIC.tiers[t.key] || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}
      <h3 class="lic-h">Terms that apply to every license</h3>
      <ol class="lic-terms">${LIC.general.map(([h, x]) => `<li><b>${esc(h)}.</b> ${esc(x)}</li>`).join("")}</ol>
      <p class="note">${esc(LIC.footer)} <a class="link" href="terms/#beats">Read the full Terms of Sale and Licensing</a>.</p>`);
    const bk = $("#licBack"); if (bk) bk.onclick = () => openBeat(fromBeat);
  }
  $("#licenseInfo").onclick = () => openLicense(null);
  function openBeat(b) {
    const tiers = (STORE.beat_tiers || [{ key: "mp3", name: "Lease", price: STORE.prices.beat_lease, terms: "" }])
      .filter(t => t.key !== "stems" || !(STORE.no_stems || []).includes(b.id));   // no stems on file, so never sell them
    openDrawer(`<p class="kicker">${esc(b.style)} type beat · ${b.bpm} BPM ${esc(b.key)}</p>
      <h2 class="d-title">${esc(b.title)}</h2><p class="d-sub">Produced by Grey Beard</p>
      <div class="d-cover" style="aspect-ratio:16/9;background-image:url('${esc(art(b))}')"></div>
      <div class="d-btns" style="margin-bottom:8px"><button class="btn btn-ghost" id="bPlay">${ICON_PLAY} Play preview</button>${shareBtn("bShare", "Share " + b.title)}</div>
      <div class="tiers">${tiers.map(t => `<div class="tier">
        <div><b>${esc(t.name)} <button class="info" data-info="${esc(t.key)}" aria-label="License terms for ${esc(t.name)}">i</button></b><p>${esc(t.terms)}</p></div>
        ${t.price == null ? `<a class="btn btn-ghost" href="mailto:admin@threadiaai.com?subject=${encodeURIComponent("Exclusive rights: " + b.title)}">Ask</a>`
          : `<button class="btn btn-primary" data-tier="${esc(t.key)}">${money(t.price)}</button>`}</div>`).join("")}</div>
      <p class="note">Secure checkout by Stripe. Download your files and your license instantly, no account needed. ${b.yt ? `The tagged version is free for non profit use with credit: <a class="link" href="https://www.youtube.com/watch?v=${esc(b.yt)}" data-watch="${esc(b.yt)}" data-title="${esc(b.title)}" target="_blank" rel="noopener">watch it here</a>.` : "Hit play above to hear the tagged preview."}</p>`);
    $("#bPlay").onclick = () => playQueue([beatQ(b)], 0);
    $("#bShare").onclick = () => share("beat", b);
    $$("#drawerBody [data-info]").forEach(el => el.onclick = () => openLicense(el.dataset.info, b));
    $$("#drawerBody [data-tier]").forEach(el => el.onclick = () => {
      const t = tiers.find(x => x.key === el.dataset.tier);
      addToCart({ id: b.id + "-" + t.key, title: `${b.title} (${t.name})`, kind: "beat", art: art(b), price: t.price });
    });
  }

  /* ---------------- news ---------------- */
  function renderNews() {
    const d = s => new Date(s + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    $("#newsUpdated").textContent = "Updated " + d(NEWS.updated) + ".";
    $("#newsGrid").innerHTML = NEWS.items.map(n => `<article class="news-card"><div class="news-top"><b>${esc(n.tag)}</b><span>${d(n.date)}</span></div>
      <h3>${esc(n.title)}</h3><p>${esc(n.summary)}</p><p class="news-take">${esc(n.take)}</p>
      <div class="news-acts"><a class="news-src" href="${esc(safeUrl(n.url))}" target="_blank" rel="noopener nofollow">Read at ${esc(n.source)} →</a>
      <button class="discuss" data-discuss="${esc(n.title)}"><i></i>Discuss</button><button class="mini share-mini" data-share-news="${esc(n.title)}" aria-label="Share this story">${ICON_SHARE} Share</button></div></article>`).join("");
    $$("#newsGrid [data-share-news]").forEach(b => b.onclick = () => share("news", NEWS.items.find(x => x.title === b.dataset.shareNews)));
    $$("#newsGrid [data-discuss]").forEach(b => b.onclick = () => openNews(NEWS.items.find(x => x.title === b.dataset.discuss)));
    animateIn("#newsGrid .news-card");
  }
  function openNews(n) {
    {
      openDrawer(`<p class="kicker">${esc(n.tag)} · Discuss</p><h2 class="d-title" style="font-size:34px">${esc(n.title)}</h2>
        <p class="d-sub" style="margin-top:12px">${esc(n.summary)}</p><p class="news-take" style="margin-top:14px">${esc(n.take)}</p>
        <a class="link small" href="${esc(safeUrl(n.url))}" target="_blank" rel="noopener nofollow">Read at ${esc(n.source)}</a><div id="newsWeave"></div>`);
      if (window.TASComments) TASComments.mount($("#newsWeave"), TASComments.slugFor(n.title), { base: "", title: "What do you think?" });
      const sb = document.createElement("div"); sb.className = "row"; sb.innerHTML = shareBtn("nShare", "Share this story"); $("#newsWeave").before(sb);
      $("#nShare").onclick = () => share("news", n);
    }
  }

  /* ---------------- Pulling Threads column ---------------- */
  function renderColumn(cols) {
    const all = (cols && cols.items) || [];
    renderColGrid("#colGrid", all.filter(a => (a.column || "threads") !== "loom"), "column");
    renderColGrid("#loomGrid", all.filter(a => a.column === "loom"), "loom");
  }
  function renderColGrid(sel, items, key) {
    const box = $(sel); if (!box) return;
    const d = s => new Date(s + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    box.innerHTML = items.length ? items.map((a, i) => `<div class="col-wrap ${i === 0 ? "lead" : ""}"><button class="mini share-mini col-share" data-share-i="${i}" aria-label="Share ${esc(a.title)}">${ICON_SHARE} Share</button><a class="col-card ${i === 0 ? "lead" : ""}" href="${esc(a.url)}">
      <div class="col-top"><b>Issue ${String(a.issue).padStart(2, "0")}</b><span>${d(a.date)} · ${a.mins} min read</span></div>
      <h3>${esc(a.title)}</h3><p>${esc(a.dek)}</p>
      <div class="col-by"><img src="assets/img/at.jpg" alt="" width="32" height="32"><span>By A.T.</span><span class="col-go">Read the column →</span></div></a></div>`).join("")
      : `<p class="empty">The first column drops soon.</p>`;
    $$(sel + " [data-share-i]").forEach(b => b.onclick = () => share("column", items[+b.dataset.shareI]));
    animateIn(sel + " .col-card");
  }

  /* ---------------- motion ---------------- */
  let lenis = null;
  function animateIn(sel) {
    if (reduced || !window.gsap) return;
    gsap.fromTo(sel, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: "power3.out", stagger: .04, scrollTrigger: { trigger: $(sel)?.parentElement, start: "top 85%", once: true } });
  }
  function splitChars(el) {
    const txt = el.textContent; el.textContent = "";
    [...txt].forEach(ch => { const s = document.createElement("span"); s.className = "ch"; s.textContent = ch === " " ? " " : ch; el.appendChild(s); });
  }
  function motion() {
    if (!window.gsap || reduced) { $$(".reveal").forEach(e => { e.style.opacity = 1; e.style.transform = "none"; }); countUp(true); return; }
    gsap.registerPlugin(ScrollTrigger);
    // Phones resize the viewport whenever the address bar slides; refreshing every trigger on that made the page jump
    // under the thumb. Ignore those height only resizes, and never take over touch scrolling.
    ScrollTrigger.config({ ignoreMobileResize: true });
    if (window.Lenis && !TOUCH) {
      lenis = new Lenis({ lerp: .1, smoothWheel: true });
      lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
      $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => { const t = $(a.getAttribute("href")); if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -80 }); $("#menuBtn").setAttribute("aria-expanded", "false"); $(".links").classList.remove("open"); } }));
    }
    $$(".hero-title .split:not(.grad)").forEach(splitChars);
    const tl = gsap.timeline({ delay: .15 });
    tl.from(".hero-title .ch", { yPercent: 115, rotate: 6, duration: 1.1, ease: "expo.out", stagger: .028 })
      .from(".hero-title .grad", { yPercent: 110, duration: 1.2, ease: "expo.out" }, "-=.75")
      .to(".hero .reveal", { opacity: 1, y: 0, duration: 1, ease: "power3.out", stagger: .08 }, "-=.8")
      .add(() => countUp(), "-=.6");
    $$(".section .display").forEach(h => gsap.from(h, { y: 60, opacity: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 88%", once: true } }));
    $$(".section .lede, .section .kicker").forEach(h => gsap.from(h, { y: 24, opacity: 0, duration: .9, ease: "power3.out", scrollTrigger: { trigger: h, start: "top 90%", once: true } }));
    if (!TOUCH) gsap.to("#threads", { yPercent: 18, opacity: .35, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.from(".spot-art", { scale: .86, rotate: -4, opacity: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: "#spotlight", start: "top 75%", once: true } });
    gsap.from(".studio-visual", { scale: .8, opacity: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: "#studio", start: "top 75%", once: true } });
    gsap.from(".founder, .duo .card, .pillars li", { y: 40, opacity: 0, duration: 1, ease: "power3.out", stagger: .1, scrollTrigger: { trigger: "#founders", start: "top 80%", once: true } });
    // nav hide on scroll down
    let last = 0; ScrollTrigger.create({ onUpdate: s => { const y = s.scroll(); $("#nav").classList.toggle("hide", y > 400 && y > last); last = y; } });
    // active link
    $$('.links a[href^="#"]').forEach(a => { const sec = $(a.getAttribute("href")); if (sec) ScrollTrigger.create({ trigger: sec, start: "top 50%", end: "bottom 50%", onToggle: s => a.classList.toggle("active", s.isActive) }); });
  }
  function countUp(instant) {
    const genres = new Set(CAT.songs.map(s => s.genre.toLowerCase().replace(/ (remix|version|ballad)$/, ""))).size;
    const vals = { songs: CAT.songs.length, albums: CAT.albums.length, beats: CAT.beats.length, genres };
    $$("[data-count]").forEach(el => {
      const v = vals[el.dataset.count];
      if (instant || !window.gsap) { el.textContent = v; return; }
      const o = { n: 0 }; gsap.to(o, { n: v, duration: 1.6, ease: "power2.out", onUpdate: () => el.textContent = Math.round(o.n) });
    });
  }
  // tilt + cursor
  function tilt() {
    if (matchMedia("(hover:none)").matches || reduced) return;
    $$(".tilt").forEach(el => {
      el.addEventListener("pointermove", e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.transform = `perspective(900px) rotateY(${(x - .5) * 10}deg) rotateX(${(.5 - y) * 10}deg)`; el.style.setProperty("--mx", x * 100 + "%"); el.style.setProperty("--my", y * 100 + "%"); });
      el.addEventListener("pointerleave", () => el.style.transform = "");
    });
    const cu = $(".cursor"); let cx = 0, cy = 0, tx = 0, ty = 0;
    addEventListener("pointermove", e => { tx = e.clientX; ty = e.clientY; cu.classList.add("on"); const h = e.target.closest(".album,.song .th,.spot-art"); cu.classList.toggle("big", !!h); }, { passive: true });
    (function loop() { cx += (tx - cx) * .18; cy += (ty - cy) * .18; cu.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); })();
    // magnetic buttons
    $$(".btn").forEach(b => { b.addEventListener("pointermove", e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .15}px,${(e.clientY - r.top - r.height / 2) * .25}px)`; }); b.addEventListener("pointerleave", () => b.style.transform = ""); });
  }
  // mobile menu
  $("#menuBtn").onclick = () => { const o = $(".links").classList.toggle("open"); $("#menuBtn").setAttribute("aria-expanded", o); };

  /* ---------------- today: song of the day + beat of the day ----------------
     One song a day, songs only (beats get their own daily pick). Day one (Nov 27 2026) is the newest release, then each
     day steps one further back through the catalogue and loops. A song released after day one jumps the queue on its
     release day and the next. Preview any day with ?day=YYYY-MM-DD. */
  const DAY = 864e5, EPOCH = Date.UTC(2026, 10, 27) / DAY;
  const dayOf = iso => Math.floor(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / DAY);
  function todayNum() {
    const m = location.search.match(/[?&]day=(\d{4}-\d{2}-\d{2})/); if (m) return dayOf(m[1]);
    const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
  }
  function pickOfDay(list, n) {
    const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date));
    const fresh = sorted.filter(x => dayOf(x.date) > EPOCH && dayOf(x.date) <= n && dayOf(x.date) >= n - 1);
    if (fresh.length) return fresh[0];
    const base = sorted.filter(x => dayOf(x.date) <= EPOCH); if (!base.length) return sorted[0];
    return base[(((n - EPOCH) % base.length) + base.length) % base.length];
  }
  const byline = s => s.artist || ("Agent Threads" + (s.feat ? ' feat. T.IQ (pronounced "Teek")' : ""));
  const longDate = n => new Date(n * DAY).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
  function renderToday() {
    if (!$("#sotd")) return;
    const n = todayNum(), s = pickOfDay(CAT.songs, n), nx = pickOfDay(CAT.songs, n + 1);
    $("#sotdDate").textContent = longDate(n); $("#sotdDate").dateTime = new Date(n * DAY).toISOString().slice(0, 10);
    $("#sotdTitle").textContent = s.title;
    $("#sotdBy").innerHTML = `${esc(byline(s))} <span class="dotsep">·</span> ${esc(s.genre)} <span class="dotsep">·</span> ${new Date(s.date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
    const poster = s.yt ? (s.thumb || art(s)) : art(s);
    $("#sotdMedia").innerHTML = `<button class="sotd-poster" style="background-image:url('${esc(poster)}')" aria-label="${s.yt ? "Watch the music video for " : "Play "}${esc(s.title)}">
      <span class="sotd-glow"></span><span class="sotd-pbtn">${ICON_PLAY}</span><span class="sotd-label">${s.yt ? "Watch the music video" : "Play the song"}</span></button>`;
    $("#sotdMedia .sotd-poster").onclick = () => {
      if (!s.yt) { playQueue([songQ(s)], 0); return; }
      if (!audio.paused) audio.pause(); pauseFrames(); claim("video");
      $("#sotdMedia").replaceChildren(ytFrame(s.yt, s.title));
    };
    $("#sotdActs").innerHTML = `${s.preview ? `<button class="btn btn-ghost" id="sotdPrev">${ICON_PLAY} 1 min preview</button>` : ""}
      ${s.nosale ? "" : `<button class="btn btn-primary" id="sotdBuy">Buy · ${money(STORE.prices.single)}</button>`}
      ${shareBtn("sotdShare", "Share " + s.title)}
      ${s.page ? `<a class="btn btn-ghost" href="${esc(s.page)}">Story and lyrics</a>` : ""}`;
    if ($("#sotdPrev")) $("#sotdPrev").onclick = () => playQueue([songQ(s)], 0);
    if ($("#sotdBuy")) $("#sotdBuy").onclick = () => addToCart(songQ(s));
    $("#sotdShare").onclick = () => share("song", s);
    $("#sotdNext").innerHTML = nx && nx.id !== s.id ? `Tomorrow: <strong>${esc(nx.title)}</strong>` : "";

    const b = pickOfDay(CAT.beats, n); if (!b) { $("#botd").hidden = true; return; }
    $("#botdArt").style.backgroundImage = `url('${esc(art(b))}')`; $("#botdArt").dataset.pid = b.id;
    $("#botdTitle").textContent = b.title;
    $("#botdMeta").innerHTML = `${esc(b.style)} <span class="dotsep">·</span> <span class="mono">${b.bpm} BPM</span> <span class="dotsep">·</span> <span class="mono">${esc(b.key)}</span> <span class="dotsep">·</span> prod. Grey Beard`;
    $("#botdPlay").innerHTML = ICON_PLAY;
    $("#botdPlay").onclick = () => { if (cur()?.id === b.id) { toggle(); return; } playQueue([beatQ(b)], 0); };
    $("#botdActs").innerHTML = `<button class="btn btn-primary" id="botdLic">License · from ${money(STORE.prices.beat_lease)}</button>
      ${b.yt ? `<a class="btn btn-ghost" href="https://www.youtube.com/watch?v=${esc(b.yt)}" data-watch="${esc(b.yt)}" data-title="${esc(b.title)}" target="_blank" rel="noopener">Watch</a>` : ""}${shareBtn("botdShare", "Share " + b.title)}`;
    $("#botdLic").onclick = () => openBeat(b);
    $("#botdShare").onclick = () => share("beat", b);
  }

  /* ---------------- song drawer and deep links ---------------- */
  function openSong(sg) {
    const q = songQ(sg);
    openDrawer(`<p class="kicker">Single · ${esc(sg.genre)}</p><h2 class="d-title">${esc(sg.title)}</h2>
      <p class="d-sub">Agent Threads${sg.feat ? " feat. T.IQ" : ""}</p>
      <div class="d-cover" style="aspect-ratio:16/9;background-image:url('${esc(art(sg))}')"></div>
      <div class="d-btns" style="margin-bottom:12px"><button class="btn btn-ghost" id="sPlay">${ICON_PLAY} Play preview</button>
        <a class="btn btn-ghost" href="https://www.youtube.com/watch?v=${esc(sg.yt)}" data-watch="${esc(sg.yt)}" data-title="${esc(sg.title)}" target="_blank" rel="noopener">Watch</a></div>
      <div class="d-buy"><div><small class="mutedish">Instant download after purchase · ${esc(sg.format || "MP3")}</small><div class="pr">${money(STORE.prices.single)}</div></div><div class="d-btns">${shareBtn("sShare", "Share " + sg.title)}<button class="btn btn-primary" id="sBuy">Buy single</button></div></div>
      ${sg.page ? `<a class="link" href="${esc(sg.page)}">The story and the lyrics →</a>` : ""}`);
    $("#sPlay").onclick = () => playQueue([q], 0);
    $("#sBuy").onclick = () => addToCart(q);
    $("#sShare").onclick = () => share("song", sg);
  }
  function openDeepLink() {
    const nm = location.hash.match(/^#news=([a-z0-9-]{1,90})$/);
    if (nm && NEWS) { const n = NEWS.items.find(x => slugOf(x.title) === nm[1]); if (n) { openNews(n); return; } }
    const m = location.hash.match(/^#(album|song|beat)=([A-Za-z0-9_-]{1,120})$/); if (!m || !CAT) return;
    const id = decodeURIComponent(m[2]);
    if (m[1] === "album") { const a = CAT.albums.find(x => x.id === id); if (a) openAlbum(a); }
    else if (m[1] === "song") { const sg = CAT.songs.find(x => x.id === id); if (sg) openSong(sg); }
    else { const b = CAT.beats.find(x => x.id === id); if (b) openBeat(b); }
  }

  // A shared section link (like /#pulse) lands correctly at first, then the catalogue, albums and beats above it render
  // and push the section down, so phones ended up in the catalogue. Keep the section pinned while the page settles,
  // and let go the moment the visitor touches, scrolls or presses a key.
  function pinSectionHash() {
    if (!/^#[a-z][a-z0-9-]*$/.test(location.hash)) return;
    const t = document.getElementById(location.hash.slice(1)); if (!t) return;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    let done = false;
    const go = () => { if (done) return; const y = t.getBoundingClientRect().top + window.scrollY - 70; window.scrollTo(0, Math.max(0, y)); };
    const stop = () => { done = true; ro && ro.disconnect(); ["touchstart", "wheel", "keydown", "mousedown"].forEach(ev => removeEventListener(ev, stop)); };
    ["touchstart", "wheel", "keydown", "mousedown"].forEach(ev => addEventListener(ev, stop, { passive: true }));
    const ro = window.ResizeObserver ? new ResizeObserver(go) : null; ro && ro.observe(document.body);
    go(); addEventListener("load", go); setTimeout(go, 600); setTimeout(go, 1500); setTimeout(stop, 6000);
  }
  pinSectionHash();

  /* ---------------- boot ---------------- */
  Promise.all([fetch("data/catalog.json").then(r => r.json()), fetch("data/news.json").then(r => r.json()), fetch("data/store.json").then(r => r.json())])
    .then(([c, n, s]) => {
      CAT = c; NEWS = n; STORE = s;
      const fams = [...new Set(CAT.songs.map(x => x.genre.replace(/ (Remix|Version)$/i, "")))].slice(0, 40);
      const g = ["Neo Soul", "Hip Hop", "Dancehall", "Bachata", "Kompa", "Amapiano", "Roots Reggae", "Jamaican Mento", "Boom Bap", "Afrobeats", "Bolero", "Gospel Soul", "Jazz Rap", "Salsa", "Drill", "Techno", "Smooth Jazz", "Ambient"];
      const words = [...new Set([...g, ...fams])].slice(0, 26);
      $("#genreTrack").innerHTML = [...words, ...words].map(w => `<span>${esc(w)}</span>`).join("");
      if (STORE.links && Object.keys(STORE.links).length) $("#cartBtn").style.display = "none";
      renderToday(); renderSpotlight(); renderAlbums(); renderFamilies(); renderSongs(); renderBeats(); renderNews(); renderCartCount();
      fetch("data/articles.json").then(r => r.json()).then(renderColumn).catch(() => renderColumn(null));
      $("#playAll").onclick = () => playQueue(allSongsQueue(), 0);
      motion(); tilt();
      openDeepLink(); addEventListener("hashchange", openDeepLink);
    })
    .catch(err => { console.error(err); $$(".reveal").forEach(e => { e.style.opacity = 1; e.style.transform = "none"; }); });
})();

/* T.IQ (pronounced "Teek"), the site's resident troublemaker.
   A small vector robot who lives on a layer floating over the page. The layer ignores the mouse, so the site works
   exactly as before; only T.IQ himself can be clicked. Everything he does is chosen at random: which edge or corner he
   peeks from, what gag he pulls, which buy or preview button he points at, and when. Try to catch him and he dodges
   like whack-a-mole; catch him and he falls to the middle of the screen, dusts himself off, waves, and rockets away.
   No libraries, no engine: SVG for his body, CSS for his little moves, the Web Animations API for the big ones.
   Off switch for a visit: double click him, or add ?tiq=0 to the address. */
(function () {
  "use strict";
  if (window.__tiq) return; window.__tiq = 1;
  var q = location.search;
  var store = { get: function (s, k) { try { return s.getItem(k); } catch (e) { return null; } }, set: function (s, k, v) { try { s.setItem(k, v); } catch (e) {} } };
  if (/[?&]tiq=0/.test(q)) store.set(sessionStorage, "tiq_off", "1");
  if (/[?&]tiq=1/.test(q)) store.set(sessionStorage, "tiq_off", "0");
  if (store.get(sessionStorage, "tiq_off") === "1") return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches && !/[?&]tiq=1/.test(q)) return;
  if (!Element.prototype.animate) return;

  var FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var chance = function (p) { return Math.random() < p; };
  var d = new Date(), mo = d.getMonth() + 1, day = d.getDate();
  var XMAS = (mo === 11 && day >= 20) || mo === 12 || (mo === 1 && day <= 6);
  var visits = (+store.get(localStorage, "tiq_visits") || 0) + 1; store.set(localStorage, "tiq_visits", String(visits));
  var caughtTotal = +store.get(localStorage, "tiq_caught") || 0;

  // ---------------------------------------------------------------- look
  var css = `
.tiq-layer{position:fixed;inset:0;z-index:150;pointer-events:none;overflow:hidden}
html.vm-open .tiq-layer{display:none}
.tiq{position:absolute;left:0;top:0;width:var(--tw);height:calc(var(--tw)*1.2);will-change:transform;transform:translate(-300px,-300px)}
.tiq svg{width:100%;height:100%;overflow:visible;display:block}
.tiq .hit{pointer-events:auto;cursor:grab}
.tiq.tq-caught .hit{cursor:default}
.tiq g{transform-box:view-box}
.t-all{transform-origin:50px 116px}
.t-head{transform-origin:50px 62px}
.t-armL{transform-origin:29px 68px;transition:transform .25s cubic-bezier(.3,1.6,.5,1)}
.t-armR{transform-origin:71px 68px;transition:transform .25s cubic-bezier(.3,1.6,.5,1)}
.t-legL{transform-origin:40px 96px;transition:transform .3s}
.t-legR{transform-origin:60px 96px;transition:transform .3s}
.t-eyes>g{display:none}
.tiq[data-eyes=happy] .e-happy,.tiq[data-eyes=open] .e-open,.tiq[data-eyes=dizzy] .e-dizzy,.tiq[data-eyes=heart] .e-heart,.tiq[data-eyes=wink] .e-wink,.tiq[data-eyes=sleep] .e-sleep,.tiq[data-eyes=shock] .e-shock{display:inline}
.e-open{transform-origin:50px 41px;animation:tqBlink 4.2s infinite}
@keyframes tqBlink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
.t-fing,.t-flame,.t-shirt,.t-sign,.t-phone,.t-stars,.t-santa,.t-zz{display:none}
.tiq.tq-pointL .t-armL .t-fing,.tiq.tq-pointR .t-armR .t-fing{display:inline}
.tiq.tq-shirt .t-shirt{display:inline}.tiq.tq-shirt .t-jacket{display:none}
.tiq.tq-sign .t-sign{display:inline}
.tiq.tq-sign .t-armL{transform:rotate(150deg)}.tiq.tq-sign .t-armR{transform:rotate(-150deg)}
.tiq.tq-selfie .t-phone{display:inline}.tiq.tq-selfie .t-armR{transform:rotate(-125deg)}
.tiq.tq-xmas .t-santa{display:inline}.tiq.tq-xmas .t-cap{display:none}
.tiq.tq-rocket .t-flame{display:inline}
.t-flame{transform-origin:50px 118px;animation:tqFlame .09s infinite alternate}
@keyframes tqFlame{to{transform:scaleY(1.35) scaleX(.85)}}
.tiq.tq-dizzy .t-stars{display:inline}
.t-stars{transform-origin:50px 10px;animation:tqSpin 1s linear infinite}
@keyframes tqSpin{to{transform:rotate(360deg)}}
.tiq.tq-sleepy .t-zz{display:inline}
.t-zz text{animation:tqZz 2.4s ease-in infinite}
.t-zz text:nth-child(2){animation-delay:.8s}.t-zz text:nth-child(3){animation-delay:1.6s}
@keyframes tqZz{0%{opacity:0;transform:translate(0,0)}30%{opacity:1}100%{opacity:0;transform:translate(14px,-26px)}}
.tiq.tq-wave .t-armR{animation:tqWave .38s ease-in-out infinite alternate}
@keyframes tqWave{from{transform:rotate(-150deg)}to{transform:rotate(-110deg)}}
.tiq.tq-groove .t-all{animation:tqGroove .45s ease-in-out infinite alternate}
@keyframes tqGroove{from{transform:rotate(-6deg) translateY(0)}to{transform:rotate(6deg) translateY(-3px)}}
.tiq.tq-groove .t-head{animation:tqNod .45s ease-in-out infinite alternate}
@keyframes tqNod{to{transform:rotate(-8deg)}}
.tiq.tq-dust .t-armL{animation:tqDustL .22s ease-in-out infinite alternate}
.tiq.tq-dust .t-armR{animation:tqDustR .22s ease-in-out infinite alternate}
@keyframes tqDustL{from{transform:rotate(-40deg)}to{transform:rotate(-80deg)}}
@keyframes tqDustR{from{transform:rotate(40deg)}to{transform:rotate(80deg)}}
.tiq.tq-sit .t-legL{transform:rotate(70deg) translate(4px,-6px)}.tiq.tq-sit .t-legR{transform:rotate(-70deg) translate(-4px,-6px)}
.tiq.tq-sit .t-all{transform:translateY(9px)}
.tiq.tq-shake .t-all{animation:tqShake .06s infinite alternate}
@keyframes tqShake{from{transform:translateX(-1.5px)}to{transform:translateX(1.5px)}}
.tiq.tq-chest .t-armL{transform:rotate(58deg)}.tiq.tq-chest .t-armR{transform:rotate(-58deg)}
.tiq-bub{position:absolute;left:0;top:0;max-width:210px;padding:9px 13px;border-radius:16px;background:#fff;color:#121212;font:600 13px/1.3 "Inter Tight",system-ui,sans-serif;
  box-shadow:0 10px 30px rgba(0,0,0,.35);opacity:0;transform:scale(.6);transition:opacity .18s,transform .25s cubic-bezier(.3,1.6,.5,1);white-space:normal;pointer-events:none}
.tiq-bub.on{opacity:1;transform:scale(1)}
.tiq-bub::after{content:"";position:absolute;width:12px;height:12px;background:#fff;transform:rotate(45deg);left:var(--ax,20px);top:var(--ay,auto);bottom:var(--ab,auto)}
.tiq-fx{position:absolute;left:0;top:0;pointer-events:none;border-radius:50%}
.tiq-ring{position:absolute;pointer-events:none;border-radius:999px;box-shadow:0 0 0 3px #f2c46d,0 0 24px 6px rgba(242,196,109,.55);animation:tqRing 1s ease-in-out infinite}
@keyframes tqRing{50%{box-shadow:0 0 0 6px rgba(242,196,109,.5),0 0 34px 10px rgba(242,196,109,.25)}}
.tiq-flash{position:fixed;inset:0;background:#fff;pointer-events:none;opacity:0}
`;
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var SVG = `<svg viewBox="0 0 100 120" aria-hidden="true" focusable="false">
<defs>
 <radialGradient id="tqHelm" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#e9edf3"/><stop offset="1" stop-color="#b9c0cc"/></radialGradient>
 <linearGradient id="tqGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#c8922c"/></linearGradient>
 <linearGradient id="tqFl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c2"/><stop offset=".35" stop-color="#ffb02e"/><stop offset="1" stop-color="#ff3d00" stop-opacity="0"/></linearGradient>
 <filter id="tqGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<g class="t-all">
 <g class="t-legL"><rect x="35" y="93" width="10" height="15" rx="4.5" fill="#eef1f5" stroke="#c4cad4" stroke-width=".8"/>
  <g class="t-flame"><path d="M33 116 Q40 142 47 116 Z" fill="url(#tqFl)"/></g>
  <rect x="27" y="105" width="21" height="10" rx="5" fill="#141414"/><rect x="27" y="112.5" width="21" height="3.2" rx="1.6" fill="#f4f4f4"/><rect x="32" y="107.5" width="10" height="2" rx="1" fill="url(#tqGold)"/></g>
 <g class="t-legR"><rect x="55" y="93" width="10" height="15" rx="4.5" fill="#eef1f5" stroke="#c4cad4" stroke-width=".8"/>
  <g class="t-flame"><path d="M53 116 Q60 142 67 116 Z" fill="url(#tqFl)"/></g>
  <rect x="52" y="105" width="21" height="10" rx="5" fill="#141414"/><rect x="52" y="112.5" width="21" height="3.2" rx="1.6" fill="#f4f4f4"/><rect x="58" y="107.5" width="10" height="2" rx="1" fill="url(#tqGold)"/></g>
 <g class="t-jacket hit">
  <path d="M29 64 Q50 57 71 64 L74 95 Q50 102 26 95 Z" fill="#151515"/>
  <path d="M34 69 Q36 82 32 94" fill="none" stroke="url(#tqGold)" stroke-width="1.8" stroke-dasharray="2.2 1.4"/>
  <path d="M66 69 Q64 82 68 94" fill="none" stroke="url(#tqGold)" stroke-width="1.8" stroke-dasharray="2.2 1.4"/>
  <path d="M41 63 Q50 73 59 63" fill="none" stroke="url(#tqGold)" stroke-width="1.6" stroke-dasharray="1.8 1.2"/>
  <line x1="50" y1="72" x2="50" y2="98" stroke="#d4a63a" stroke-width=".7"/>
  <rect x="41.5" y="78" width="17" height="8" rx="1.6" fill="#0b0b0b" stroke="#d4a63a" stroke-width=".9"/>
  <text x="50" y="84.1" font-size="5.2" font-weight="800" text-anchor="middle" fill="#f0c95e" font-family="system-ui,sans-serif">T.IQ</text></g>
 <g class="t-shirt hit">
  <path d="M29 64 Q50 58 71 64 L74 95 Q50 102 26 95 Z" fill="#fbfbfb" stroke="#d8dce3" stroke-width=".8"/>
  <text x="50" y="76" font-size="5.6" font-weight="900" text-anchor="middle" fill="#151515" font-family="system-ui,sans-serif">LET'S BE</text>
  <text x="50" y="83" font-size="5.6" font-weight="900" text-anchor="middle" fill="#151515" font-family="system-ui,sans-serif">FRIENDS</text>
  <path d="M50 93 l-3.4 -3.3 a2 2 0 0 1 3.4 -2.4 a2 2 0 0 1 3.4 2.4 z" fill="#ff4d6d"/></g>
 <g class="t-armL hit"><rect x="24.5" y="65" width="9" height="21" rx="4.5" fill="#eef1f5" stroke="#c4cad4" stroke-width=".8"/>
  <g class="t-fing"><rect x="26.6" y="90" width="4" height="9" rx="2" fill="#141414"/></g><circle cx="29" cy="89" r="5.6" fill="#141414"/></g>
 <g class="t-armR hit"><rect x="66.5" y="65" width="9" height="21" rx="4.5" fill="#eef1f5" stroke="#c4cad4" stroke-width=".8"/>
  <g class="t-fing"><rect x="69.4" y="90" width="4" height="9" rx="2" fill="#141414"/></g><circle cx="71" cy="89" r="5.6" fill="#141414"/>
  <g class="t-phone"><rect x="64" y="90" width="14" height="22" rx="2.5" fill="#222" stroke="#d4a63a" stroke-width=".8"/><circle cx="71" cy="94" r="1.5" fill="#4fc3ff"/></g></g>
 <g class="t-head hit">
  <circle cx="19" cy="38" r="8.5" fill="url(#tqGold)"/><circle cx="19" cy="38" r="5.8" fill="#111"/>
  <circle cx="81" cy="38" r="8.5" fill="url(#tqGold)"/><circle cx="81" cy="38" r="5.8" fill="#111"/>
  <path d="M16 39.5 L16 36 L17.6 37.3 L19 35 L20.4 37.3 L22 36 L22 39.5 Z M78 39.5 L78 36 L79.6 37.3 L81 35 L82.4 37.3 L84 36 L84 39.5 Z" fill="#e8bd4f"/>
  <circle cx="50" cy="38" r="29" fill="url(#tqHelm)"/>
  <rect x="27" y="26" width="46" height="30" rx="14" fill="#06070b"/>
  <path d="M33 29 Q50 25 66 29" stroke="#fff" stroke-opacity=".16" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <g class="t-eyes" filter="url(#tqGlow)">
   <g class="e-happy" fill="none" stroke="#4fc3ff" stroke-width="3.3" stroke-linecap="round"><path d="M35 44 Q40 37 45 44"/><path d="M55 44 Q60 37 65 44"/></g>
   <g class="e-open" fill="#4fc3ff"><ellipse cx="40" cy="41" rx="3.8" ry="4.8"/><ellipse cx="60" cy="41" rx="3.8" ry="4.8"/></g>
   <g class="e-wink"><ellipse cx="40" cy="41" rx="3.8" ry="4.8" fill="#4fc3ff"/><path d="M55 43 Q60 38 65 43" fill="none" stroke="#4fc3ff" stroke-width="3.3" stroke-linecap="round"/></g>
   <g class="e-dizzy" stroke="#4fc3ff" stroke-width="2.8" stroke-linecap="round"><path d="M36 37 l8 8 M44 37 l-8 8 M56 37 l8 8 M64 37 l-8 8"/></g>
   <g class="e-heart" fill="#ff5c8a"><path d="M40 47 l-5 -5 a3 3 0 0 1 5 -3.6 a3 3 0 0 1 5 3.6 z"/><path d="M60 47 l-5 -5 a3 3 0 0 1 5 -3.6 a3 3 0 0 1 5 3.6 z"/></g>
   <g class="e-sleep" fill="none" stroke="#4fc3ff" stroke-width="3" stroke-linecap="round"><path d="M35 41 Q40 45 45 41"/><path d="M55 41 Q60 45 65 41"/></g>
   <g class="e-shock" fill="none" stroke="#4fc3ff" stroke-width="2.6"><circle cx="40" cy="41" r="5"/><circle cx="60" cy="41" r="5"/></g>
  </g>
  <g class="t-cap"><path d="M21 27 Q23 5 50 5 Q77 5 79 27 Z" fill="#121212"/>
   <path d="M19 26 Q50 32 88 23 L90 27.5 Q50 37.5 17 30.5 Z" fill="#171717" stroke="#d4a63a" stroke-width="1.1"/>
   <path d="M42 21 L42 13.5 L46 16.5 L50 11 L54 16.5 L58 13.5 L58 21 Z" fill="url(#tqGold)"/></g>
  <g class="t-santa"><path d="M20 27 Q26 0 54 2 Q76 4 84 18 Q92 30 98 22" fill="none" stroke="#d61f2c" stroke-width="0"/>
   <path d="M20 27 Q24 2 52 3 Q74 4 82 14 L90 26 Q76 14 74 26 Z" fill="#d61f2c"/><circle cx="91" cy="27" r="5" fill="#fff"/>
   <rect x="17" y="22" width="66" height="9" rx="4.5" fill="#fff"/></g>
 </g>
 <g class="t-stars" fill="#ffd34d"><path d="M28 6 l2 4 4 .6-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.6z"/><path d="M70 2 l1.6 3.2 3.4.5-2.5 2.4.6 3.4-3.1-1.6-3.1 1.6.6-3.4-2.5-2.4 3.4-.5z"/><path d="M50 -4 l1.4 2.8 3 .4-2.2 2.1.5 3-2.7-1.4-2.7 1.4.5-3-2.2-2.1 3-.4z"/></g>
 <g class="t-zz" fill="#cfe9ff" font-weight="800" font-family="system-ui,sans-serif"><text x="74" y="14" font-size="9">z</text><text x="80" y="8" font-size="11">z</text><text x="86" y="0" font-size="13">Z</text></g>
 <g class="t-sign"><line x1="22" y1="-2" x2="22" y2="40" stroke="#8a6a32" stroke-width="2.4"/><line x1="78" y1="-2" x2="78" y2="40" stroke="#8a6a32" stroke-width="2.4"/>
  <rect x="-22" y="-44" width="144" height="42" rx="5" fill="#fff8e4" stroke="#c9a54a" stroke-width="2"/>
  <text class="s1" x="50" y="-27" font-size="11.5" font-weight="800" text-anchor="middle" fill="#1b1b1b" font-family="system-ui,sans-serif"></text>
  <text class="s2" x="50" y="-12" font-size="11.5" font-weight="800" text-anchor="middle" fill="#1b1b1b" font-family="system-ui,sans-serif"></text></g>
</g></svg>`;

  // ---------------------------------------------------------------- stage
  var layer = document.createElement("div"); layer.className = "tiq-layer"; layer.setAttribute("aria-hidden", "true");
  var T = document.createElement("div"); T.className = "tiq" + (XMAS ? " tq-xmas" : ""); T.innerHTML = SVG; T.dataset.eyes = "open";
  var bub = document.createElement("div"); bub.className = "tiq-bub";
  layer.appendChild(T); layer.appendChild(bub);
  var size = FINE ? 100 : 72; T.style.setProperty("--tw", size + "px");
  var W = size, H = size * 1.2;
  var pos = { cx: -400, cy: -400, r: 0, s: 1 }, out = false, busy = false, gen = 0, caught = false, dodges = 0, mouse = { x: -999, y: -999, t: 0 };
  var ABORT = {};
  var DBG = /[?&]tiqdebug=1/.test(q) ? document.createElement("pre") : null, t00 = Date.now();
  function log(m) { if (!DBG) return; DBG.textContent += ((Date.now() - t00) / 1000).toFixed(2) + "s " + m + "\n"; }
  if (DBG) DBG.style.cssText = "position:fixed;left:8px;top:8px;z-index:999;color:#0f0;font:12px monospace;background:rgba(0,0,0,.6);padding:6px;pointer-events:none;max-height:90vh;overflow:hidden";

  function tf(p) { return "translate(" + (p.cx - W / 2) + "px," + (p.cy - H / 2) + "px) rotate(" + p.r + "deg) scale(" + p.s + ")"; }
  function place(p) { pos = Object.assign({}, pos, p); T.style.transform = tf(pos); }
  function guard(g) { if (g !== gen) throw ABORT; }
  function wait(ms, g) { return new Promise(function (res, rej) { setTimeout(function () { g !== gen ? rej(ABORT) : res(); }, ms); }); }
  function move(p, ms, ease, g) {
    var to = Object.assign({}, pos, p);
    var a = T.animate([{ transform: tf(pos) }, { transform: tf(to) }], { duration: ms, easing: ease || "cubic-bezier(.3,1.3,.5,1)", fill: "forwards" });
    return a.finished.then(function () { place(to); a.cancel(); guard(g); });
  }
  function cls(on, off) { (off || "").split(" ").forEach(function (c) { if (c) T.classList.remove(c); }); (on || "").split(" ").forEach(function (c) { if (c) T.classList.add(c); }); }
  function eyes(e) { T.dataset.eyes = e; }
  function vw() { return innerWidth; } function vh() { return innerHeight; }

  // where his head is on screen (for the speech bubble)
  function headXY() {
    var k = W / 100, lx = 0, ly = (38 - 60) * k * pos.s, a = pos.r * Math.PI / 180;
    return { x: pos.cx + lx * Math.cos(a) - ly * Math.sin(a), y: pos.cy + lx * Math.sin(a) + ly * Math.cos(a) };
  }
  var bubT = 0;
  function say(text, ms, avoid) { log("say: " + text);
    clearTimeout(bubT); bub.textContent = text; bub.classList.remove("on");
    var h = headXY(), bw = Math.min(210, Math.max(80, text.length * 7.2 + 26)); bub.style.width = bw + "px";
    var bh = bub.offsetHeight || 40, right = h.x < vw() / 2, below = h.y < vh() * .3;
    var x = right ? h.x + W * .35 : h.x - W * .35 - bw, y = below ? h.y + H * .35 : h.y - H * .45 - bh;
    x = Math.max(8, Math.min(vw() - bw - 8, x)); y = Math.max(8, Math.min(vh() - bh - 8, y));
    if (avoid) {  // never cover the button he is pointing at
      var hit = function () { return x < avoid.right + 10 && x + bw > avoid.left - 10 && y < avoid.bottom + 10 && y + bh > avoid.top - 10; };
      if (hit()) { below = !below; y = below ? h.y + H * .35 : h.y - H * .45 - bh; y = Math.max(8, Math.min(vh() - bh - 8, y)); }
      if (hit()) { y = avoid.top - bh - 18; below = false; if (y < 8) { y = avoid.bottom + 18; below = true; } }
    }
    bub.style.transform = ""; bub.style.left = x + "px"; bub.style.top = y + "px";
    bub.style.setProperty("--ax", (right ? 14 : bw - 26) + "px");
    if (below) { bub.style.setProperty("--ay", "-5px"); bub.style.setProperty("--ab", "auto"); } else { bub.style.setProperty("--ab", "-5px"); bub.style.setProperty("--ay", "auto"); }
    requestAnimationFrame(function () { bub.classList.add("on"); });
    bubT = setTimeout(hush, ms || 2600);
  }
  function hush() { bub.classList.remove("on"); }

  function fx(x, y, opt) {
    var e = document.createElement("div"); e.className = "tiq-fx";
    var s = opt.size || 10; e.style.width = e.style.height = s + "px"; e.style.background = opt.bg || "rgba(220,200,170,.75)";
    if (opt.text) { e.textContent = opt.text; e.style.background = "none"; e.style.font = (opt.fs || 16) + "px system-ui"; e.style.width = e.style.height = "auto"; }
    layer.appendChild(e);
    var dx = opt.dx || 0, dy = opt.dy || 0;
    e.animate([{ transform: "translate(" + (x - s / 2) + "px," + (y - s / 2) + "px) scale(" + (opt.s0 || 1) + ")", opacity: opt.o0 == null ? 1 : opt.o0 },
               { transform: "translate(" + (x - s / 2 + dx) + "px," + (y - s / 2 + dy) + "px) scale(" + (opt.s1 || .2) + ")", opacity: 0 }],
              { duration: opt.ms || 700, easing: opt.ease || "cubic-bezier(.2,.7,.3,1)" }).finished.then(function () { e.remove(); });
  }
  function puffs(x, y, n) { for (var i = 0; i < n; i++) fx(x + rnd(-W * .4, W * .4), y + rnd(-8, 8), { size: rnd(8, 18), dx: rnd(-40, 40), dy: rnd(-30, -4), s0: .4, s1: 1.6, ms: rnd(500, 900), bg: "rgba(210,195,170,.6)" }); }
  function confetti(x, y) { var c = ["#ff4d6d", "#f2c46d", "#6be38a", "#2f6bff", "#18c8c4"]; for (var i = 0; i < 34; i++) fx(x, y, { size: rnd(5, 9), bg: pick(c), dx: rnd(-160, 160), dy: rnd(-170, 60), s1: .8, ms: rnd(800, 1400), ease: "cubic-bezier(.15,.8,.4,1)" }); }

  // ---------------------------------------------------------------- where he can appear
  var EDGES = { bottom: 0, left: 90, top: 180, right: -90 };
  function anchor(edge, f, vis) {
    var r = EDGES[edge], x, y;
    if (edge === "bottom") { x = f * vw(); y = vh() + H / 2 - H * vis; }
    else if (edge === "top") { x = f * vw(); y = -H / 2 + H * vis; }
    else if (edge === "left") { x = -H / 2 + H * vis; y = f * vh(); }
    else { x = vw() + H / 2 - H * vis; y = f * vh(); }
    return { cx: x, cy: y, r: r, s: 1 };
  }
  function randomSpot() {
    var e = pick(["bottom", "bottom", "left", "right", "top", "left", "right", "bottom"]), f;
    if (e === "bottom") f = pick([rnd(.22, .4), rnd(.6, .8), rnd(.86, .94)]);
    else if (e === "top") f = pick([rnd(.04, .09), rnd(.91, .96)]);
    else f = pick([rnd(.18, .32), rnd(.4, .6), rnd(.68, .86)]);
    return { edge: e, f: f };
  }
  async function popIn(sp, vis, g, ms) {
    place(anchor(sp.edge, sp.f, -0.15)); out = true;
    await move(anchor(sp.edge, sp.f, vis), ms || 520, "cubic-bezier(.25,1.5,.5,1)", g);
  }
  async function popOut(sp, g, ms) {
    hush(); await move(anchor(sp.edge, sp.f, -0.2), ms || 380, "cubic-bezier(.5,0,.8,.4)", g); out = false;
    cls("", "tq-wave tq-pointL tq-pointR tq-sign tq-shirt tq-selfie tq-groove tq-sleepy tq-chest tq-shake"); clearRing();
  }

  // ---------------------------------------------------------------- the gags
  var hour = d.getHours();
  var HELLO = [hour < 12 ? "Good morning! ☀️" : hour < 18 ? "Good afternoon!" : "Evening, night owl 🦉", "Oh hi! Didn't see you there.", "Hey friend! 👋", "Welcome in! Mind the cables.",
    "I live here now.", "*waves aggressively*", "Is this thing on?", "Hi! I'm T.IQ. It's pronounced Teek.", "You look like someone with great taste in music."];
  var SIGNS = [["Come back and", "see me soon!"], ["Let's be", "friends"], ["Will dance", "for streams"], ["Hi Mom!", "I'm on a website"], ["Free hugs", "(robot edition)"],
    ["Not lost.", "Exploring."], ["Buy a song,", "feed a robot"], ["Honk if you", "love beats"], ["You're doing", "amazing 💛"], ["This sign is", "upside down"], ["Tell a friend", "about me"]];
  var BUY = ["Psst… take this one home.", "This one? Chef's kiss. 🤌", "Support the artist. I'll know.", "Add to cart. Trust the robot.", "My battery runs on sales. Just saying."];
  var PLAY = ["Press play. Trust me.", "Ooh, this one slaps!", "Tap THAT. Not me. That.", "60 seconds. You won't regret it.", "Headphones on? Good. Go."];
  var TAUNT = ["Too slow!", "Missed me!", "Over here!", "Nope! 😜", "Can't catch me!", "Whoosh!", "Almost!", "You call that a grab?"];
  var CAUGHT = ["Ya got me!", "Ow! My circuits!", "Okay okay, you win!", "Rude. But fair."];
  var OKAY = ["I'm okay!", "Meant to do that.", "Nobody saw that.", "Totally fine. Totally.", "Walk it off, T.IQ."];
  var BYE = ["Byeee! 🚀", "To infinity and… the corner!", "Catch you later! Get it?", "Weeeee!"];

  function targets(kind) {
    var sel = kind === "buy" ? "[data-buy],#spotBuy,#songBuy,#pBuy,.d-buy,[data-blease]" : "[data-play],[data-bplay],#spotPlay,#songPlay,#botdPlay,[data-listen],[data-watch-ch],.listen-btn";
    return Array.prototype.filter.call(document.querySelectorAll(sel), function (el) {
      var r = el.getBoundingClientRect();
      return r.width > 8 && r.height > 8 && r.top > 90 && r.bottom < vh() - 30 && r.left > 10 && r.right < vw() - 10 && getComputedStyle(el).visibility !== "hidden";
    });
  }
  var ring = null;
  function showRing(el) {
    clearRing(); var r = el.getBoundingClientRect(); ring = document.createElement("div"); ring.className = "tiq-ring";
    ring.style.left = (r.left - 5) + "px"; ring.style.top = (r.top - 5) + "px"; ring.style.width = (r.width + 10) + "px"; ring.style.height = (r.height + 10) + "px";
    layer.appendChild(ring);
  }
  function clearRing() { if (ring) { ring.remove(); ring = null; } }

  var welcomed = false;
  async function gagWave(g) {
    var sp = randomSpot(); await popIn(sp, .62, g); cls("tq-wave"); eyes("happy");
    if (visits > 1 && !welcomed) { welcomed = true; var h = headXY(); confetti(h.x, h.y); say(pick(["You came back!! 🎉", "My favourite visitor is back!", "I knew you'd be back 😎"])); }
    else say(pick(HELLO));
    await wait(rnd(2200, 3200), g); eyes("open"); await popOut(sp, g);
  }
  async function gagSign(g, text) {
    var sp = { edge: "bottom", f: pick([rnd(.25, .4), rnd(.6, .78)]) }; var s = text || pick(SIGNS);
    T.querySelector(".s1").textContent = s[0]; T.querySelector(".s2").textContent = s[1] || "";
    cls("tq-sign"); eyes("happy"); await popIn(sp, .92, g, 700);
    await move({ r: -4 }, 300, "ease-in-out", g); await move({ r: 4 }, 600, "ease-in-out", g); await move({ r: 0 }, 300, "ease-in-out", g);
    if (s[0] === "This sign is") { await move({ r: 180 }, 500, "ease-in-out", g); say("…wait."); await wait(900, g); await move({ r: 0 }, 500, "ease-in-out", g); say("Fixed it. 😅"); }
    await wait(rnd(2200, 3200), g); await popOut(sp, g, 500);
  }
  async function gagShirt(g) { var sp = { edge: "bottom", f: rnd(.3, .75) }; cls("tq-shirt"); await popIn(sp, .95, g, 700); cls("tq-chest"); eyes("happy"); say("Ta-da! New shirt. LET'S BE FRIENDS 💛"); await wait(2800, g); cls("", "tq-chest"); cls("tq-wave"); await wait(1200, g); await popOut(sp, g, 500); }
  async function gagPoint(g) {
    var kind = chance(.5) ? "buy" : "play", list = targets(kind); if (!list.length) { kind = kind === "buy" ? "play" : "buy"; list = targets(kind); }
    if (!list.length) return gagWave(g);
    var el = pick(list), r = el.getBoundingClientRect(), tx = r.left + r.width / 2, ty = r.top + r.height / 2, sp;
    if (tx < vw() * .33) sp = { edge: "left", f: Math.min(.85, Math.max(.15, (ty + 70) / vh())) };
    else if (tx > vw() * .67) sp = { edge: "right", f: Math.min(.85, Math.max(.15, (ty + 70) / vh())) };
    else sp = { edge: "bottom", f: Math.min(.9, Math.max(.1, (tx + (tx < vw() / 2 ? 140 : -140)) / vw())) };
    await popIn(sp, .72, g);
    var a = pos.r * Math.PI / 180, sx = pos.cx, sy = pos.cy - H * .1, vx = tx - sx, vy = ty - sy;
    var lx = vx * Math.cos(-a) - vy * Math.sin(-a), ly = vx * Math.sin(-a) + vy * Math.cos(-a);
    var useR = lx >= 0, ang = Math.atan2(-lx, ly) * 180 / Math.PI;
    T.querySelector(useR ? ".t-armR" : ".t-armL").style.transform = "rotate(" + ang + "deg)"; cls(useR ? "tq-pointR" : "tq-pointL"); eyes(chance(.5) ? "wink" : "happy");
    showRing(el); say(pick(kind === "buy" ? BUY : PLAY), 3200, el.getBoundingClientRect());
    await wait(3300, g);
    T.querySelector(".t-armR").style.transform = ""; T.querySelector(".t-armL").style.transform = ""; eyes("open");
    await popOut(sp, g);
  }
  async function gagSneeze(g) {
    var sp = { edge: "bottom", f: rnd(.25, .8) }; await popIn(sp, .9, g); eyes("open");
    say("Ah…"); await wait(700, g); say("Ah… AH…"); eyes("shock"); await wait(800, g); say("ACHOO!", 1500); eyes("happy");
    cls("tq-rocket tq-shake"); await move({ cy: pos.cy - vh() * .35, r: 20 }, 420, "cubic-bezier(.2,.9,.3,1)", g); cls("", "tq-rocket tq-shake");
    await move({ cy: anchor(sp.edge, sp.f, .9).cy, r: 0 }, 520, "cubic-bezier(.6,0,1,1)", g); puffs(pos.cx, pos.cy + H * .45, 7);
    cls("tq-sit"); eyes("dizzy"); say("Bless me. 🤧"); await wait(1600, g); cls("", "tq-sit"); eyes("open"); await popOut(sp, g);
  }
  async function gagSelfie(g) {
    var sp = randomSpot(); sp.edge = pick(["bottom", "left", "right"]); await popIn(sp, .8, g); cls("tq-selfie"); eyes("wink"); say("Hold on, getting my angles…"); await wait(1500, g);
    var fl = document.createElement("div"); fl.className = "tiq-flash"; layer.appendChild(fl);
    fl.animate([{ opacity: .85 }, { opacity: 0 }], { duration: 380 }).finished.then(function () { fl.remove(); });
    eyes("happy"); say(pick(["Content! 📸", "That's the album cover.", "Posting this. No filter."])); await wait(1800, g); await popOut(sp, g);
  }
  async function gagTrip(g) {
    var sp = { edge: pick(["left", "right"]), f: rnd(.4, .8) }; await popIn(sp, .55, g); eyes("open");
    await move({ r: pos.r + (sp.edge === "left" ? 50 : -50) }, 260, "ease-in", g); eyes("shock");
    say("Whoa whoa WHOA—"); await move(anchor(sp.edge, sp.f, -0.2), 300, "cubic-bezier(.5,0,1,1)", g); out = false; await wait(700, g);
    await popIn(sp, .4, g); eyes("happy"); say(pick(["I'm fine!", "Floor's slippery today.", "Nobody saw that."])); await wait(1500, g); await popOut(sp, g);
  }
  async function gagGroove(g) {
    var sp = { edge: "bottom", f: pick([rnd(.25, .4), rnd(.6, .85)]) }; await popIn(sp, .9, g); cls("tq-groove"); eyes("happy");
    say(pick(["This one slaps. 🎶", "Okay I see you, DJ.", "Can't. Stop. Grooving."])); await wait(rnd(3500, 5000), g); await popOut(sp, g);
  }
  async function gagSleep(g) {
    var sp = { edge: "bottom", f: rnd(.3, .7) }; await popIn(sp, .7, g); eyes("sleep"); cls("tq-sleepy");
    var start = mouse.t; while (mouse.t === start) await wait(400, g);
    cls("", "tq-sleepy"); eyes("shock"); await move({ cy: pos.cy - 20 }, 160, "ease-out", g); say(pick(["I WASN'T SLEEPING!", "I'm up! I'm up!", "Five more minutes…"])); eyes("open");
    await move({ cy: pos.cy + 20 }, 200, "ease-in", g); await wait(1400, g); await popOut(sp, g);
  }

  // ---------------------------------------------------------------- whack-a-mole: he dodges the cursor
  async function dodge() {
    if (busy !== "show" || caught || !out) return;
    var g = ++gen; dodges++; busy = "dodge"; clearRing(); cls("", "tq-wave tq-pointL tq-pointR tq-selfie tq-groove tq-sleepy tq-chest");
    T.querySelector(".t-armR").style.transform = ""; T.querySelector(".t-armL").style.transform = "";
    eyes("shock");
    try {
      var cur = { cx: pos.cx, cy: pos.cy, r: pos.r }, e = Object.keys(EDGES).filter(function (k) { return EDGES[k] === cur.r; })[0] || "bottom";
      var back = e === "bottom" ? { cy: cur.cy + H } : e === "top" ? { cy: cur.cy - H } : e === "left" ? { cx: cur.cx - H } : { cx: cur.cx + H };
      await move(back, 140, "ease-in", g); out = false; hush();
      await wait(rnd(250, 650), g);
      var sp = randomSpot(); await popIn(sp, .6, g, 300); eyes(chance(.5) ? "wink" : "happy"); say(pick(TAUNT), 1500);
      busy = "show"; await wait(rnd(1800, 2600), g); await popOut(sp, g); busy = false; schedule();
    } catch (x) { if (x !== ABORT) throw x; }
  }
  addEventListener("pointermove", function (e) {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = Date.now();
    if (!FINE || busy !== "show" || caught || !out) return;
    var dx = e.clientX - pos.cx, dy = e.clientY - pos.cy;
    if (dx * dx + dy * dy < 120 * 120 && dodges < 4 && chance(.75 - dodges * .17)) dodge();
  }, { passive: true });

  // ---------------------------------------------------------------- caught!
  async function catchHim(e) { log("catch");
    if (caught) return;
    if (!FINE && dodges < 1 && chance(.35)) { e.preventDefault(); return dodge(); }
    e.preventDefault(); e.stopPropagation();
    var g = ++gen; caught = true; busy = "caught"; dodges = 0; clearRing(); hush();
    caughtTotal++; store.set(localStorage, "tiq_caught", String(caughtTotal));
    cls("tq-caught tq-dizzy", "tq-wave tq-pointL tq-pointR tq-sign tq-selfie tq-groove tq-sleepy tq-chest tq-shirt");
    T.querySelector(".t-armR").style.transform = ""; T.querySelector(".t-armL").style.transform = "";
    eyes("dizzy");
    try {
      say(caughtTotal === 1 ? pick(CAUGHT) : caughtTotal % 5 === 0 ? "That's " + caughtTotal + " times!! Are you training for this?" : pick(CAUGHT.concat(["Again?! That's " + caughtTotal + "!"])), 1400);
      await wait(350, g);
      var cx = vw() / 2, cy = vh() / 2 + H * .1;
      await move({ cx: cx, cy: cy, r: pos.r + pick([540, -540, 720]) }, 900, "cubic-bezier(.5,0,.9,.6)", g);
      place({ r: 0 }); puffs(cx, cy + H * .45, 10);
      await move({ s: 1.25 }, 90, "ease-out", g); await move({ s: 1 }, 260, "cubic-bezier(.3,1.8,.5,1)", g);
      cls("tq-sit"); await wait(1100, g);
      cls("", "tq-sit tq-dizzy"); eyes("open"); await move({ cy: cy - 6 }, 200, "ease-out", g); await move({ cy: cy }, 160, "ease-in", g);
      cls("tq-dust"); say(pick(["*dusts off*", "Ugh, dusty.", "Brand new jacket, too."]), 1500); for (var i = 0; i < 4; i++) { puffs(cx, cy + rnd(-10, 20), 3); await wait(260, g); }
      cls("", "tq-dust"); cls("tq-wave"); eyes("happy"); say(pick(OKAY), 1600); await wait(1700, g);
      cls("", "tq-wave"); eyes("open");
      var cn = pick([[-.2, -.2], [1.2, -.2], [-.2, 1.2], [1.2, 1.2], [.5, -.3]]), ex = cn[0] * vw(), ey = cn[1] * vh();
      var ang = Math.atan2(ex - cx, -(ey - cy)) * 180 / Math.PI;
      cls("tq-rocket tq-shake"); say(pick(BYE), 1400); await move({ s: .92, cy: cy + 4 }, 450, "ease-in-out", g);
      var trail = setInterval(function () { fx(pos.cx, pos.cy + H * .4, { size: rnd(8, 16), bg: pick(["#ffb02e", "#ff7a1a", "#ffe08a", "rgba(200,200,200,.6)"]), dy: rnd(10, 30), dx: rnd(-10, 10), ms: 500 }); }, 35);
      cls("", "tq-shake");
      var fly = T.animate([{ transform: tf(pos) }, { transform: tf(Object.assign({}, pos, { r: ang * .6 })) }], { duration: 180, fill: "forwards" });
      await fly.finished; fly.cancel(); place({ r: ang * .6 });
      var dist = { cx: ex, cy: ey, r: ang, s: .5 }, step = 0;
      var start = Object.assign({}, pos), t0 = performance.now(), dur = 1100;
      await new Promise(function (res) {
        (function tick(now) {
          var t = Math.min(1, (now - t0) / dur), k = t * t * (3 - 2 * t) * t;
          place({ cx: start.cx + (dist.cx - start.cx) * k, cy: start.cy + (dist.cy - start.cy) * k + Math.sin(t * 9) * 6 * (1 - t), r: start.r + (dist.r - start.r) * Math.min(1, t * 2), s: 1 - .5 * t });
          if (t < 1) requestAnimationFrame(tick); else res();
        })(t0);
      });
      clearInterval(trail); cls("", "tq-rocket tq-caught"); out = false; place({ cx: -400, cy: -400, r: 0, s: 1 });
    } catch (x) { log("catch aborted " + (x === ABORT ? "ABORT" : x)); if (x !== ABORT) throw x; }
    log("catch done"); caught = false; busy = false; schedule(rnd(14000, 26000));
  }
  T.addEventListener("pointerdown", function (e) { if (e.target.closest(".hit")) catchHim(e); });
  T.addEventListener("dblclick", function () { store.set(sessionStorage, "tiq_off", "1"); say("Okay okay, I'll chill. 😴", 1800); setTimeout(function () { layer.remove(); }, 1900); });

  // ---------------------------------------------------------------- show runner
  var lastPlay = 0, nativePlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { if (!this.hasAttribute("data-bgm")) lastPlay = Date.now(); return nativePlay.apply(this, arguments); };
  function anyPlaying() { return Date.now() - lastPlay < 20000 || Array.prototype.some.call(document.querySelectorAll("audio:not([data-bgm]),video"), function (m) { return !m.paused; }); }
  var timer = 0, shown = 0, signShown = false;
  function blocked() { return document.hidden || document.documentElement.classList.contains("vm-open") || document.documentElement.classList.contains("menu-open") || document.body.classList.contains("cart-open"); }
  async function show() {
    if (busy || caught) return;
    if (blocked()) return schedule(5000);
    var g = ++gen; busy = "show"; dodges = 0; shown++;
    var idle = Date.now() - mouse.t > 45000 && mouse.t > 0;
    var bag = [gagWave, gagWave, gagPoint, gagPoint, gagPoint, gagSign, gagSign, gagShirt, gagSneeze, gagSelfie, gagTrip];
    var fn = shown === 1 ? (visits > 1 || chance(.5) ? gagWave : gagPoint) : idle && FINE ? gagSleep : anyPlaying() && chance(.6) ? gagGroove : pick(bag);
    if (DEMO && shown === 1) fn = DEMO;
    log("show " + (fn.name || "demo"));
    try { await fn(g); } catch (x) { log("show aborted " + (x === ABORT ? "ABORT" : x)); if (x !== ABORT) throw x; return; }
    if (g === gen) { busy = false; schedule(); }
  }
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(show, ms || rnd(FINE ? 16000 : 22000, FINE ? 34000 : 45000)); }

  // leaving? (desktop: the cursor heads for the tab bar) he begs you to come back, once a visit
  document.addEventListener("mouseout", function (e) {
    if (!FINE || signShown || e.relatedTarget || e.clientY > 8 || busy || caught) return;
    signShown = true; var g = ++gen; busy = "show"; clearTimeout(timer);
    gagSign(g, ["Come back and", "see me soon!"]).then(function () { if (g === gen) { busy = false; schedule(); } }, function () {});
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden) { gen++; hush(); clearRing(); if (out && !caught) { place({ cx: -400, cy: -400 }); out = false; busy = false; } schedule(8000); } });
  addEventListener("resize", function () { if (!busy) place({ cx: -400, cy: -400 }); });

  // ?tiqdemo=wave|point|sign|shirt|sneeze|selfie|trip|groove|catch shows that gag straight away
  var dm = (q.match(/[?&]tiqdemo=(\w+)/) || [])[1], DEMO = null;
  if (dm) DEMO = { wave: gagWave, point: gagPoint, sign: gagSign, shirt: gagShirt, sneeze: gagSneeze, selfie: gagSelfie, trip: gagTrip, groove: gagGroove,
    "catch": async function (g) { var sp = { edge: "bottom", f: .5 }; await popIn(sp, .8, g); cls("tq-wave"); eyes("happy"); say("Go on, catch me!"); await wait(1400, g); busy = false; catchHim({ preventDefault: function () {}, stopPropagation: function () {} }); throw ABORT; } }[dm] || null;
  function boot() { if (DBG) document.body.appendChild(DBG); log("boot vh=" + innerHeight + " vw=" + innerWidth); document.body.appendChild(layer); place({ cx: -400, cy: -400 }); schedule(DEMO ? 800 : rnd(5000, 9000)); }
  if (document.body) boot(); else document.addEventListener("DOMContentLoaded", boot);
})();

/* Show page player. Parts come from watch.json. YouTube carries the video and the viewer always presses play. */
(function () {
  var root = document.getElementById('watch'); if (!root) return;
  var stage = document.getElementById('wStage'), list = document.getElementById('wParts'), now = document.getElementById('wNow'),
      rail = document.getElementById('wRail'), next = document.getElementById('wNext'), end = document.getElementById('wEnd');
  var parts = [], gate = '', cur = 0, frame = null, opens = 0, timer = 0, remind = document.getElementById('wRemind'), YT = 'https://www.youtube-nocookie.com';
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  function lock() {
    var w = el('div', 'w-lock'), c = el('div', 'w-count'), cells = {};
    w.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 9V7A5 5 0 0 0 7 7v2a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zM9 7a3 3 0 0 1 6 0v2H9z"/></svg>';
    w.appendChild(el('b', '', 'Opens January 1'));
    ['days', 'hours', 'min', 'sec'].forEach(function (k) { var s = el('span'), n = document.createTextNode('0'); s.appendChild(n); s.appendChild(el('i', '', k)); cells[k] = n; c.appendChild(s); });
    c.setAttribute('role', 'timer'); w.appendChild(c); w.appendChild(el('small', '', 'Free to watch, right here. 12:00 AM Arizona time.')); stage.appendChild(w);
    function tick() {
      var t = Math.floor((opens - Date.now()) / 1000); if (t <= 0) { clearInterval(timer); stage.lastChild.querySelector('b').textContent = 'Opening now'; unlock(); return; }
      cells.days.data = Math.floor(t / 86400); cells.hours.data = Math.floor(t / 3600) % 24; cells.min.data = Math.floor(t / 60) % 60; cells.sec.data = t % 60;
    }
    timer = setInterval(tick, 1000); tick();
  }
  /* The video id is not in watch.json. The server hands it out only after the opening time on ITS clock. */
  function unlock() {
    fetch(gate, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      if (d.open) { (d.videos || []).forEach(function (v, i) { if (parts[i]) parts[i].yt = v; }); opens = 0; show(cur);
        var k = document.getElementById('wKick'); if (k) k.textContent = 'Season One is free. Episode One is open'; }
      else { opens = Date.now() + Math.max(1, d.opens_in) * 1000; show(cur); }
    }).catch(function () { timer = setTimeout(unlock, 5000); });
  }
  function show(i) {
    clearInterval(timer);
    cur = i; var p = parts[i]; stage.textContent = ''; frame = null; end.hidden = true;
    if (p.yt) {
      frame = el('iframe'); frame.title = p.title; frame.allow = 'fullscreen; encrypted-media; picture-in-picture'; frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.src = YT + '/embed/' + encodeURIComponent(p.yt) + '?rel=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
      frame.addEventListener('load', function () { this.contentWindow.postMessage('{"event":"listening","id":1}', YT); });
      stage.appendChild(frame);
    } else {
      var im = el('img'); im.src = 'img/' + p.still; im.alt = ''; stage.appendChild(im);
      if (opens > Date.now()) lock(); else stage.appendChild(el('span', 'w-soon', 'Coming soon'));
    }
    if (remind) remind.hidden = !!p.yt;
    now.textContent = (p.label || 'Part ' + (i + 1)) + '. ' + p.title;
    [].forEach.call(list.children, function (li, k) { li.firstChild.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    rail.textContent = '';
    p.rail.forEach(function (r) {
      var c = el('div', 'w-card'), d = el('div'); var im = el('img'); im.src = r.img; im.alt = ''; im.loading = 'lazy'; if (r.square) { im.style.aspectRatio = '1'; im.style.height = 'auto'; } c.appendChild(im);
      d.appendChild(el('span', 'k', r.kick)); d.appendChild(el('b', '', r.title)); d.appendChild(el('p', '', r.text));
      if (r.preview) { var a = el('audio'); a.controls = true; a.preload = 'none'; a.src = r.preview; a.setAttribute('aria-label', 'Preview of ' + r.title); d.appendChild(a); }
      var g = el('a', 'w-go', r.cta); g.href = r.href; d.appendChild(g); c.appendChild(d); rail.appendChild(c);
    });
    next.hidden = i >= parts.length - 1; if (!next.hidden) next.textContent = 'Next: Part ' + (i + 2) + '. ' + parts[i + 1].title;
  }
  function go(i) { show(i); root.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  next.addEventListener('click', function () { go(cur + 1); });
  addEventListener('message', function (e) {
    if (!frame || e.origin !== YT || e.source !== frame.contentWindow) return;
    var m; try { m = JSON.parse(e.data); } catch (x) { return; }
    var s = m.event === 'onStateChange' ? m.info : m.info && m.info.playerState;
    if (s === 0) { if (cur < parts.length - 1) show(cur + 1); else end.hidden = false; }
  });
  function load() { fetch('watch.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
    parts = d.parts; gate = d.gate || ''; opens = Date.parse(d.opens || 0) || 0; list.textContent = '';
    parts.forEach(function (p, i) {
      var li = el('li'), b = el('button', 'w-part'); b.type = 'button'; var im = el('img'); im.src = 'img/' + p.still; im.alt = ''; b.appendChild(im);
      var s = el('span'); s.appendChild(el('small', '', p.label || 'Part ' + (i + 1))); s.appendChild(el('b', '', p.title)); s.appendChild(el('i', '', p.hook)); b.appendChild(s);
      b.addEventListener('click', function () { go(i); }); li.appendChild(b); list.appendChild(li);
    });
    show(0); if (gate && opens <= Date.now()) unlock();
  }); }
  load();
})();

/* 바른축의대 겨울 시즌 연출 (2026 겨울)
   - 첫 화면에 눈이 내리고, 로고·아치·가는 줄·바닥에 조금씩 쌓인다.
   - 연말까지는 섹션마다 크리스마스 소품이 놓인다 (season-props.js).
   - 날짜가 지나면 저절로 꺼진다. 당장 끄려면 index.html의 이 스크립트 한 줄을 지운다.
   - 미리보기: 주소 끝에 ?season=xmas (눈+빨강) / ?season=snow (눈만) / ?season=off */
(function () {
  'use strict';

  var SNOW_FROM  = new Date(2026, 11, 1);  // 12월 1일부터
  var XMAS_UNTIL = new Date(2027, 0, 1);   // 12월 31일까지 소품
  var SNOW_UNTIL = new Date(2027, 1, 1);   // 1월 31일까지 눈

  var forced = null;
  try { forced = new URLSearchParams(location.search).get('season'); } catch (e) {}
  var now = new Date();
  var snowOn = forced ? forced !== 'off' : (now >= SNOW_FROM && now < SNOW_UNTIL);
  var xmasOn = forced ? forced === 'xmas' : (now >= SNOW_FROM && now < XMAS_UNTIL);
  if (!snowOn) return;

  var hero = document.querySelector('.hero');
  if (!hero) return;

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SNOW = '#FFFFFF';

  /* ── 스타일 ─────────────────────────────────── */
  var css = document.createElement('style');
  css.textContent =
    '.season-snow{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none}' +
    '.season-toggle{position:absolute;right:14px;bottom:12px;z-index:3;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 10px;border:0;background:none;color:rgba(247,243,236,.66);font:500 12.5px/1 var(--sans);letter-spacing:-.01em;cursor:pointer;transition:color .2s}' +
    '.season-toggle:hover{color:var(--champagne)}' +
    '.season-toggle:focus-visible{outline:2px solid var(--champagne);outline-offset:-6px;border-radius:10px}' +
    '.season-toggle svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round}' +
    '.season-greet{display:flex;align-items:flex-end;gap:10px;margin-top:22px}' +
    '.season-greet img{flex:none}' +
    '@keyframes seasonIn{to{opacity:1}}';
  document.head.appendChild(css);

  /* ── 크리스마스 소품 (연말까지만 불러온다) ── */
  if (xmasOn) {
    var props = document.createElement('script');
    props.src = '/js/season-props.js';
    document.head.appendChild(props);
  }

  function seeded(n) { return function () { n = (n * 16807) % 2147483647; return (n & 0xffff) / 0x10000; }; }

  /* ── 눈 ─────────────────────────────────────── */
  var canvas = document.createElement('canvas');
  canvas.className = 'season-snow';
  canvas.setAttribute('aria-hidden', 'true');
  hero.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  // 쌓인 눈은 천천히 변하므로 다른 캔버스에 그려 두고 가끔만 다시 그린다 (매번 그리면 느린 기기에서 버벅인다)
  var pile = canvas.cloneNode(false), ptx = pile.getContext('2d'), pileAt = 0, fadingIn = false;
  hero.insertBefore(pile, canvas);

  var W = 0, H = 0, scale = 1, flakes = [], surfaces = [], colIndex = [];
  // 눈은 처음부터 PRE만큼 쌓여 있고, 거기서 천천히 더 쌓인다. stage: 0 바닥 → 1 아치 → 2 로고·가는 줄 (각자 화면에 나타난 뒤 눈도 나타난다)
  var PRE = 0.68, FADE = 900, stage = 0, born = {}, part = '';
  var grow0 = 0, intro = 0, paused = false, visible = true, raf = 0, last = 0, lastW = 0, lastH = 0;

  function size() {
    var r = hero.getBoundingClientRect();
    W = r.width; H = r.height;
    scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2600000 / Math.max(1, W * H)));
    scale = Math.max(1, scale);
    var fs = Math.min(scale, 1.5), cw = Math.round(W * fs), pw = Math.round(W * scale), ch = Math.round(H * fs), ph = Math.round(H * scale);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    if (pile.width !== pw || pile.height !== ph) { pile.width = pw; pile.height = ph; }
    ctx.setTransform(fs, 0, 0, fs, 0, 0); ptx.setTransform(scale, 0, 0, scale, 0, 0); pileAt = 0;
    var want = Math.round(Math.max(28, Math.min(96, W * H / 13000)));
    while (flakes.length < want) flakes.push(spawn({}, false));
    flakes.length = want;
  }

  function spawn(f, fromTop) {
    f.z = Math.random();
    f.x = Math.random() * (W + 60) - 30;
    f.y = fromTop ? -6 : Math.random() * H;
    f.py = f.y;
    f.r = 0.7 + f.z * 1.7;
    f.vy = 15 + f.z * 30;
    f.a = 0.28 + f.z * 0.62;
    f.ph = Math.random() * 6.283; f.sw = 5 + Math.random() * 13; f.fq = 0.3 + Math.random() * 0.5;
    return f;
  }

  function noise(seed) {
    var r = seeded(seed), p = [r() * 6.3, r() * 6.3, r() * 6.3];
    return function (x) { return 0.5 + 0.25 * Math.sin(x * 0.021 + p[0]) + 0.16 * Math.sin(x * 0.057 + p[1]) + 0.09 * Math.sin(x * 0.13 + p[2]); };
  }

  function addSurface(x0, ys, caps, deep) {
    var n = ys.length; if (n < 3) return;
    var s = { x0: x0, n: n, y: ys, cap: caps, base: new Float32Array(n), bump: new Float32Array(n), deep: deep || 0, born: born[part] };
    var nz = noise(x0 + n * 3);
    for (var i = 0; i < n; i++) s.base[i] = 0.72 + 0.28 * nz(x0 + i);
    surfaces.push(s);
    for (i = 0; i < n; i++) { var c = x0 + i; if (c >= 0 && c < colIndex.length) (colIndex[c] || (colIndex[c] = [])).push(s); }
  }

  /* 로고 그림 윗면: 같은 그림을 따로 그려, 세로줄마다 가장 위 점을 찾는다 */
  function maskSurfaces(el, hr, capRatio) {
    var box = el.getBoundingClientRect();
    if (box.width < 10 || box.height < 4) return;
    var S = 2, off = document.createElement('canvas');
    off.width = Math.ceil(box.width * S); off.height = Math.ceil(box.height * S);
    var c = off.getContext('2d', { willReadFrequently: true });
    c.scale(S, S);
    var unit = box.height;
    if (el.tagName !== 'IMG' || !el.complete || !el.naturalWidth) return;
    c.drawImage(el, 0, 0, box.width, box.height);
    var img;
    try { img = c.getImageData(0, 0, off.width, off.height).data; } catch (e) { return; }
    var cols = Math.floor(box.width), tops = new Float32Array(cols);
    for (var x = 0; x < cols; x++) {
      var px = Math.min(off.width - 1, Math.round((x + 0.5) * S)), top = -1;
      for (var y = 0; y < off.height; y++) { if (img[(y * off.width + px) * 4 + 3] > 110) { top = y / S; break; } }
      tops[x] = top;
    }
    var CAP = unit * capRatio, ox = Math.round(box.left - hr.left), oy = box.top - hr.top;
    var start = -1;
    for (x = 0; x <= cols; x++) {
      var ok = x < cols && tops[x] >= 0 && (start < 0 || Math.abs(tops[x] - tops[x - 1]) <= 1.6);
      if (ok && start < 0) start = x;
      if (!ok && start >= 0) {
        var L = x - start, ys = new Float32Array(L), caps = new Float32Array(L), capMax = Math.min(CAP, 0.6 + L * 0.3);
        for (var k = 0; k < L; k++) {
          ys[k] = oy + tops[start + k];
          var t = (2 * (k + 0.5) / L) - 1;
          var slope = Math.abs((tops[Math.min(cols - 1, start + k + 1)] - tops[Math.max(0, start + k - 1)]) / 2);
          caps[k] = capMax * Math.pow(1 - t * t, 0.6) * Math.max(0, 1 - slope / 1.1);
        }
        for (var pass = 0; pass < 2; pass++) for (k = 1; k < L - 1; k++) caps[k] = (caps[k - 1] + caps[k] * 2 + caps[k + 1]) / 4;
        addSurface(ox + start, ys, caps);
        start = (x < cols && tops[x] >= 0) ? x : -1;
      }
    }
  }

  function begin(name) { part = name; if (born[name] === undefined) born[name] = name === 'ground' ? -FADE : performance.now(); }

  function buildSurfaces() {
    surfaces = []; colIndex = new Array(Math.ceil(W) + 2);
    var hr = hero.getBoundingClientRect();

    // 상호 글자 위에는 쌓지 않는다: 작은 화면에서 '대'가 '태'처럼 읽혔다 (2026-12-23 확인)
    var symEl = hero.querySelector('.hero-sym');
    if (symEl && stage > 1) { begin('sym'); maskSurfaces(symEl, hr, 0.05); }

    // 아치 꼭대기: 경사가 완만한 가운데에만 쌓인다
    var arch = hero.querySelector('.h-arch');
    if (arch && stage > 0) {
      begin('arch');
      var ar = arch.getBoundingClientRect(), sx = ar.width / 340, sy = ar.height / 460;
      var x0 = Math.ceil(ar.left - hr.left + 1 * sx), x1 = Math.floor(ar.left - hr.left + 339 * sx);
      var ys = [], caps = [], first = -1, CAPA = Math.max(3.2, ar.width * 0.016);
      for (var x = x0; x <= x1; x++) {
        var xv = (x + 0.5 - (ar.left - hr.left)) / sx - 170, root = Math.sqrt(Math.max(0, 169 * 169 - xv * xv));
        var slope = root > 1 ? Math.abs((sy / sx) * xv / root) : 9;
        if (slope < 0.5) {
          if (first < 0) first = x;
          ys.push(ar.top - hr.top + (170 - root) * sy - 0.5);
          var q = slope / 0.5; caps.push(CAPA * (1 - q * q));
        }
      }
      if (first >= 0) addSurface(first, Float32Array.from(ys), Float32Array.from(caps));
    }

    // 약속 세 가지 위의 가는 줄
    var pts = hero.querySelector('.hero-points');
    if (pts && stage > 1) {
      begin('pts');
      var pr = pts.getBoundingClientRect(), n = Math.floor(pr.width), nz = noise(31);
      var ys2 = new Float32Array(n), caps2 = new Float32Array(n);
      for (var i = 0; i < n; i++) {
        ys2[i] = pr.top - hr.top + 0.5;
        var edge = Math.min(1, Math.min(i, n - 1 - i) / 14);
        caps2[i] = Math.max(0, nz(i * 1.7) - 0.4) * 7.5 * edge;
      }
      addSurface(Math.round(pr.left - hr.left), ys2, caps2);
    }

    // 바닥: 낮은 눈 둔덕
    begin('ground');
    var gw = Math.ceil(W), nz2 = noise(53), ys3 = new Float32Array(gw), caps3 = new Float32Array(gw);
    for (i = 0; i < gw; i++) { ys3[i] = H; caps3[i] = 3 + 9 * nz2(i * (900 / Math.max(900, W))); }
    addSurface(0, ys3, caps3, 4);
  }

  function hgt(s, i, g) { var v = s.cap[i] * g * s.base[i] + s.bump[i]; return v > s.cap[i] ? s.cap[i] : v; }

  function land(s, i) {
    for (var d = -5; d <= 5; d++) { var j = i + d; if (j >= 0 && j < s.n) s.bump[j] += 0.8 * (1 - Math.abs(d) / 6); }
  }

  // 돌려주는 값: 아직 나타나는 중인 눈이 있으면 true
  function drawPiles(g, t) {
    var k, s, i, a, fading = false;
    ptx.clearRect(0, 0, W, H);
    ptx.fillStyle = SNOW;
    for (k = 0; k < surfaces.length; k++) {
      s = surfaces[k]; var B = 0.7 + s.deep;
      a = reduce ? 1 : Math.max(0, Math.min(1, (t - s.born) / FADE));
      if (a < 1) fading = true;
      ptx.globalAlpha = a; ptx.beginPath();
      ptx.moveTo(s.x0, s.y[0] + B);
      ptx.lineTo(s.x0, s.y[0] - hgt(s, 0, g) * 0.4);
      for (i = 0; i < s.n; i++) ptx.lineTo(s.x0 + i + 0.5, s.y[i] - hgt(s, i, g));
      ptx.lineTo(s.x0 + s.n, s.y[s.n - 1] - hgt(s, s.n - 1, g) * 0.4);
      ptx.lineTo(s.x0 + s.n, s.y[s.n - 1] + B);
      for (i = s.n - 1; i >= 0; i--) ptx.lineTo(s.x0 + i + 0.5, s.y[i] + B);
      ptx.closePath(); ptx.fill();
    }
    return fading;
  }

  function frame(t) {
    raf = 0;
    var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    var g = PRE + (1 - PRE) * (1 - Math.exp(-Math.max(0, t - grow0) / 20000));
    intro += ((paused ? 0 : 1) - intro) * Math.min(1, dt * 1.6);
    ctx.clearRect(0, 0, W, H);
    if (intro > 0.01) {
      ctx.fillStyle = '#fff';
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.py = f.y; f.y += f.vy * dt; f.x += 5 * dt;
        var x = f.x + Math.sin(t / 1000 * f.fq + f.ph) * f.sw;
        if (f.z > 0.42 && !paused) {
          var list = colIndex[Math.round(x)];
          if (list) for (var k = 0; k < list.length; k++) {
            var s = list[k], j = Math.round(x) - s.x0, top = s.y[j] - hgt(s, j, g);
            if (s.cap[j] > 0.4 && f.py <= top && f.y >= top) { land(s, j); spawn(f, true); x = -99; break; }
          }
        }
        if (f.y > H + 6 || f.x > W + 40) { spawn(f, true); if (f.x > W) f.x -= W; continue; }
        if (x < -20) continue;
        ctx.globalAlpha = f.a * intro;
        ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 6.283); ctx.fill();
      }
    }
    if (fadingIn || t - pileAt > 400) { pileAt = t; fadingIn = drawPiles(g, t); }
    if (visible && !document.hidden && (intro > 0.01 || !paused || g < 0.995)) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  function rebuild() {
    size(); buildSurfaces();
    if (reduce) drawPiles(0.85, 0); else kick();
  }

  function reach(n) { if (n > stage) { stage = n; rebuild(); } }

  // 바닥 눈은 첫 화면이 뜨는 순간부터 쌓여 있다
  grow0 = performance.now();
  if (reduce) stage = 2;
  size(); buildSurfaces(); drawPiles(reduce ? 0.85 : PRE, grow0);
  // 아치 선이 실제로 다 그려진 순간 아치 위에도 (놓치면 아래 2단계에서 함께 나타난다)
  var line = hero.querySelector('.h-arch path');
  if (line && !reduce) line.addEventListener('animationend', function () { reach(1); });
  // 로고와 약속 세 줄은 떠오르는 움직임이 끝나야 자리를 잴 수 있다
  var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  ready.then(function () {
    if (reduce) { rebuild(); return; }
    var tries = 0;
    (function wait() {
      var pts = hero.querySelector('.hero-points');
      var shown = !pts || parseFloat(getComputedStyle(pts).opacity) > 0.98;
      if ((shown && performance.now() > 2000) || ++tries > 60) reach(2);
      else setTimeout(wait, 200);
    })();
  });
  if (!reduce) setTimeout(kick, 700);
  // 느린 기기에서 제목이 떠오르는 도중에 자리를 쟀다면, 다 떠오른 뒤 다시 잰다
  var h1 = hero.querySelector('h1'), sym = hero.querySelector('.hero-sym');
  if (h1) h1.addEventListener('animationend', function (e) { if (e.target === h1 && stage > 1) rebuild(); });
  if (reduce && sym && !sym.complete) sym.addEventListener('load', rebuild);

  var rz = 0;
  addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(function () {
      var r = hero.getBoundingClientRect();
      if (Math.abs(r.width - lastW) < 1 && Math.abs(r.height - lastH) < 1) return;
      lastW = r.width; lastH = r.height;
      rebuild();
    }, 180);
  });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) kick(); }).observe(hero);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });

  /* ── 멈춤 단추 (움직임을 줄인 기기에서는 처음부터 내리지 않으므로 두지 않는다) ── */
  if (!reduce) {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'season-toggle';
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5v13M2.4 4.75l11.2 6.5M13.6 4.75 2.4 11.25"/></svg><span>눈 멈추기</span>';
    btn.addEventListener('click', function () {
      paused = !paused;
      document.documentElement.classList.toggle('season-paused', paused); // 전구 깜빡임도 함께 멈춘다
      btn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      btn.lastChild.textContent = paused ? '눈 내리기' : '눈 멈추기';
      kick();
    });
    hero.appendChild(btn);
  }
})();

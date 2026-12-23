/* 바른축의대 크리스마스 소품 (season-winter.js가 12월에만 불러온다)
   - 소품은 '놓일 만한 자리'에만 둔다: 점선 위, 카드 모서리, 섹션 천장, 문 옆. 글자 칸에는 들어가지 않는다.
   - 모두 장식이라 누를 수 없고, 화면 낭독기도 읽지 않는다. */
(function () {
  'use strict';
  var C = { r: '#B23A2E', rd: '#8A2B22', rl: '#CF5A4B', g: '#2F5D4B', gd: '#234839', gl: '#5F9279', gh: '#8FB89F', c: '#D9BC8C', cd: '#B8955C', iv: '#FBF5EA', ivd: '#E6DAC4', w: '#FFFFFF', sh: '#DCE6E4', br: '#8A6242', brd: '#6B4A31' };
  var $ = function (s, p) { return (p || document).querySelector(s); };
  function rng(n) { return function () { n = (n * 16807) % 2147483647; return (n & 0xffff) / 0x10000; }; }
  function f(n) { return n.toFixed(1); }

  /* ── 그림 조각 ── */
  // 전나무 잎: 길을 따라 어두운 잎 → 밝은 잎 순서로 세 겹
  function fir(P, n, len, seed) {
    var r = rng(seed), out = '';
    [[C.gd, 2.4, 1.05, 1], [C.g, 2, 1, 1], [C.gl, 1.5, .85, .75], [C.gh, 1.1, .6, .3]].forEach(function (L) {
      var d = '', N = Math.round(n * L[3]);
      for (var i = 0; i < N; i++) {
        var p = P((i + r()) / N), s = r() < .5 ? -1 : 1, a = p[2] + s * (.35 + r() * .95), l = len * L[2] * (.65 + r() * .55), o = (r() - .5) * len * .35;
        d += 'M' + f(p[0] - Math.sin(p[2]) * o) + ' ' + f(p[1] + Math.cos(p[2]) * o) + 'l' + f(Math.cos(a) * l) + ' ' + f(Math.sin(a) * l);
      }
      out += '<path d="' + d + '" fill="none" stroke="' + L[0] + '" stroke-width="' + L[1] + '" stroke-linecap="round"/>';
    });
    return out;
  }
  function ball(x, y, r, col, dk) {
    return '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + r + '" fill="' + col + '"/>' +
      '<path d="M' + f(x + r * .5) + ' ' + f(y - r * .86) + 'A' + r + ' ' + r + ' 0 0 1 ' + f(x - r * .5) + ' ' + f(y + r * .86) + 'A' + f(r * 1.25) + ' ' + f(r * 1.25) + ' 0 0 0 ' + f(x + r * .5) + ' ' + f(y - r * .86) + 'Z" fill="' + dk + '" opacity=".55"/>' +
      '<ellipse cx="' + f(x - r * .36) + '" cy="' + f(y - r * .4) + '" rx="' + f(r * .2) + '" ry="' + f(r * .13) + '" transform="rotate(-40 ' + f(x - r * .36) + ' ' + f(y - r * .4) + ')" fill="#fff" opacity=".7"/>';
  }
  function berries(x, y, s) { return ball(x, y, 3.6 * s, C.r, C.rd) + ball(x + 5.6 * s, y + 2.6 * s, 3.2 * s, C.rl, C.r) + ball(x + 1.4 * s, y + 6 * s, 3 * s, C.r, C.rd); }
  // 리본 매듭: 가운데가 (0,0), 폭 약 60
  function bow(x, y, s, a, b, tails) {
    var side = function (m) {
      return '<g transform="scale(' + m + ' 1)">' +
        (tails === false ? '' : '<path d="M2 3 20 30 13.500 29.500 9.500 35 0 6Z" fill="' + b + '"/>') +
        '<path d="M0 0C7-13 25-18 29-9 32-1 27 9 19 9 11 9 5 5 0 0Z" fill="' + a + '"/><path d="M3 0C10-6 19-9 23-5 24 0 20 4 15 4 10 4 6 2 3 0Z" fill="' + b + '"/></g>';
    };
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + side(1) + side(-1) + '<rect x="-5" y="-5.500" width="10" height="11.500" rx="3.500" fill="' + a + '"/><path d="M-1.500-4.500v9M2-4v8" stroke="' + b + '" stroke-width="1" stroke-linecap="round"/></g>';
  }
  function gift(x, base, w, h, col, dk, rb, rbd, s) {
    var y = base - h, m = x + w / 2, t = w * .16;
    return '<rect x="' + (x + 2) + '" y="' + (y + 7) + '" width="' + (w - 4) + '" height="' + (h - 7) + '" rx="2" fill="' + col + '"/>' +
      '<rect x="' + f(x + w * .72) + '" y="' + (y + 7) + '" width="' + f(w * .28 - 2) + '" height="' + (h - 7) + '" rx="2" fill="' + dk + '" opacity=".5"/>' +
      '<rect x="' + f(m - t / 2) + '" y="' + (y + 7) + '" width="' + f(t) + '" height="' + (h - 7) + '" fill="' + rb + '"/>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="10" rx="2.500" fill="' + col + '"/><rect x="' + (x + 2) + '" y="' + (y + 10) + '" width="' + (w - 4) + '" height="2.500" fill="' + dk + '" opacity=".55"/>' +
      '<rect x="' + f(m - t / 2) + '" y="' + y + '" width="' + f(t) + '" height="10" fill="' + rb + '"/>' + bow(m, y - 1, s || w / 95, rb, rbd, false);
  }
  // 트리: 층마다 톱니 자락 + 눈 + 구슬. (x=가운데, base=바닥, h=키)
  function tree(x, base, h, seed, o) {
    o = o || {}; var r = rng(seed), W = h * .56, out = '', T = 4, top = base - h, bodyH = h * (o.pot ? .76 : .88), deco = '', snow = '';
    out += '<rect x="' + f(x - h * .03) + '" y="' + f(top + bodyH - 4) + '" width="' + f(h * .06) + '" height="' + f(h - bodyH + 2 - (o.pot ? h * .1 : 0)) + '" fill="' + C.brd + '"/>';
    if (o.pot) out += '<path d="M' + f(x - h * .1) + ' ' + f(base - h * .15) + 'h' + f(h * .2) + 'l' + f(-h * .022) + ' ' + f(h * .15) + 'h' + f(-h * .156) + 'Z" fill="' + C.r + '"/><path d="M' + f(x + h * .03) + ' ' + f(base - h * .15) + 'h' + f(h * .07) + 'l' + f(-h * .022) + ' ' + f(h * .15) + 'h' + f(-h * .05) + 'Z" fill="' + C.rd + '" opacity=".6"/><rect x="' + f(x - h * .115) + '" y="' + f(base - h * .165) + '" width="' + f(h * .23) + '" height="' + f(h * .038) + '" rx="1.500" fill="' + C.c + '"/>';
    for (var i = T - 1; i >= 0; i--) {
      var y0 = top + bodyH * (i * .19), y1 = top + bodyH * (.37 + i * .21), w = W * (.4 + i * .2) / 2, n = 5 + i, pts = [], j;
      for (j = 0; j <= n; j++) { var u = j / n * 2 - 1; pts.push([x + u * w, y1 - Math.abs(u) * Math.abs(u) * h * .022 + (r() - .5) * h * .012]); }
      var edge = '', st = w * 2 / n;
      for (j = 0; j < n; j++) edge += 'Q' + f((pts[j][0] + pts[j + 1][0]) / 2) + ' ' + f(Math.max(pts[j][1], pts[j + 1][1]) + st * .42) + ' ' + f(pts[j + 1][0]) + ' ' + f(pts[j + 1][1]);
      out += '<path d="M' + f(x) + ' ' + f(y0) + 'Q' + f(x - w * .35) + ' ' + f(y0 + (y1 - y0) * .66) + ' ' + f(pts[0][0]) + ' ' + f(pts[0][1]) + edge + 'Q' + f(x + w * .35) + ' ' + f(y0 + (y1 - y0) * .66) + ' ' + f(x) + ' ' + f(y0) + 'Z" fill="' + (i % 2 ? C.g : '#376B57') + '"/>';
      out += '<path d="M' + f(x) + ' ' + f(y0) + 'Q' + f(x + w * .35) + ' ' + f(y0 + (y1 - y0) * .66) + ' ' + f(x + w) + ' ' + f(pts[n][1]) + 'Q' + f(x + w * .55) + ' ' + f(y1 + st * .3) + ' ' + f(x + w * .3) + ' ' + f(y1) + 'Q' + f(x + w * .28) + ' ' + f(y0 + (y1 - y0) * .6) + ' ' + f(x) + ' ' + f(y0) + 'Z" fill="' + C.gd + '" opacity=".55"/>';
      // 눈: 가지 비탈의 바깥 절반을 따라 도톰하게 얹는다
      [-1, 1].forEach(function (m) {
        var up = '', dn = '', K = 9, t0 = m < 0 ? .5 : .66;
        for (var q = 0; q <= K; q++) {
          var t = t0 + (1 - t0) * q / K, v = 1 - t, X = 2 * v * t * w * .35 + t * t * w, Y = y0 + 2 * v * t * (y1 - y0) * .66 + t * t * (pts[0][1] - y0), th = h * .034 * Math.sin(Math.PI * Math.min(1, .12 + q / K * .8));
          up += (q ? 'L' : 'M') + f(x + m * X) + ' ' + f(Y - th * .35); dn = 'L' + f(x + m * (X - th * .55)) + ' ' + f(Y + th * (.75 + .25 * Math.sin(q * 2.3))) + dn;
        }
        snow += '<path d="' + up + dn + 'Z" fill="#fff" stroke="#fff" stroke-width="' + f(h * .008) + '" stroke-linejoin="round" opacity="' + (m < 0 ? 1 : .82) + '"/>';
      });
      if (!o.bare) for (j = 1; j < n; j += 2) deco += ball(pts[j][0] + st * .3, pts[j][1] - h * .02, +(h * .021).toFixed(1), (i + j) % 3 ? C.r : C.c, (i + j) % 3 ? C.rd : C.cd);
    }
    out += snow + deco;
    if (!o.bare) out += star(x, top - h * .005, h * .055);
    return out;
  }
  function star(x, y, r) { var d = ''; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + f(x + Math.cos(a) * q) + ' ' + f(y + Math.sin(a) * q); } return '<path d="' + d + 'Z" fill="' + C.c + '" stroke="' + C.c + '" stroke-width="1.500" stroke-linejoin="round"/>'; }
  // 소품이 놓인 자리의 눈
  function ground(x, w, y) { return '<path d="M' + x + ' ' + y + 'q' + f(w * .12) + '-6 ' + f(w * .3) + '-5t' + f(w * .3) + ' .500 ' + f(w * .4) + ' 4.500Z" fill="' + C.sh + '"/>'; }
  function sprig(x, y, a, l, seed) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ')">' + fir(function (u) { return [u * l, Math.sin(u * 2) * 4, .1]; }, Math.round(l * .9), 15, seed) + '</g>'; }

  function img(w, h, body, cls, vb) {
    var e = new Image(); e.className = 'sx ' + cls; e.alt = ''; e.setAttribute('aria-hidden', 'true'); e.decoding = 'async'; e.width = w; e.height = h;
    e.src = uri(w, h, body, vb); return e;
  }
  function uri(w, h, body, vb) { return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="' + (vb || '0 0 ' + w + ' ' + h) + '"' + (vb ? ' preserveAspectRatio="none"' : '') + '>' + body + '</svg>'); }

  /* ── 자리 잡기 스타일 ── */
  var css = document.createElement('style');
  css.textContent =
    '.sx{position:absolute;display:block;pointer-events:none;user-select:none;max-width:none;height:auto}img.sx{border-radius:0!important;box-shadow:none!important}' +
    // 첫 화면: 아치에 단 전구
    '.h-arch .sx-archlights{left:-8.8235%;top:-6.5217%;width:117.647%;height:113.0435%;z-index:0;opacity:0;will-change:opacity;animation:seasonIn 1.6s 2.6s ease forwards}' +
    '.sx-headline{position:absolute;left:0;right:0;top:0;z-index:-1;height:26px;background-repeat:repeat-x;background-position:0 0;background-size:640px 26px;pointer-events:none;clip-path:inset(0 100% 0 0);transition:clip-path .5s ease-in}.header.sx-lit .sx-headline{clip-path:inset(0 0 0 0);transition:clip-path 1.3s cubic-bezier(.3,.6,.3,1)}' +
    '.hero-band .sx-hello{display:flex;align-items:center;justify-content:center;gap:4px;margin-top:4px;font-size:15px;font-weight:500;line-height:30px;color:rgba(247,243,236,.86)}.hero-band .sx-lamp{position:static;flex:none}.hero-band .sx-lamp.l{transform:rotate(9deg)}.hero-band .sx-lamp.r{transform:rotate(-9deg)}' +
    '.h-arch .sx-tw0{animation:seasonIn 1.6s 2.6s ease forwards,sxGlow 3.6s 4.2s ease-in-out infinite alternate}.h-arch .sx-tw1{animation:seasonIn 1.6s 2.6s ease forwards,sxGlow 4.4s 4.2s ease-in-out infinite alternate-reverse}.season-paused .h-arch .sx-archlights{animation-play-state:paused}' +
    '.sx-host{position:relative}' +
    // 브랜드 사진
    '.story-photo .sx-corner{left:-34px;top:-34px;width:210px}' +
    // 시스템 7가지: 점선 위에 놓인 소품, 휴대폰 위 눈
    '.sx-shelf{bottom:0;height:128px;width:auto}.pt .sx-shelf{left:0}.pt:nth-child(even) .sx-shelf{left:auto;right:0}' +
    '.sx-grove{left:50%;bottom:100%;width:112px;margin-left:-56px}' +
    '.sx-cap{left:50%;top:-11px;width:min(338px,calc(100% + 8px));transform:translateX(-50%);z-index:2}' +
    '.system .sys-close{padding-top:84px}.sx-bow{left:50%;top:-38px;width:132px;margin-left:-66px}' +
    // 진행 절차: 제목을 감싸는 리스, 번호 구슬
    '.flow .section-head{position:relative;display:grid;place-content:center;min-height:520px;margin:-28px 0 40px}.flow .section-head>:not(.sx){position:relative;z-index:1}' +
    '.sx-wreath{left:50%;top:50%;width:580px;transform:translate(-50%,-48.300%);opacity:.86}' +
    '.st-no::before{content:"";position:absolute;left:50%;top:-10px;width:16px;height:10px;margin-left:-8px;border-radius:3px 3px 1px 1px;background:linear-gradient(90deg,#B8955C,#E7CFA4 45%,#B8955C)}' +
    '.st.on .st-no{background:radial-gradient(circle at 34% 28%,#C95345,#A83529 48%,#8A2B22);border-color:transparent;background-origin:border-box;color:#FFF6EA;box-shadow:0 10px 18px -8px rgba(94,26,20,.55)}' +
    '.st:nth-child(even).on .st-no{background:radial-gradient(circle at 34% 28%,#4B7F69,#2F5D4B 48%,#1F4033);background-origin:border-box;box-shadow:0 10px 18px -8px rgba(28,47,41,.6)}' +
    // 서비스: 카드 위 전구 줄
    '.service .section-head{margin-bottom:26px}.sx-lights{position:relative;height:72px;margin:-6px 0 -2px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 40px calc(100% - 40px),transparent);mask-image:linear-gradient(90deg,transparent,#000 40px calc(100% - 40px),transparent)}.sx-lights>*{position:absolute;inset:0;background-repeat:repeat-x;background-position:50% 0;background-size:270px 72px}.sx-lights i{animation:sxGlow 5s ease-in-out infinite alternate}.sx-lights i+i{animation-delay:-5s}.season-paused .sx-lights i{animation-play-state:paused}@keyframes sxGlow{from{opacity:.55}to{opacity:1}}' +
    // 후기·책임: 천장에서 내려온 장식
    '.sx-hang{top:0}.sx-hang.l{left:max(20px,calc(50% - 520px))}.sx-hang.r{right:max(20px,calc(50% - 520px))}' +
    '.reviews .sx-hang{width:150px}.guarantee .sx-hang{width:170px}' +
    // 가격: 선물이 된 추천 상품
    '.plan .sx-pbow{right:-20px;top:-26px;width:104px;transform:rotate(14deg)}.disc-wrap{position:relative}.sx-ongifts{right:30px;bottom:100%;height:74px;width:auto;margin-bottom:-1px}.disc-wrap{margin-top:92px}' +
    '.qs>.sx-corner2{position:absolute;right:-26px;top:-28px;width:170px;z-index:2}' +
    '.faq-sec{position:relative;padding-bottom:230px}.sx-forest{position:absolute;left:0;right:0;bottom:-1px;height:150px;background-repeat:repeat-x;background-position:50% 100%;background-size:900px 150px;pointer-events:none}' +
    '@media (max-width:760px){' +
        '.story-photo .sx-corner{left:-16px;top:-22px;width:140px}' +
      '.system .section-head{margin-bottom:58px}' +
      '.sx-cap,.pt:not(.sx-m) .sx-shelf{display:none}.pt.sx-m{padding-bottom:92px}.sx-shelf{height:62px}' +
      '.system .sys-close{padding-top:66px}.sx-bow{top:-30px;width:104px;margin-left:-52px}' +
      '.flow .section-head{min-height:320px;margin:-20px 0 30px}.sx-wreath{width:366px}' +
      '.st-no::before{width:13px;height:8px;top:-8px;margin-left:-6.500px}' +
      '.sx-lights{height:58px}.sx-lights>*{background-size:217.500px 58px}' +
      '.reviews .sx-hang{width:78px}.guarantee .sx-hang{width:74px}.sx-hang.l{left:8px}.sx-hang.r{right:8px}' +
      '.plan .sx-pbow{right:-12px;top:-22px;width:84px}.sx-ongifts{height:62px;right:18px}' +
      '.qs>.sx-corner2{right:-14px;top:-20px;width:112px}' +
      '.faq-sec{padding-bottom:170px}.sx-forest{height:104px;background-size:624px 104px}' +
    '}' +
    '@media (prefers-reduced-motion:reduce){.h-arch .sx{animation:none;opacity:1}.sx-headline{transition:none!important}.sx-lights i{animation:none}}';
  document.head.appendChild(css);

  /* ── 1. 첫 화면: 원래 아치 선에 빨강·노랑 전구를 단다 (간격·크기·기울기 불규칙) ── */
  var arch = $('.hero .h-arch');
  if (arch) {
    var arc = Math.PI * 169, r1 = rng(23), S0 = -262, S1 = arc + 262, s = S0, n = 0;
    var tone = [['#B5281C', '#FF5A3C', '#FFE0D0'], ['#E3A02F', '#FFC04D', '#FFF6DA']];
    // 그림 파일로 넣으면 첫 장면 도중에 그리느라 멈칫한다 → 캔버스에 미리 한 번만 그려 두고 투명도만 움직인다
    var K = Math.min(window.devicePixelRatio || 1, 2) * arch.offsetWidth / 340, pen = [0, 1, 2].map(function (i) {
      var e = document.createElement('canvas'); e.className = 'sx sx-archlights' + (i < 2 ? ' sx-tw' + i : ''); e.setAttribute('aria-hidden', 'true');
      e.width = Math.round(400 * K); e.height = Math.round(520 * K); arch.insertBefore(e, arch.children[1 + i] || null); return e.getContext('2d');
    });
    var radial = function (c, y, r, stops) { var g = c.createRadialGradient(0, y, 0, 0, y, r); stops.forEach(function (q) { g.addColorStop(q[0], q[1]); }); return g; };
    var rgba = function (k, o) { return (k ? 'rgba(255,192,77,' : 'rgba(255,90,60,') + o + ')'; };
    while (s <= S1) {
      // s: 왼쪽 기둥 y=170 지점이 0. 음수는 왼쪽 기둥 아래, arc를 넘으면 오른쪽 기둥 아래. 전구는 아치 바깥쪽을 향한다
      var x, y, a, t = s / 169;
      if (s < 0) { x = 1; y = 170 - s; a = 90; } else if (s > arc) { x = 339; y = 170 + s - arc; a = -90; }
      else { x = 170 + Math.cos(Math.PI + t) * 169; y = 170 + Math.sin(Math.PI + t) * 169; a = 90 + t * 180 / Math.PI; }
      a = (a + (r1() - .5) * 34) * Math.PI / 180;
      var z = (.7 + r1() * .24) * K, c = n % 2, h = pen[r1() < .5 ? 0 : 1], b = pen[2];
      [h, b].forEach(function (q) { q.setTransform(z * Math.cos(a), z * Math.sin(a), -z * Math.sin(a), z * Math.cos(a), (x + 30) * K, (y + 30) * K); });
      h.fillStyle = radial(h, 9, 20, [[0, rgba(c, .7)], [.2, rgba(c, .36)], [.5, rgba(c, .11)], [1, rgba(c, 0)]]); h.fillRect(-20, -11, 40, 40);
      b.fillStyle = '#A08A5F'; b.fillRect(-2.1, -1, 4.2, 4.6);
      b.fillStyle = radial(b, 9.6, 7.6, [[0, tone[c][2]], [.34, tone[c][1]], [1, tone[c][0]]]);
      b.beginPath(); b.moveTo(-3, 3.5); b.lineTo(3, 3.5); b.bezierCurveTo(5.9, 8.2, 3.6, 13.4, 0, 15.8); b.bezierCurveTo(-3.6, 13.4, -5.9, 8.2, -3, 3.5); b.fill();
      s += 34 + r1() * 24; n++;
    }
  }

  /* ── 1-0. 헤더: 아치가 화면에서 사라지면, 그 전구가 헤더 맨 위에 왼쪽부터 켜진다 (글자·단추 뒤) ── */
  var head = $('.header');
  if (head && arch && 'IntersectionObserver' in window) {
    // 640px 한 마디. 걸린 자리와 처짐, 전구 간격을 모두 다르게 해 줄을 손으로 건 것처럼 보이게 한다
    var pins = [[0, 0], [138, 2.8], [262, 2.2], [418, 3.6], [530, 2.2], [640, 2.8]], cord = 'M0 .5', bulbs = '', hue2 = [['#B5281C', '#FF5A3C', '#FFE0D0'], ['#D9932A', '#FFBE45', '#FFF6DA']], hd = '<defs>', q;
    for (q = 0; q < 2; q++) hd += '<radialGradient id="b' + q + '" cx=".5" cy=".5" r=".62"><stop offset="0" stop-color="' + hue2[q][2] + '"/><stop offset=".36" stop-color="' + hue2[q][1] + '"/><stop offset="1" stop-color="' + hue2[q][0] + '"/></radialGradient><radialGradient id="g' + q + '"><stop offset="0" stop-color="' + hue2[q][1] + '" stop-opacity=".55"/><stop offset=".45" stop-color="' + hue2[q][1] + '" stop-opacity=".16"/><stop offset="1" stop-color="' + hue2[q][1] + '" stop-opacity="0"/></radialGradient>';
    for (q = 1; q < pins.length; q++) cord += 'Q' + (pins[q - 1][0] + pins[q][0]) / 2 + ' ' + (.5 + pins[q][1] * 2) + ' ' + pins[q][0] + ' .5';
    [[34, 8], [97, -10], [171, 6], [226, -7], [297, 9], [352, -4], [396, -12], [463, 7], [507, -9], [571, 5], [615, -8]].forEach(function (b, n) {
      for (var k = 1; pins[k][0] < b[0]; k++); // 이 전구가 달린 줄 마디
      var t = (b[0] - pins[k - 1][0]) / (pins[k][0] - pins[k - 1][0]), y = .5 + pins[k][1] * 4 * t * (1 - t), c = n % 2;
      if (n === 10) c = 1;
      bulbs += '<g transform="translate(' + b[0] + ' ' + f(y) + ') rotate(' + b[1] + ') scale(.72)"><circle cy="6" r="10" fill="url(#g' + c + ')"/><rect x="-1.300" y="-.6" width="2.600" height="3" rx=".7" fill="#A08A5F"/><path d="M-1.900 2.200h3.800c1.800 3 .4 6.300-1.900 7.800-2.300-1.500-3.700-4.800-1.900-7.800Z" fill="url(#b' + c + ')"/></g>';
    });
    var line = document.createElement('div'); line.className = 'sx-headline'; line.setAttribute('aria-hidden', 'true');
    line.style.backgroundImage = 'url("' + uri(640, 26, hd + '</defs><path d="' + cord + '" fill="none" stroke="' + C.cd + '" stroke-width=".8"/>' + bulbs) + '")';
    head.appendChild(line);
    new IntersectionObserver(function (es) { head.classList.toggle('sx-lit', !es[es.length - 1].isIntersecting); }, { rootMargin: '-64px 0px 0px 0px' }).observe(arch);
  }

  /* ── 1-1. 첫 화면 바로 아래 초록 띠: 원래 문구 밑에 연말 인사. 기다리지 않고 처음부터 보인다 ── */
  var band = $('.hero-band');
  if (band) {
    var lamp = function (id, dk, md, lt) {
      var e = img(26, 30, '<defs><radialGradient id="g"><stop offset="0" stop-color="' + md + '" stop-opacity=".6"/><stop offset=".45" stop-color="' + md + '" stop-opacity=".16"/><stop offset="1" stop-color="' + md + '" stop-opacity="0"/></radialGradient><radialGradient id="b" r=".62"><stop offset="0" stop-color="' + lt + '"/><stop offset=".34" stop-color="' + md + '"/><stop offset="1" stop-color="' + dk + '"/></radialGradient></defs><circle cx="13" cy="16" r="13" fill="url(#g)"/><rect x="11.200" y="7" width="3.600" height="4" rx="1" fill="#A08A5F"/><path d="M10.500 10.800h5c2.400 3.900.5 8.200-2.500 10.200-3-2-4.900-6.300-2.500-10.200Z" fill="url(#b)"/>', 'sx-lamp ' + id);
      return e;
    };
    var hi = document.createElement('span'); hi.className = 'sx-hello';
    hi.appendChild(lamp('l', '#B5281C', '#FF5A3C', '#FFE0D0')); hi.appendChild(document.createTextNode('따뜻한 연말 보내세요')); hi.appendChild(lamp('r', '#E3A02F', '#FFC04D', '#FFF6DA'));
    band.appendChild(hi);
  }

  // 아래 섹션 소품: 첫 장면이 끝난 뒤 한 번에 한 섹션씩 만든다 (첫 화면이 멈칫하지 않게)
  function corner(flip) {
    var b = sprig(58, 56, 4, 128, 3) + sprig(56, 58, 82, 104, 9) + sprig(56, 56, 38, 74, 21) + ball(88, 82, 13, C.r, C.rd) + ball(66, 100, 9, C.c, C.cd) + berries(112, 62, 1.15) + bow(56, 54, 1.05, C.r, C.rd);
    return flip ? '<g transform="translate(210 0) scale(-1 1)">' + b + '</g>' : b;
  }
  var jobs = [];
  /* ── 2. 브랜드 사진 모서리의 전나무 가지 ── */
  jobs.push(function () {
  var ph = $('.story-photo'); if (ph) { ph.classList.add('sx-host'); ph.appendChild(img(210, 180, corner(), 'sx-corner')); }
  });

  /* ── 3. 시스템 7가지: 점선 위 소품 ── */
  jobs.push(function () {
  function envelope(x, b) {
    return '<g transform="rotate(-7 ' + (x + 48) + ' ' + b + ')"><rect x="' + x + '" y="' + (b - 66) + '" width="98" height="64" rx="4" fill="' + C.iv + '" stroke="' + C.ivd + '" stroke-width="1.500"/><path d="M' + (x + 2) + ' ' + (b - 64) + 'l47 36 47-36" fill="#F3E9D6" stroke="' + C.ivd + '" stroke-width="1.500" stroke-linejoin="round"/>' + ball(x + 49, b - 31, 9.5, C.r, C.rd) + '</g>';
  }
  function cane(x, b, h, s) {
    var d = 'M' + x + ' ' + b + 'V' + (b - h) + 'a' + 11 * s + ' ' + 11 * s + ' 0 0 1 ' + 22 * s + ' 0v' + 5 * s;
    return '<path d="' + d + '" fill="none" stroke="' + C.ivd + '" stroke-width="' + 9.4 * s + '" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#fff" stroke-width="' + 7.8 * s + '" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="' + C.r + '" stroke-width="' + 7.8 * s + '" stroke-dasharray="' + 6 * s + ' ' + 7 * s + '"/>';
  }
  function deer(x, b) { // 빨간 코 사슴, 옆모습
    return '<g transform="translate(' + x + ' ' + (b - 124) + ')">' +
      '<g fill="' + C.brd + '"><path d="M34 84h7l-1 40h-6ZM74 82h7l2 42h-6Z"/></g>' +
      '<path d="M22 68C22 55 34 51 48 52 60 53 68 50 73 40L88 46C89 60 88 78 80 86 70 93 38 94 28 87 23 82 22 76 22 68Z" fill="' + C.br + '"/><path d="M34 88c10 5 32 5 42 0 -4 6-38 6-42 0Z" fill="' + C.iv + '" opacity=".75"/>' +
      '<g fill="' + C.br + '"><path d="M26 82h8l-1 42h-6ZM66 84h8l1 40h-6Z"/></g><g fill="#3A2A1F"><path d="M27 119h6.400v5H27ZM34 119h6.400v5H34ZM68.500 119h6.500v5h-6.500ZM76.500 119h6.500v5h-6.500Z"/></g>' +
      '<path d="M23 66c-7-2-9-8-7-12 5 1 9 5 10 9Z" fill="' + C.iv + '"/>' +
      '<g fill="none" stroke="' + C.cd + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M79 26C75 16 70 14 68 4M74 16 63 13M85 25C85 15 90 12 91 2M87 14l10-4"/></g>' +
      '<path d="M73 27c-7-4-12-2-14 1 4 4 9 5 14 4Z" fill="' + C.brd + '"/><path d="M71 42C68 30 74 23 83 23c8 0 12 4 17 8 6 4 10 6 9 11-1 6-9 7-17 6-4 0-6 2-7 4Z" fill="' + C.br + '"/>' +
      '<circle cx="90" cy="33" r="2.100" fill="#2B1D14"/><circle cx="108.500" cy="38" r="5" fill="' + C.r + '"/><circle cx="107" cy="36.300" r="1.300" fill="#fff" opacity=".8"/>' +
      '<path d="M69 44c6 6 14 8 21 6l-1 8c-8 2-17 0-23-6Z" fill="' + C.r + '"/><path d="M74 54l9 3-2 19-9-2Z" fill="' + C.rd + '"/></g>';
  }
  function snowman(x, b) {
    return '<path d="M' + (x - 24) + ' ' + (b - 60) + 'l-17-13M' + (x + 24) + ' ' + (b - 60) + 'l17-15" stroke="' + C.brd + '" stroke-width="2.600" stroke-linecap="round"/><circle cx="' + x + '" cy="' + (b - 31) + '" r="32" fill="#fff" stroke="' + C.sh + '" stroke-width="2"/><circle cx="' + x + '" cy="' + (b - 78) + '" r="22" fill="#fff" stroke="' + C.sh + '" stroke-width="2"/>' +
      '<path d="M' + (x - 21) + ' ' + (b - 64) + 'q21 13 42 0l1 8q-22 13-44 0Z" fill="' + C.r + '"/><path d="M' + (x + 8) + ' ' + (b - 56) + 'l10-2 3 24-10 1Z" fill="' + C.rd + '"/>' +
      '<g fill="#2B2B2B"><circle cx="' + (x - 7) + '" cy="' + (b - 82) + '" r="2.200"/><circle cx="' + (x + 8) + '" cy="' + (b - 82) + '" r="2.200"/><circle cx="' + (x - 3) + '" cy="' + (b - 40) + '" r="2.400"/><circle cx="' + (x - 3) + '" cy="' + (b - 28) + '" r="2.400"/></g><path d="M' + x + ' ' + (b - 77) + 'l15 3.500-15 2.500Z" fill="#D07A3A"/>' +
      '<rect x="' + (x - 22) + '" y="' + (b - 99) + '" width="44" height="5" rx="2.500" fill="' + C.gd + '"/><path d="M' + (x - 14) + ' ' + (b - 98) + 'v-21h28v21Z" fill="' + C.g + '"/><rect x="' + (x - 14) + '" y="' + (b - 105) + '" width="28" height="6" fill="' + C.r + '"/>';
  }
  function candle(x, b, h, w) { return '<circle cx="' + (x + w / 2) + '" cy="' + (b - h - 13) + '" r="27" fill="url(#cg)"/><rect x="' + x + '" y="' + (b - h) + '" width="' + w + '" height="' + h + '" rx="3" fill="' + C.iv + '"/><rect x="' + (x + w * .68) + '" y="' + (b - h) + '" width="' + w * .32 + '" height="' + h + '" rx="3" fill="' + C.ivd + '"/><path d="M' + (x + w / 2) + ' ' + (b - h) + 'v-6" stroke="#5B564E" stroke-width="1.500"/><path d="M' + (x + w / 2) + ' ' + (b - h - 23) + 'c6 7 6 16 0 17-6-1-6-10 0-17Z" fill="#E9A94B"/>'; }
  var shelves = [
    [200, ground(0, 198, 128) + tree(56, 126, 116, 5) + gift(98, 126, 44, 38, C.r, C.rd, C.c, C.cd) + gift(146, 126, 36, 28, C.c, C.cd, C.r, C.rd)],
    [180, ground(0, 178, 128) + envelope(16, 126) + cane(134, 125, 48, 1)],
    [170, ground(0, 168, 128) + deer(22, 126)],
    [170, ground(0, 168, 128) + gift(22, 126, 74, 50, C.g, C.gd, C.c, C.cd) + gift(34, 71, 48, 34, C.r, C.rd, C.iv, C.ivd) + gift(106, 126, 44, 36, C.c, C.cd, C.r, C.rd)],
    [170, ground(0, 168, 128) + snowman(62, 126) + tree(132, 126, 62, 8, { bare: true })],
    [170, '<defs><radialGradient id="cg"><stop offset="0" stop-color="#FFD07A" stop-opacity=".6"/><stop offset=".4" stop-color="#FFD88F" stop-opacity=".22"/><stop offset="1" stop-color="#FFE2AC" stop-opacity="0"/></radialGradient></defs>' + ground(0, 168, 128) + candle(46, 122, 66, 24) + candle(78, 122, 44, 26) + sprig(26, 118, -4, 100, 4) + berries(58, 112, 1.2) + berries(108, 113, 1)],
    [190, ground(0, 188, 128) + tree(40, 126, 76, 3, { bare: true }) + tree(94, 126, 118, 7) + tree(150, 126, 60, 9, { bare: true })]
  ];
  document.querySelectorAll('.pts > .pt').forEach(function (pt, k) {
    var s = shelves[k]; if (!s) return;
    pt.classList.add('sx-host'); if (k === 0 || k === 2 || k === 5) pt.classList.add('sx-m'); pt.appendChild(img(s[0], 128, s[1], 'sx-shelf'));
    var m = $('.pt-mock', pt), phone = m && $('.ph', m);
    if (phone && phone.parentNode === m) { m.classList.add('sx-host'); m.appendChild(img(338, 46, '<path d="M3 45C3 20 18 9 44 7 70 1 86 6 108 5 134 0 158 7 184 5 214 1 236 8 262 5 284 3 296 6 306 9 324 14 335 26 335 45 331 36 325 32 319 30 314 23 304 22 292 22 284 28 274 21 262 21 246 21 240 27 226 24 210 19 196 21 180 22 168 28 154 21 140 21 122 20 112 28 98 24 84 19 70 21 48 22 34 22 26 26 21 32 12 32 6 38 3 45Z" fill="#EDF3F2"/><path d="M21 32C26 26 34 22 48 22 70 21 84 19 98 24 112 28 122 20 140 21 154 21 168 28 180 22 196 21 210 19 226 24 240 27 246 21 262 21 274 21 284 28 292 22 304 22 314 23 319 30" fill="none" stroke="#C9D8D5" stroke-width="3" stroke-linecap="round"/><path d="M3 45C3 20 18 9 44 7 70 1 86 6 108 5 134 0 158 7 184 5 214 1 236 8 262 5 284 3 296 6 306 9 324 14 335 26 335 45" fill="none" stroke="' + C.sh + '" stroke-width="1.500"/>', 'sx-cap')); }
  });
  // 제목 아래 점선 위: 눈 덮인 작은 나무 세 그루
  var pts = $('.system .pts');
  if (pts) { pts.classList.add('sx-host'); pts.appendChild(img(112, 34, ground(4, 104, 34) + tree(38, 32, 21, 6, { bare: true }) + tree(57, 32.5, 30, 7, { bare: true }) + tree(75, 32, 17, 9, { bare: true }), 'sx-grove')); }
  var close = $('.sys-close'); if (close) { close.classList.add('sx-host'); close.appendChild(img(132, 90, bow(66, 38, 1.95, C.r, C.rd), 'sx-bow')); }
  });

  /* ── 4. 진행 절차 제목을 감싸는 큰 리스 ── */
  jobs.push(function () {
  var fh = $('.flow .section-head');
  if (fh) {
    // 가는 고리 하나에, 왼쪽 아래와 오른쪽 위에만 가지를 얹는다
    var R = 232, at = function (deg) { var a = deg * Math.PI / 180; return [290 + Math.cos(a) * R, 290 + Math.sin(a) * R, a + Math.PI / 2]; };
    var spray = function (from, to, len, seed) { // 가운데가 도톰하고 양 끝으로 갈수록 가늘어진다
      var out = '', K = 7, k, m = (from + to) / 2, half = (to - from) / 2;
      for (k = 0; k < K; k++) {
        var u0 = -1 + 2 * k / K, u1 = -1 + 2 * (k + 1) / K, th = 1 - Math.pow(Math.abs((u0 + u1) / 2), 1.6) * .62;
        out += fir((function (p, q) { return function (u) { var v = p + (q - p) * u, z = at(m + v * half); if (v < 0) z[2] += Math.PI; return z; }; })(u0, u1), Math.round((to - from) * 1.15 / K * th + 5), len * th, seed + k);
      }
      return out;
    };
    var w = '<circle cx="290" cy="290" r="' + R + '" fill="none" stroke="' + C.c + '" stroke-width="1.500"/><circle cx="290" cy="290" r="' + (R - 5) + '" fill="none" stroke="' + C.c + '" stroke-width=".8" opacity=".55"/>';
    w += spray(84, 176, 19, 17) + spray(-62, -22, 14, 31);
    [[108, .9], [130, 1.5], [153, 1], [-42, 1.15]].forEach(function (b) { var q = at(b[0]); w += berries(q[0] - 3, q[1] - 3, b[1]); });
    fh.appendChild(img(580, 600, w, 'sx-wreath'));
  }
  });

  /* ── 5. 서비스 카드 위 전구 줄 ── */
  jobs.push(function () {
  var cards = $('.svc-cards');
  if (cards) {
    var B = [[22, 0], [67.5, 1], [113, 2], [157, 1], [202.5, 0], [248, 2]];
    var hue = [['#B5281C', '#F4614A', '#FFDCCB'], ['#E9B14E', '#FFD27A', '#FFF8E2'], ['#2F7A5B', '#7CCBA2', '#E9FBEF']]; // 유리 / 번지는 빛 / 가운데 빛
    var by = function (x) { var t = (x % 135) / 135; return 14 + 76 * t * (1 - t); };
    var wire = '<defs>', glow = ['<defs>', '<defs>'], k;
    for (k = 0; k < 3; k++) {
      wire += '<radialGradient id="b' + k + '" cx=".5" cy=".46" r=".62"><stop offset="0" stop-color="' + hue[k][2] + '"/><stop offset=".3" stop-color="' + hue[k][1] + '"/><stop offset="1" stop-color="' + hue[k][0] + '"/></radialGradient>';
      var gd = '<radialGradient id="g' + k + '"><stop offset="0" stop-color="' + hue[k][1] + '" stop-opacity=".62"/><stop offset=".22" stop-color="' + hue[k][1] + '" stop-opacity=".34"/><stop offset=".55" stop-color="' + hue[k][1] + '" stop-opacity=".1"/><stop offset="1" stop-color="' + hue[k][1] + '" stop-opacity="0"/></radialGradient>';
      glow[0] += gd; glow[1] += gd;
    }
    wire += '</defs><path d="M0 14Q67.500 52 135 14Q202.500 52 270 14" fill="none" stroke="' + C.gd + '" stroke-width="1.300"/>'; glow[0] += '</defs>'; glow[1] += '</defs>';
    B.forEach(function (b, i) {
      var y = by(b[0]);
      glow[i % 2] += '<circle cx="' + b[0] + '" cy="' + f(y + 11) + '" r="22" fill="url(#g' + b[1] + ')"/>';
      wire += '<rect x="' + (b[0] - 2.2) + '" y="' + f(y - .5) + '" width="4.400" height="5" rx="1.200" fill="' + C.gd + '"/><path d="M' + (b[0] - 3.2) + ' ' + f(y + 4.5) + 'h6.400c3 5 .6 10.500-3.200 13-3.800-2.500-6.200-8-3.200-13Z" fill="url(#b' + b[1] + ')"/>';
    });
    var lt = document.createElement('div'); lt.className = 'sx-lights'; lt.setAttribute('aria-hidden', 'true');
    [glow[0], glow[1], wire].forEach(function (g, i) { var l = document.createElement(i < 2 ? 'i' : 'b'); l.style.backgroundImage = 'url("' + uri(270, 72, g) + '")'; lt.appendChild(l); });
    cards.parentNode.insertBefore(lt, cards);
  }
  });

  /* ── 6. 천장에서 내려온 장식: 후기=양말, 책임=구슬 ── */
  jobs.push(function () {
  function stocking(x, y, col, dk) {
    return '<path d="M' + (x + 17) + ' 0V' + y + '" stroke="' + C.cd + '" stroke-width="1.400"/><g transform="translate(' + x + ' ' + y + ')"><path d="M3 10h29v36c0 6 4 9 12 12 10 4 9 18-3 18H20C9 76 3 69 3 58Z" fill="' + col + '"/><path d="M3 52c9 1 15 9 14 24C8 74 3 67 3 58Z" fill="' + dk + '"/><path d="M42 57c11 3 11 19-1 19h-5c-2-8 0-15 6-19Z" fill="' + dk + '"/><rect x="-1" y="0" width="37" height="15" rx="6" fill="' + C.iv + '" stroke="' + C.ivd + '" stroke-width="1.200"/></g>';
  }
  function hang(sec, l, r, w, h) { var s = $(sec); if (!s) return; s.classList.add('sx-host'); s.appendChild(img(w, h, l, 'sx-hang l')); s.appendChild(img(w, h, r, 'sx-hang r')); }
  hang('.reviews', stocking(14, 62, C.r, C.rd) + stocking(86, 26, C.g, C.gd), stocking(14, 26, C.g, C.gd) + stocking(86, 62, C.r, C.rd), 150, 150);
  function drop(x, y, r, a, b) { return '<path d="M' + x + ' 0V' + (y - r - 5) + '" stroke="' + C.c + '" stroke-width="1.200" opacity=".7"/><rect x="' + (x - 4) + '" y="' + (y - r - 6) + '" width="8" height="8" rx="2" fill="' + C.c + '"/>' + ball(x, y, r, a, b); }
  hang('.guarantee', drop(30, 122, 19, C.r, C.rd) + drop(82, 66, 14, C.c, C.cd) + star(130, 104, 13) + '<path d="M130 0V92" stroke="' + C.c + '" stroke-width="1.200" opacity=".7"/>',
    star(40, 104, 13) + '<path d="M40 0V92" stroke="' + C.c + '" stroke-width="1.200" opacity=".7"/>' + drop(88, 66, 14, C.c, C.cd) + drop(140, 122, 19, C.r, C.rd), 170, 150);
  });

  /* ── 7. 가격: 추천 상품에 리본, 할인 상자 위에 선물 ── */
  jobs.push(function () {
  var best = $('.plan.featured'); if (best) best.appendChild(img(104, 78, bow(52, 32, 1.55, C.r, C.rd), 'sx-pbow'));
  var disc = $('.disc-wrap'); if (disc) disc.appendChild(img(176, 74, gift(8, 74, 56, 40, C.r, C.rd, C.c, C.cd) + gift(70, 74, 46, 52, C.g, C.gd, C.iv, C.ivd) + gift(122, 74, 44, 32, C.c, C.cd, C.r, C.rd), 'sx-ongifts'));
  });

  /* ── 8. 예상 견적 카드 모서리 ── */
  jobs.push(function () {
  var qs = $('#wiz'); if (qs) qs.appendChild(img(210, 180, corner(true), 'sx-corner2'));
  });

  /* ── 9. 자주 묻는 질문 아래 눈 덮인 숲 → 바닥글로 이어진다 ── */
  jobs.push(function () {
  var faq = $('.faq-sec');
  if (faq) {
    var fo = '', far = rng(77), x;
    for (x = 20; x < 900; x += 58) { var hh = 44 + far() * 34; fo += '<g opacity=".34">' + tree(Math.min(870, Math.max(30, x + far() * 16)), 138, hh, 3 + x, { bare: true }) + '</g>'; }
    fo += tree(74, 146, 104, 5, { bare: true }) + tree(150, 147, 70, 6, { bare: true }) + tree(330, 147, 82, 7, { bare: true }) + tree(610, 147, 74, 9, { bare: true }) + tree(690, 146, 116, 5) + tree(790, 147, 86, 12, { bare: true });
    fo += '<path d="M0 138C90 124 170 142 270 137S430 126 520 135 700 144 780 134 860 134 900 138V150H0Z" fill="#fff"/>';
    var fd = document.createElement('div'); fd.className = 'sx-forest'; fd.setAttribute('aria-hidden', 'true'); fd.style.backgroundImage = 'url("' + uri(900, 150, fo) + '")'; faq.appendChild(fd);
  }
  });

  /* ── 10. 바닥글 인사말 ── */
  jobs.push(function () {
  var foot = $('.footer .container > div');
  if (foot) {
    var gr = document.createElement('p'); gr.className = 'season-greet';
    var t = img(40, 56, tree(20, 55, 50, 5), 'sx-greet'); t.style.cssText = 'position:static;width:40px'; gr.appendChild(t); gr.appendChild(document.createTextNode('따뜻한 연말 보내세요.')); foot.appendChild(gr);
  }
  });

  var started = false, idle = window.requestIdleCallback ? function (g) { requestIdleCallback(g, { timeout: 400 }); } : function (g) { setTimeout(g, 60); };
  function next() { var g = jobs.shift(); if (!g) return; g(); idle(next); }
  function start() { if (started) return; started = true; removeEventListener('scroll', start); idle(next); }
  addEventListener('scroll', start, { passive: true }); // 먼저 내려 보는 사람은 기다리지 않는다
  if (scrollY > 10 || location.hash) start(); else setTimeout(start, Math.max(0, 5200 - performance.now()));
})();

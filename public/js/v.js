/* 바른 축의대 방문 분석 — 쿠키 없음, 개인 식별 정보 없음 */
(function () {
  // 운영자 기기 제외: 주소 끝에 ?notrack=1 을 붙여 한 번 열면 이 기기는 집계하지 않음 (?notrack=0 으로 해제)
  try {
    var nt = new URLSearchParams(location.search).get('notrack');
    if (nt === '1') localStorage.setItem('bareun_nt', '1');
    if (nt === '0') localStorage.removeItem('bareun_nt');
    if (localStorage.getItem('bareun_nt') === '1') return;
  } catch (e) {}
  var END = (document.currentScript && document.currentScript.dataset.endpoint) || '/api/e';
  var sid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  var q = [], timer = 0;

  function send(list, beacon) {
    var qs = new URLSearchParams(location.search);
    var utm = [qs.get('utm_source'), qs.get('utm_medium'), qs.get('utm_campaign')].filter(Boolean).join('/');
    var body = JSON.stringify({ sid: sid, path: location.pathname, ref: document.referrer || '', utm: utm, ev: list });
    if (beacon && navigator.sendBeacon) { navigator.sendBeacon(END, new Blob([body], { type: 'text/plain' })); return; }
    fetch(END, { method: 'POST', body: body, keepalive: true, mode: 'cors', headers: { 'content-type': 'text/plain' } }).catch(function () {});
  }
  function push(t, n, v) {
    q.push({ t: t, n: n, v: v });
    clearTimeout(timer); timer = setTimeout(flush, 1500);
  }
  function flush(beacon) { if (q.length) { send(q.splice(0, 20), beacon); } }

  // 1) 방문
  send([{ t: 'pv' }]);

  // 2) 섹션 도달 (섹션이 화면 가운데 선에 닿으면 한 번만 — 화면보다 훨씬 긴 섹션도 잡힌다)
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { push('sec', e.target.id); io.unobserve(e.target); } });
    }, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });
    document.querySelectorAll('main section[id]').forEach(function (s) { io.observe(s); });
  }

  // 3) 행동
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('a, button');
    if (!el) return;
    var href = el.getAttribute('href') || '', name = null;
    if (href.indexOf('tel:') === 0) name = 'tel';
    else if (href.indexOf('pf.kakao.com') > -1) name = 'kakao';
    else if (el.classList.contains('q-btn') && !el.disabled) name = 'quote_kakao';
    else if (el.id === 'tab-contact' || el.id === 'tab-quote' || el.id === 'tab-faq') name = el.id.replace('-', '_');
    else if (el.classList.contains('rv-card')) name = 'review';
    else if (href.indexOf('blog.naver.com') > -1) name = 'blog';
    else if (href === '#quote') name = 'cta_quote';
    else if (href === '#contact') name = 'tab_contact';
    else if (href === '#pricing') name = 'cta_pricing';
    if (name) push('click', name);
  }, true);
  document.addEventListener('toggle', function (e) {
    if (e.target.tagName === 'DETAILS' && e.target.open && e.target.closest('#faq')) push('click', 'faq');
  }, true);

  // 4) 머문 시간 (화면을 보고 있던 시간만)
  var shown = document.visibilityState === 'visible' ? Date.now() : 0, acc = 0;
  function leave() {
    if (shown) { acc += Date.now() - shown; shown = 0; }
    if (acc > 500) { q.push({ t: 'leave', v: acc }); acc = 0; }
    flush(true);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') leave(); else shown = Date.now();
  });
  window.addEventListener('pagehide', leave);
})();

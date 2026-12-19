// 바른 축의대 방문 분석 (홈페이지와 분리된 Worker)
// POST /api/e   : 홈페이지에서 보내는 방문 이벤트 수집 (쿠키·IP 저장 없음)
// GET  /        : 대시보드 (관리자 비밀번호 로그인)
// GET  /api/stats?days=7 | ?start=YYYY-MM-DD&end=YYYY-MM-DD (env=test 는 테스트 서버 기록), POST /login, GET /logout
// GET/POST /api/ip : 본 서버 통계에서 뺄 운영자 IP 관리
// 테스트 서버(TEST_ORIGINS)에서 온 기록은 env='test'로 따로 쌓여 본 서버 통계에 섞이지 않는다.

const TYPES = new Set(['pv', 'sec', 'click', 'leave']);
// 'process' 는 예전 페이지의 진행 절차 id (지금은 'flow'). 지난 기록 때문에 남겨 둔다.
const SECTIONS = new Set(['top', 'story', 'solution', 'flow', 'process', 'service', 'reviews', 'pricing', 'guarantee', 'reserve', 'faq']);
const CLICKS = new Set(['tel', 'kakao', 'quote_kakao', 'tab_contact', 'tab_quote', 'tab_faq', 'faq', 'cta_quote', 'cta_pricing', 'blog', 'review']);
const BOT = /bot|crawl|spider|slurp|yeti|daum(oa)?|bingpreview|headless|lighthouse|pagespeed|preview|facebookexternalhit|kakaotalk-scrap|python|curl|wget|httpclient|monitor/i;
const KEEP_DAYS = 400; // 약 13개월 보관 후 자동 삭제
const SESSION_DAYS = 30;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;
    try {
      if (p === '/api/e') return await collect(request, env, ctx);
      if (p === '/login' && request.method === 'POST') return await login(request, env);
      if (p === '/logout') return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': 'ba_s=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict' } });
      const ok = await authorized(request, env);
      if (p === '/api/stats') return ok ? await stats(url, env) : json({ error: 'unauthorized' }, 401);
      if (p === '/api/ip') return ok ? await ips(request, env) : json({ error: 'unauthorized' }, 401);
      if (!ok) return loginPage(url.searchParams.has('e'));
      const res = await env.ASSETS.fetch(request);
      const h = new Headers(res.headers);
      h.set('x-robots-tag', 'noindex, nofollow');
      h.set('cache-control', 'no-store');
      return new Response(res.body, { status: res.status, headers: h });
    } catch (err) {
      console.error(err);
      return json({ error: 'server' }, 500);
    }
  },
};

// ---------- 수집 ----------
async function collect(request, env, ctx) {
  const origin = request.headers.get('origin') || '';
  const allowed = [...list_(env.ALLOWED_ORIGINS), ...list_(env.TEST_ORIGINS)];
  const cors = allowed.includes(origin) ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'vary': 'origin' } : {};
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  if (!cors['access-control-allow-origin']) return new Response(null, { status: 403 });
  const done = new Response(null, { status: 204, headers: cors });
  const ua = request.headers.get('user-agent') || '';
  if (!ua || BOT.test(ua)) return done;

  const text = await request.text();
  if (text.length > 4000) return new Response(null, { status: 413 });
  let body;
  try { body = JSON.parse(text); } catch { return new Response(null, { status: 400 }); }
  const sid = clean(body.sid, 24);
  if (!sid || !/^[a-z0-9]+$/i.test(sid)) return new Response(null, { status: 400 });
  const list = Array.isArray(body.ev) ? body.ev.slice(0, 20) : [];

  const now = Date.now();
  const day = kstDay(now);
  const ip = request.headers.get('cf-connecting-ip') || '';
  const envName = list_(env.TEST_ORIGINS).includes(origin) ? 'test' : 'prod';
  if (envName === 'prod' && ip && await env.DB.prepare('SELECT 1 FROM excluded_ips WHERE key = ?').bind(ipKey(ip)).first()) return done; // 운영자 IP는 기록하지 않음
  const salt = env.ANALYTICS_SALT || 'bareun-dev-salt';
  const vid = (await sha256(`${salt}|${day}|${ip}|${ua}`)).slice(0, 20); // 날마다 바뀌어 다른 날과 연결되지 않음
  const device = /iPad|Tablet|(Android(?!.*Mobile))/i.test(ua) ? 'tablet' : /Mobi|iPhone|Android/i.test(ua) ? 'mobile' : 'desktop';
  const region = clean(request.cf && request.cf.region, 40);
  const path = clean(body.path, 80) || '/';

  let source = null, ref = null, utm = null;
  const rows = [];
  for (const e of list) {
    const type = clean(e && e.t, 8);
    if (!TYPES.has(type)) continue;
    let name = clean(e.n, 40), value = null;
    if (type === 'sec' && !SECTIONS.has(name)) continue;
    if (type === 'click' && !CLICKS.has(name)) continue;
    if (type === 'leave') { value = Math.max(0, Math.min(30 * 60 * 1000, Math.round(Number(e.v) || 0))); name = null; }
    if (type === 'pv') {
      name = null;
      ref = refHost(body.ref, origin);
      utm = clean(body.utm, 60);
      source = ref === 'self' ? 'internal' : classify(ref, utm);
      if (source === 'direct') source = inApp(ua) || source; // 앱 안 브라우저는 이전 주소를 안 넘기는 일이 많다
      if (ref === 'self') ref = null;
    }
    rows.push([now, day, vid, sid, type, name, path, type === 'pv' ? source : null, type === 'pv' ? ref : null, type === 'pv' ? utm : null, device, region, value, envName]);
  }
  if (rows.length) {
    const stmt = env.DB.prepare('INSERT INTO events (ts, day, vid, sid, type, name, path, source, ref, utm, device, region, value, env) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
    await env.DB.batch(rows.map(r => stmt.bind(...r)));
    if (Math.random() < 0.01) ctx.waitUntil(env.DB.prepare('DELETE FROM events WHERE day < ?').bind(kstDay(now - KEEP_DAYS * 864e5)).run());
  }
  return done;
}

function refHost(ref, self) {
  if (!ref) return null;
  try {
    const h = new URL(ref).hostname.replace(/^www\./, '');
    return h === new URL(self).hostname.replace(/^www\./, '') ? 'self' : h.slice(0, 80);
  } catch { return null; }
}

// 이전 주소가 비어 있을 때, 브라우저 정보(UA)에 남는 앱 이름으로 보완한다.
function inApp(ua) {
  if (/KAKAOTALK/i.test(ua)) return 'kakao_talk';
  if (/Instagram/i.test(ua)) return 'instagram';
  if (/NAVER\(inapp/i.test(ua)) return 'naver_app';
  if (/Barcelona/i.test(ua)) return 'threads';
  if (/FBAN|FBAV/i.test(ua)) return 'facebook';
  if (/DaumApps/i.test(ua)) return 'daum_search';
  return null;
}

// 유입 경로 분류. 꼬리표(utm)가 있으면 그것을 먼저 보고, 없으면 이전 사이트 주소(도메인)로 나눈다.
// 이름을 바꾸면 대시보드(public/index.html)의 GROUPS 표도 함께 고친다.
function classify(host, utm) {
  if (utm) {
    const u = utm.toLowerCase();
    if (u.includes('littly')) return 'littly'; // 리틀리는 이전 주소를 넘기지 않아(noreferrer) 링크에 붙인 utm으로만 구분된다
    if (u.includes('insta') || /^ig(\/|$)/.test(u)) return 'instagram';
    if (u.includes('channel')) return 'kakao_channel';
    if (u.includes('kakao')) return 'kakao_talk';
    if (u.includes('blog')) return 'naver_blog';
    if (u.includes('place')) return 'naver_place';
    if (u.includes('youtube')) return 'youtube';
    if (u.includes('thread')) return 'threads';
    return 'campaign';
  }
  if (!host) return 'direct';
  const rules = [
    [/^m\.search\.naver\.com$/, 'naver_search_m'],
    [/^search\.naver\.com$/, 'naver_search_pc'],
    [/^m\.blog\.naver\.com$/, 'naver_blog_m'],
    [/(^|\.)blog\.naver\.com$/, 'naver_blog_pc'],
    [/^m\.place\.naver\.com$/, 'naver_place_m'],
    [/^pcmap\.place\.naver\.com$|(^|\.)place\.naver\.com$/, 'naver_place_pc'],
    [/(^|\.)map\.naver\.com$|naver\.me$/, 'naver_map'],
    [/(^|\.)cafe\.naver\.com$/, 'naver_cafe'],
    [/^talk\.naver\.com$/, 'naver_talk'],
    [/(^|\.)booking\.naver\.com$/, 'naver_booking'],
    [/^link\.naver\.com$/, 'naver_link'],
    [/^(m\.)?naver\.com$/, 'naver_main'],
    [/naver\.com$/, 'naver_etc'],
    [/instagram\.com$/, 'instagram'],
    [/(^|\.)litt\.ly$/, 'littly'],
    [/threads\.(net|com)$/, 'threads'],
    [/facebook\.com$|fb\.me$/, 'facebook'],
    [/youtube\.com$|youtu\.be$/, 'youtube'],
    [/^t\.co$|(^|\.)x\.com$|twitter\.com$/, 'x'],
    [/tiktok\.com$/, 'tiktok'],
    [/^pf\.kakao\.com$/, 'kakao_channel'],
    [/(^|\.)map\.kakao\.com$|kko\.to$/, 'kakao_map'],
    [/search\.daum\.net$/, 'daum_search'],
    [/cafe\.daum\.net$/, 'daum_cafe'],
    [/kakao\.com$|kakaocdn|daum\.net$/, 'kakao_daum'],
    [/chatgpt\.com$|openai\.com$/, 'ai_chatgpt'],
    [/perplexity\.ai$/, 'ai_perplexity'],
    [/gemini\.google\.com$/, 'ai_gemini'],
    [/claude\.ai$/, 'ai_claude'],
    [/copilot\.microsoft\.com$/, 'ai_copilot'],
    [/(^|\.)google\./, 'google'],
    [/bing\.com$/, 'bing'],
    [/yahoo\.|duckduckgo\.com$|zum\.com$|nate\.com$/, 'search_etc'],
  ];
  for (const [re, s] of rules) if (re.test(host)) return s;
  return 'other';
}

// ---------- 통계 ----------
async function stats(url, env) {
  const now = Date.now(), today = kstDay(now);
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const qs = url.searchParams.get('start'), qe = url.searchParams.get('end');
  let days, start, end;
  if (qs && qe && ISO.test(qs) && ISO.test(qe) && !isNaN(Date.parse(qs)) && !isNaN(Date.parse(qe)) && qs <= qe) {
    end = qe > today ? today : qe;
    start = qs > end ? end : qs;
    days = Math.round((Date.parse(end) - Date.parse(start)) / 864e5) + 1;
    if (days > KEEP_DAYS) { days = KEEP_DAYS; start = shiftDay(end, -(days - 1)); }
  } else {
    days = [1, 7, 30, 90].includes(Number(url.searchParams.get('days'))) ? Number(url.searchParams.get('days')) : 7;
    end = today; start = shiftDay(end, -(days - 1));
  }
  const pEnd = shiftDay(start, -1), pStart = shiftDay(start, -days);
  const envName = url.searchParams.get('env') === 'test' ? 'test' : 'prod';
  const db = env.DB;
  const q = (sql, ...b) => db.prepare(sql).bind(envName, ...b);
  const CONTACT = `type='click' AND name IN ('tel','kakao','quote_kakao')`;

  const summary = `SELECT COUNT(DISTINCT CASE WHEN type='pv' THEN vid END) AS visitors,
      COUNT(DISTINCT CASE WHEN type='pv' THEN sid END) AS visits,
      SUM(CASE WHEN type='pv' THEN 1 ELSE 0 END) AS pageviews,
      SUM(CASE WHEN type='leave' THEN value ELSE 0 END) AS engaged,
      COUNT(DISTINCT CASE WHEN type='sec' AND name='pricing' THEN sid END) AS pricing,
      COUNT(DISTINCT CASE WHEN ${CONTACT} THEN sid END) AS contacts
    FROM events WHERE env = ? AND day BETWEEN ? AND ?`;

  // 하루만 볼 때는 시간대별(한국 시간), 그 밖에는 날짜별로 묶는다.
  const unit = days === 1 ? 'hour' : 'day';
  const K = unit === 'hour' ? `strftime('%H', ts / 1000 + 32400, 'unixepoch')` : 'day';

  // 유입 경로의 세부 이름: 꼬리표 링크는 꼬리표(utm, 예: naver/powerlink/A), 기타 사이트는 도메인
  const DETAIL = `CASE WHEN p.source='campaign' THEN p.utm WHEN p.source='other' THEN p.ref END`;

  const [cur, prev, series, seriesSources, funnel, sources, contactSources, contactFirst, clicks, devices, regions, pages] = await db.batch([
    q(summary, start, end),
    q(summary, pStart, pEnd),
    q(`SELECT ${K} AS k,
        COUNT(DISTINCT CASE WHEN type='pv' THEN vid END) AS visitors,
        COUNT(DISTINCT CASE WHEN type='pv' THEN sid END) AS visits,
        COUNT(DISTINCT CASE WHEN type='sec' AND name='pricing' THEN sid END) AS pricing,
        COUNT(DISTINCT CASE WHEN ${CONTACT} THEN sid END) AS contacts,
        COUNT(DISTINCT CASE WHEN type='click' AND name='tel' THEN sid END) AS tel,
        COUNT(DISTINCT CASE WHEN type='click' AND name IN ('kakao','quote_kakao') THEN sid END) AS kakao
      FROM events WHERE env = ? AND day BETWEEN ? AND ? GROUP BY k ORDER BY k`, start, end),
    q(`SELECT ${K} AS k, source AS name, COUNT(DISTINCT sid) AS n FROM events WHERE env = ? AND type='pv' AND day BETWEEN ? AND ? GROUP BY k, source`, start, end),
    q(`SELECT name, COUNT(DISTINCT sid) AS n FROM events WHERE env = ? AND type='sec' AND day BETWEEN ? AND ? GROUP BY name`, start, end),
    // 기타 사이트는 도메인별, 꼬리표 링크는 꼬리표별로 한 번 더 나눈다
    q(`SELECT source AS name, CASE WHEN source='other' THEN ref WHEN source='campaign' THEN utm END AS detail, COUNT(DISTINCT sid) AS n
        FROM events WHERE env = ? AND type='pv' AND day BETWEEN ? AND ? GROUP BY source, detail ORDER BY n DESC LIMIT 80`, start, end),
    // 문의(전화·카톡)를 누른 방문이 어느 경로로 들어왔는지 — 이번 방문 기준
    q(`SELECT p.source AS name, ${DETAIL} AS detail, COUNT(DISTINCT c.sid) AS n
        FROM events c JOIN events p ON p.sid = c.sid AND p.env = c.env AND p.type='pv' AND p.source IS NOT NULL
        WHERE c.env = ? AND c.type='click' AND c.name IN ('tel','kakao','quote_kakao') AND c.day BETWEEN ? AND ? GROUP BY p.source, ${DETAIL}`, start, end),
    // 같은 문의를 그날 처음 들어온 경로로 다시 센다 — 첫 유입 기준.
    // 방문자 값(vid)은 하루마다 바뀌므로 '같은 날, 같은 기기·회선'의 첫 방문까지만 이어진다.
    // 사이트 안 이동(internal)은 들어온 경로가 아니라서 건너뛰고, 못 찾으면 그 방문 자신의 경로를 쓴다.
    q(`WITH c AS (
          SELECT sid, MIN(vid) AS vid, MIN(day) AS day FROM events
          WHERE env = ? AND type='click' AND name IN ('tel','kakao','quote_kakao') AND day BETWEEN ? AND ? GROUP BY sid),
        f AS (
          SELECT c.sid, COALESCE(
            (SELECT p.id FROM events p WHERE p.env = ? AND p.type='pv' AND p.day = c.day AND p.vid = c.vid AND p.source IS NOT NULL AND p.source <> 'internal' ORDER BY p.ts, p.id LIMIT 1),
            (SELECT p.id FROM events p WHERE p.sid = c.sid AND p.type='pv' AND p.source IS NOT NULL ORDER BY p.ts, p.id LIMIT 1)) AS pid
          FROM c)
        SELECT p.source AS name, ${DETAIL} AS detail, COUNT(*) AS n FROM f JOIN events p ON p.id = f.pid GROUP BY p.source, ${DETAIL}`, start, end, envName),
    q(`SELECT name, COUNT(*) AS n, COUNT(DISTINCT sid) AS visits FROM events WHERE env = ? AND type='click' AND day BETWEEN ? AND ? GROUP BY name ORDER BY n DESC`, start, end),
    q(`SELECT device AS name, COUNT(DISTINCT sid) AS n FROM events WHERE env = ? AND type='pv' AND day BETWEEN ? AND ? GROUP BY device ORDER BY n DESC`, start, end),
    q(`SELECT COALESCE(region,'') AS name, COUNT(DISTINCT sid) AS n FROM events WHERE env = ? AND type='pv' AND day BETWEEN ? AND ? GROUP BY region ORDER BY n DESC LIMIT 8`, start, end),
    q(`SELECT path AS name, COUNT(*) AS n FROM events WHERE env = ? AND type='pv' AND day BETWEEN ? AND ? GROUP BY path ORDER BY n DESC LIMIT 6`, start, end),
  ]);

  return json({
    env: envName, range: { days, start, end, prevStart: pStart, prevEnd: pEnd, today }, unit,
    current: cur.results[0], previous: prev.results[0],
    series: series.results, seriesSources: seriesSources.results,
    funnel: funnel.results, sources: sources.results, contactSources: contactSources.results, contactFirst: contactFirst.results,
    clicks: clicks.results, devices: devices.results, regions: regions.results, pages: pages.results,
  }, 200, { 'cache-control': 'no-store' });
}

// ---------- 운영자 IP 제외 ----------
// GET: 지금 접속한 IP와 제외 목록 · POST {action:'add', label} 지금 IP 추가 · POST {action:'remove', key}
async function ips(request, env) {
  const ip = request.headers.get('cf-connecting-ip') || '';
  const key = ip ? ipKey(ip) : '';
  if (request.method === 'POST') {
    if (!(request.headers.get('content-type') || '').includes('application/json')) return json({ error: 'bad request' }, 400);
    let body; try { body = await request.json(); } catch { return json({ error: 'bad request' }, 400); }
    if (body.action === 'add' && key) {
      await env.DB.prepare('INSERT OR REPLACE INTO excluded_ips (key, label, created) VALUES (?,?,?)').bind(key, clean(body.label, 30), Date.now()).run();
    } else if (body.action === 'remove' && typeof body.key === 'string') {
      await env.DB.prepare('DELETE FROM excluded_ips WHERE key = ?').bind(body.key.slice(0, 64)).run();
    } else return json({ error: 'bad request' }, 400);
  }
  const { results } = await env.DB.prepare('SELECT key, label, created FROM excluded_ips ORDER BY created DESC').all();
  return json({ current: key, excluded: results.some(r => r.key === key), list: results }, 200, { 'cache-control': 'no-store' });
}
// IPv4는 그대로, IPv6는 앞 64비트(가정·휴대폰 회선 하나)로 묶는다.
function ipKey(ip) {
  if (!ip.includes(':')) return ip;
  const [h, t] = ip.split('::');
  const a = h ? h.split(':') : [], b = t ? t.split(':') : [];
  const full = t === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
  return full.slice(0, 4).map(x => parseInt(x || '0', 16).toString(16)).join(':') + '::/64';
}

// ---------- 관리자 로그인 ----------
// 비밀번호(ADMIN_PASSWORD 비밀값)가 맞으면 30일짜리 서명 쿠키를 준다. 방문자에게는 쿠키를 쓰지 않는다.
async function hmac(env, text) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('ba|' + (env.ADMIN_PASSWORD || '') + '|' + (env.ANALYTICS_SALT || '')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function authorized(request, env) {
  const host = new URL(request.url).hostname;
  if (env.DEV_NO_AUTH === '1' && (host === 'localhost' || host === '127.0.0.1')) return true;
  if (!env.ADMIN_PASSWORD) return false;
  const m = (request.headers.get('cookie') || '').match(/(?:^|;\s*)ba_s=(\d+)\.([a-f0-9]{64})/);
  if (!m || Number(m[1]) < Date.now()) return false;
  return same(m[2], await hmac(env, m[1]));
}
async function login(request, env) {
  const form = await request.formData();
  const pw = String(form.get('pw') || '');
  await new Promise(r => setTimeout(r, 400)); // 무차별 대입 지연
  if (!env.ADMIN_PASSWORD || !same(await hmac(env, 'pw:' + pw), await hmac(env, 'pw:' + env.ADMIN_PASSWORD))) {
    return new Response(null, { status: 303, headers: { location: '/?e' } });
  }
  const exp = String(Date.now() + SESSION_DAYS * 864e5);
  const cookie = `ba_s=${exp}.${await hmac(env, exp)}; Path=/; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; Secure; SameSite=Strict`;
  return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': cookie } });
}
function loginPage(err) {
  const html = `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>로그인 | 바른 축의대 방문 분석</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F7F3EC;font-family:-apple-system,'Apple SD Gothic Neo',sans-serif;color:#2B2B2B}
form{background:#FFFDF9;border:1px solid #EEE7DB;border-radius:12px;padding:28px;width:min(340px,88vw)}h1{font-size:17px;color:#1F3D33;margin:0 0 18px}
input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:12px;border:1px solid #D9CFBF;border-radius:8px;background:#fff}
button{margin-top:12px;width:100%;font:inherit;font-weight:700;padding:12px;border:0;border-radius:8px;background:#1F3D33;color:#F7F3EC;cursor:pointer}
p{color:#B4532A;font-size:13px;margin:10px 0 0}</style></head><body>
<form method="post" action="/login"><h1>바른 축의대 · 방문 분석</h1><input type="password" name="pw" placeholder="관리자 비밀번호" autocomplete="current-password" required autofocus><button>들어가기</button>${err ? '<p>비밀번호가 맞지 않습니다.</p>' : ''}</form></body></html>`;
  return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
}

// ---------- 도구 ----------
function clean(v, max) {
  if (typeof v !== 'string') return null;
  const s = v.replace(/[\u0000-\u001f]/g, '').trim();
  return s ? s.slice(0, max) : null;
}
function list_(v) { return String(v || '').split(',').map(s => s.trim()).filter(Boolean); }
function kstDay(ms) { return new Date(ms + 9 * 3600e3).toISOString().slice(0, 10); }
function shiftDay(day, n) { return new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
async function sha256(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });
}

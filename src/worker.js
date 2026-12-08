// 바른 축의대 — 정적 사이트 + 자체 방문 분석
// /api/e      : 방문 이벤트 수집 (공개, 쿠키·IP 저장 없음)
// /api/stats  : 통계 조회 (Cloudflare Access 로그인 필요)
// /admin      : 대시보드 화면 (Cloudflare Access 로그인 필요)
// 나머지 주소 : public/ 정적 파일

const TYPES = new Set(['pv', 'sec', 'click', 'leave']);
const SECTIONS = new Set(['top', 'story', 'solution', 'service', 'process', 'reviews', 'pricing', 'guarantee', 'reserve']);
const CLICKS = new Set(['tel', 'kakao', 'quote_kakao', 'tab_contact', 'tab_quote', 'tab_faq', 'faq', 'cta_quote', 'cta_pricing', 'blog', 'review']);
const BOT = /bot|crawl|spider|slurp|yeti|daum(oa)?|bingpreview|headless|lighthouse|pagespeed|preview|facebookexternalhit|kakaotalk-scrap|python|curl|wget|httpclient|monitor/i;
const KEEP_DAYS = 400; // 약 13개월 보관 후 자동 삭제

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;
    try {
      if (p === '/api/e') return await collect(request, env, ctx);
      if (p === '/api/stats') {
        if (!(await authorized(request, env))) return json({ error: 'unauthorized' }, 401);
        return await stats(url, env);
      }
      if (p === '/admin' || p.startsWith('/admin/')) {
        if (!(await authorized(request, env))) return new Response('로그인이 필요합니다.', { status: 401, headers: { 'content-type': 'text/plain; charset=utf-8' } });
        const res = await env.ASSETS.fetch(request);
        const h = new Headers(res.headers);
        h.set('x-robots-tag', 'noindex, nofollow');
        h.set('cache-control', 'no-store');
        return new Response(res.body, { status: res.status, headers: h });
      }
    } catch (err) {
      console.error(err);
      return json({ error: 'server' }, 500);
    }
    return env.ASSETS.fetch(request);
  },
};

// ---------- 수집 ----------
async function collect(request, env, ctx) {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const ua = request.headers.get('user-agent') || '';
  if (!ua || BOT.test(ua)) return new Response(null, { status: 204 });
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return new Response(null, { status: 403 });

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
      ref = refHost(body.ref, request.url);
      utm = clean(body.utm, 60);
      source = ref === 'self' ? 'internal' : classify(ref, utm);
      if (ref === 'self') ref = null;
    }
    rows.push([now, day, vid, sid, type, name, path, type === 'pv' ? source : null, type === 'pv' ? ref : null, type === 'pv' ? utm : null, device, region, value]);
  }
  if (rows.length) {
    const stmt = env.DB.prepare('INSERT INTO events (ts, day, vid, sid, type, name, path, source, ref, utm, device, region, value) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)');
    await env.DB.batch(rows.map(r => stmt.bind(...r)));
    if (Math.random() < 0.01) ctx.waitUntil(env.DB.prepare('DELETE FROM events WHERE day < ?').bind(kstDay(now - KEEP_DAYS * 864e5)).run());
  }
  return new Response(null, { status: 204 });
}

function refHost(ref, self) {
  if (!ref) return null;
  try {
    const h = new URL(ref).hostname.replace(/^www\./, '');
    return h === new URL(self).hostname.replace(/^www\./, '') ? 'self' : h.slice(0, 80);
  } catch { return null; }
}

function classify(host, utm) {
  if (utm) {
    const u = utm.toLowerCase();
    if (u.includes('insta')) return 'instagram';
    if (u.includes('kakao')) return 'kakao';
    if (u.includes('blog')) return 'naver_blog';
    if (u.includes('place')) return 'naver_place';
    return 'campaign';
  }
  if (!host) return 'direct';
  const rules = [
    [/^(m\.)?search\.naver\.com$/, 'naver_search'],
    [/(^|\.)blog\.naver\.com$/, 'naver_blog'],
    [/(map|place|pcmap\.place|m\.place)\.naver\.com$|naver\.me$/, 'naver_place'],
    [/(^|\.)cafe\.naver\.com$/, 'naver_cafe'],
    [/naver\.com$/, 'naver_etc'],
    [/instagram\.com$/, 'instagram'],
    [/kakao\.com$|kakaocdn|daum\.net$/, 'kakao_daum'],
    [/(^|\.)google\./, 'google'],
    [/bing\.com$/, 'bing'],
    [/chatgpt\.com$|openai\.com$|perplexity\.ai$|gemini\.google|copilot\.microsoft|claude\.ai$/, 'ai'],
    [/youtube\.com$|youtu\.be$/, 'youtube'],
    [/facebook\.com$|threads\.net$/, 'sns_etc'],
  ];
  for (const [re, s] of rules) if (re.test(host)) return s;
  return 'other';
}

// ---------- 통계 ----------
async function stats(url, env) {
  const days = [1, 7, 30, 90].includes(Number(url.searchParams.get('days'))) ? Number(url.searchParams.get('days')) : 7;
  const now = Date.now();
  const end = kstDay(now), start = kstDay(now - (days - 1) * 864e5);
  const pEnd = kstDay(now - days * 864e5), pStart = kstDay(now - (2 * days - 1) * 864e5);
  const db = env.DB;
  const q = (sql, ...b) => db.prepare(sql).bind(...b);

  const summary = `SELECT COUNT(DISTINCT CASE WHEN type='pv' THEN vid END) AS visitors,
      COUNT(DISTINCT CASE WHEN type='pv' THEN sid END) AS visits,
      SUM(CASE WHEN type='pv' THEN 1 ELSE 0 END) AS pageviews,
      SUM(CASE WHEN type='leave' THEN value ELSE 0 END) AS engaged,
      COUNT(DISTINCT CASE WHEN type='sec' AND name='pricing' THEN sid END) AS pricing,
      COUNT(DISTINCT CASE WHEN type='click' AND name IN ('tel','kakao','quote_kakao') THEN sid END) AS contacts
    FROM events WHERE day BETWEEN ? AND ?`;

  const [cur, prev, daily, funnel, sources, clicks, devices, regions, pages] = await db.batch([
    q(summary, start, end),
    q(summary, pStart, pEnd),
    q(`SELECT day, COUNT(DISTINCT vid) AS visitors, COUNT(DISTINCT sid) AS visits FROM events WHERE type='pv' AND day BETWEEN ? AND ? GROUP BY day ORDER BY day`, start, end),
    q(`SELECT name, COUNT(DISTINCT sid) AS n FROM events WHERE type='sec' AND day BETWEEN ? AND ? GROUP BY name`, start, end),
    q(`SELECT source AS name, COUNT(DISTINCT sid) AS n FROM events WHERE type='pv' AND day BETWEEN ? AND ? GROUP BY source ORDER BY n DESC LIMIT 12`, start, end),
    q(`SELECT name, COUNT(*) AS n, COUNT(DISTINCT sid) AS visits FROM events WHERE type='click' AND day BETWEEN ? AND ? GROUP BY name ORDER BY n DESC`, start, end),
    q(`SELECT device AS name, COUNT(DISTINCT sid) AS n FROM events WHERE type='pv' AND day BETWEEN ? AND ? GROUP BY device ORDER BY n DESC`, start, end),
    q(`SELECT COALESCE(region,'') AS name, COUNT(DISTINCT sid) AS n FROM events WHERE type='pv' AND day BETWEEN ? AND ? GROUP BY region ORDER BY n DESC LIMIT 8`, start, end),
    q(`SELECT path AS name, COUNT(*) AS n FROM events WHERE type='pv' AND day BETWEEN ? AND ? GROUP BY path ORDER BY n DESC LIMIT 6`, start, end),
  ]);

  return json({
    range: { days, start, end, prevStart: pStart, prevEnd: pEnd },
    current: cur.results[0], previous: prev.results[0],
    daily: daily.results, funnel: funnel.results, sources: sources.results,
    clicks: clicks.results, devices: devices.results, regions: regions.results, pages: pages.results,
  }, 200, { 'cache-control': 'no-store' });
}

// ---------- Cloudflare Access 확인 ----------
// Access가 로그인한 사람에게만 붙여 주는 서명 토큰(JWT)을 직접 검증한다.
// 설정이 비어 있으면 무조건 거부 (로컬 개발에서만 DEV_NO_AUTH=1 허용)
let jwksCache = null, jwksAt = 0;
async function authorized(request, env) {
  const host = new URL(request.url).hostname;
  if (env.DEV_NO_AUTH === '1' && (host === 'localhost' || host === '127.0.0.1')) return true;
  const team = (env.ACCESS_TEAM_DOMAIN || '').replace(/\/$/, '');
  const aud = env.ACCESS_AUD;
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!team || !aud || !token) return false;
  try {
    const [h, p, s] = token.split('.');
    const header = JSON.parse(b64urlText(h)), payload = JSON.parse(b64urlText(p));
    if (header.alg !== 'RS256') return false;
    const audOk = Array.isArray(payload.aud) ? payload.aud.includes(aud) : payload.aud === aud;
    if (!audOk || payload.iss !== team || !(payload.exp * 1000 > Date.now())) return false;
    if (!jwksCache || Date.now() - jwksAt > 3600e3) {
      const r = await fetch(`${team}/cdn-cgi/access/certs`);
      jwksCache = (await r.json()).keys; jwksAt = Date.now();
    }
    const jwk = jwksCache.find(k => k.kid === header.kid);
    if (!jwk) return false;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlBytes(s), new TextEncoder().encode(`${h}.${p}`));
  } catch { return false; }
}

// ---------- 도구 ----------
function clean(v, max) {
  if (typeof v !== 'string') return null;
  const s = v.replace(/[\u0000-\u001f]/g, '').trim();
  return s ? s.slice(0, max) : null;
}
function kstDay(ms) { return new Date(ms + 9 * 3600e3).toISOString().slice(0, 10); }
async function sha256(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function b64urlBytes(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}
function b64urlText(s) { return new TextDecoder().decode(b64urlBytes(s)); }
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });
}

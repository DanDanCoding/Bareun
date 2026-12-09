// 바른 축의대 테스트 서버
// - 공유 링크(?key=...)나 비밀번호로 들어온 사람만 볼 수 있다 (30일 쿠키).
// - 모든 응답에 noindex를 붙이고 robots.txt로 수집을 막아 검색에 노출되지 않는다.

const NOINDEX = 'noindex, nofollow, noarchive, nosnippet';
const DAYS = 30;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/robots.txt') return text('User-agent: *\nDisallow: /\n', 200, 'text/plain');

    if (!env.TEST_KEY) return text('TEST_KEY가 설정되지 않았습니다.', 503, 'text/plain');
    const token = await sign(env.TEST_KEY);

    // 공유 링크로 들어온 경우: 쿠키를 주고 주소에서 키를 지운다
    const key = url.searchParams.get('key');
    if (key !== null || (url.pathname === '/__enter' && request.method === 'POST')) {
      const given = key !== null ? key : String((await request.formData()).get('k') || '');
      await new Promise(r => setTimeout(r, 300));
      if (!same(await sign(given), token)) return gate(true);
      url.searchParams.delete('key');
      const to = url.pathname === '/__enter' ? '/' : url.pathname + url.search + url.hash;
      return new Response(null, { status: 303, headers: { location: to, 'set-cookie': `bt_s=${token}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`, 'x-robots-tag': NOINDEX, 'cache-control': 'no-store' } });
    }

    const m = (request.headers.get('cookie') || '').match(/(?:^|;\s*)bt_s=([a-f0-9]{64})/);
    if (!m || !same(m[1], token)) return gate(false);

    const res = await env.ASSETS.fetch(request);
    const h = new Headers(res.headers);
    h.set('x-robots-tag', NOINDEX);
    h.set('cache-control', 'private, no-store');
    return new Response(res.body, { status: res.status, headers: h });
  },
};

async function sign(v) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode('bareun-test'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const s = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(v));
  return [...new Uint8Array(s)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function text(body, status, type) {
  return new Response(body, { status, headers: { 'content-type': type + '; charset=utf-8', 'x-robots-tag': NOINDEX, 'cache-control': 'no-store' } });
}
function gate(err) {
  return text(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="${NOINDEX}"><title>테스트 서버</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F7F3EC;font-family:-apple-system,'Apple SD Gothic Neo',sans-serif;color:#2B2B2B}
form{background:#FFFDF9;border:1px solid #EEE7DB;border-radius:12px;padding:28px;width:min(340px,88vw)}h1{font-size:17px;color:#1F3D33;margin:0 0 6px}small{display:block;color:#7A7368;font-size:13px;margin-bottom:16px}
input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:12px;border:1px solid #D9CFBF;border-radius:8px;background:#fff}
button{margin-top:12px;width:100%;font:inherit;font-weight:700;padding:12px;border:0;border-radius:8px;background:#1F3D33;color:#F7F3EC;cursor:pointer}
p{color:#B4532A;font-size:13px;margin:10px 0 0}</style></head><body>
<form method="post" action="/__enter"><h1>바른 축의대 · 테스트 서버</h1><small>공유받은 링크로 들어오거나 접속 키를 입력하세요.</small><input type="password" name="k" placeholder="접속 키" required autofocus><button>들어가기</button>${err ? '<p>키가 맞지 않습니다.</p>' : ''}</form></body></html>`, err ? 403 : 401, 'text/html');
}

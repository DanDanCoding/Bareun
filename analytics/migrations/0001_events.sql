-- 방문 분석 이벤트 (쿠키·IP 저장 없음)
-- type: pv(페이지 방문) · sec(섹션 도달) · click(행동) · leave(머문 시간, value = ms)
CREATE TABLE IF NOT EXISTS events (
  id      INTEGER PRIMARY KEY,
  ts      INTEGER NOT NULL,          -- 수집 시각 (epoch ms)
  day     TEXT    NOT NULL,          -- 한국 시간 기준 날짜 YYYY-MM-DD
  vid     TEXT    NOT NULL,          -- 하루마다 바뀌는 익명 방문자 값 (해시)
  sid     TEXT    NOT NULL,          -- 페이지를 연 한 번의 방문 (브라우저 임의값)
  type    TEXT    NOT NULL,
  name    TEXT,                      -- 섹션 id 또는 클릭 이름
  path    TEXT,
  source  TEXT,                      -- 유입 경로 분류
  ref     TEXT,                      -- 이전 사이트 주소의 도메인만
  utm     TEXT,
  device  TEXT,                      -- mobile · tablet · desktop
  region  TEXT,                      -- 시·도 (Cloudflare 추정값)
  value   INTEGER
);
CREATE INDEX IF NOT EXISTS idx_events_type_day ON events (type, day);
CREATE INDEX IF NOT EXISTS idx_events_day ON events (day);

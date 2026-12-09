-- 테스트 서버 기록과 본 서버 기록을 나눈다.
ALTER TABLE events ADD COLUMN env TEXT NOT NULL DEFAULT 'prod';
CREATE INDEX IF NOT EXISTS idx_events_env_day ON events(env, day);

-- 본 서버 통계에서 뺄 운영자 IP (대시보드에서 추가/삭제).
-- IPv6는 가정용 회선에서 뒷부분이 자주 바뀌어 앞 64비트(/64) 단위로 저장한다.
CREATE TABLE IF NOT EXISTS excluded_ips (
  key TEXT PRIMARY KEY,
  label TEXT,
  created INTEGER NOT NULL
);

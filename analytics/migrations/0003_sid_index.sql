-- 문의한 방문의 유입 경로를 찾을 때(sid로 묶기) 쓰는 색인
CREATE INDEX IF NOT EXISTS idx_events_sid ON events(sid);

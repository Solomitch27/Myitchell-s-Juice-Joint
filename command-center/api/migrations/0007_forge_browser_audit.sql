CREATE TABLE IF NOT EXISTS cc_browser_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id TEXT NOT NULL CHECK(agent_id IN ('architect','builder','sentinel','owner')),
  hostname TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('completed','failed')),
  duration_ms INTEGER NOT NULL DEFAULT 0 CHECK(duration_ms >= 0),
  summary TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_cc_browser_runs_created
  ON cc_browser_runs(created_at);
CREATE INDEX IF NOT EXISTS idx_cc_browser_runs_agent
  ON cc_browser_runs(agent_id, created_at);

CREATE TABLE IF NOT EXISTS cc_browser_run_locks (
  lock_key TEXT PRIMARY KEY CHECK(lock_key = 'global'),
  lock_token TEXT NOT NULL,
  locked_until INTEGER NOT NULL
);

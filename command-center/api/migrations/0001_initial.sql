-- Solomitch's Command Center: isolated multi-agent operations data.
-- Apply to a dedicated Cloudflare D1 database; do not reuse the casino lounge database.
CREATE TABLE IF NOT EXISTS cc_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel TEXT NOT NULL CHECK(channel IN ('war-room','private')),
  agent_id TEXT NOT NULL DEFAULT 'owner',
  role TEXT NOT NULL CHECK(role IN ('owner','agent')),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_cc_messages_channel_created ON cc_messages(channel, created_at);
CREATE INDEX IF NOT EXISTS idx_cc_messages_agent_created ON cc_messages(agent_id, channel, created_at);
CREATE TABLE IF NOT EXISTS cc_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id TEXT NOT NULL CHECK(agent_id IN ('architect','builder','sentinel')),
  title TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  result TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','working','done','blocked')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_cc_tasks_status_created ON cc_tasks(status, created_at);
CREATE TABLE IF NOT EXISTS cc_activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL,
  agent_id TEXT NOT NULL DEFAULT 'system',
  summary TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_cc_activity_created ON cc_activity(created_at DESC);
CREATE TABLE IF NOT EXISTS cc_rate_limits (
  bucket TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);

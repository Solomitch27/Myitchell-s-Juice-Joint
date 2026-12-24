-- Owner-approved GitHub change proposals. Agents can draft only; a user must approve before a commit is made.
CREATE TABLE IF NOT EXISTS cc_change_proposals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id TEXT NOT NULL CHECK(agent_id IN ('architect','builder','sentinel')),
  title TEXT NOT NULL,
  path TEXT NOT NULL,
  branch TEXT NOT NULL,
  commit_message TEXT NOT NULL,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approving','applied','rejected','failed')),
  github_url TEXT NOT NULL DEFAULT '',
  error TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_cc_proposals_status_created ON cc_change_proposals(status, created_at DESC);
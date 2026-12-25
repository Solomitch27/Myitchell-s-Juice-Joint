CREATE TABLE IF NOT EXISTS cc_ai_routing (
  agent_id TEXT PRIMARY KEY CHECK(agent_id IN ('architect','builder','sentinel')),
  provider TEXT NOT NULL CHECK(provider IN ('openai','anthropic','gemini')),
  model TEXT NOT NULL,
  monthly_token_limit INTEGER NOT NULL DEFAULT 0 CHECK(monthly_token_limit >= 0),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS cc_ai_usage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id TEXT NOT NULL CHECK(agent_id IN ('architect','builder','sentinel')),
  provider TEXT NOT NULL CHECK(provider IN ('openai','anthropic','gemini')),
  model TEXT NOT NULL,
  input_tokens INTEGER NOT NULL DEFAULT 0 CHECK(input_tokens >= 0),
  output_tokens INTEGER NOT NULL DEFAULT 0 CHECK(output_tokens >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_cc_ai_usage_agent_month
  ON cc_ai_usage(agent_id, created_at);
CREATE INDEX IF NOT EXISTS idx_cc_ai_usage_provider_month
  ON cc_ai_usage(provider, created_at);

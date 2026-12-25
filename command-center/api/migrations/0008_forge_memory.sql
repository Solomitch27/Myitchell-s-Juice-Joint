CREATE TABLE IF NOT EXISTS cc_memory (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 120),
  body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 1400),
  category TEXT NOT NULL CHECK(category IN ('decision','constraint','preference','fact','todo')),
  pinned INTEGER NOT NULL DEFAULT 0 CHECK(pinned IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_cc_memory_pinned_updated
  ON cc_memory(pinned DESC, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_cc_memory_category
  ON cc_memory(category);

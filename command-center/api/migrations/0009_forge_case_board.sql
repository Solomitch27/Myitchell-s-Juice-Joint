-- Forge Case Board: owner-controlled investigations and linked work items.
CREATE TABLE IF NOT EXISTS cc_cases (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 160),
  summary TEXT NOT NULL DEFAULT '' CHECK(length(summary) <= 2000),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','paused','closed')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS cc_case_items (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cc_cases(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK(item_type IN ('lead','evidence','hypothesis','question','decision','action')),
  title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 180),
  body TEXT NOT NULL DEFAULT '' CHECK(length(body) <= 5000),
  source_url TEXT NOT NULL DEFAULT '' CHECK(length(source_url) <= 2048),
  source_title TEXT NOT NULL DEFAULT '' CHECK(length(source_title) <= 300),
  status TEXT NOT NULL DEFAULT 'unverified' CHECK(status IN ('unverified','researching','verified','disputed','resolved')),
  assigned_agent TEXT NOT NULL DEFAULT '' CHECK(assigned_agent IN ('','architect','builder','sentinel')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS cc_case_links (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cc_cases(id) ON DELETE CASCADE,
  from_item_id TEXT NOT NULL REFERENCES cc_case_items(id) ON DELETE CASCADE,
  to_item_id TEXT NOT NULL REFERENCES cc_case_items(id) ON DELETE CASCADE,
  relationship TEXT NOT NULL DEFAULT 'related' CHECK(relationship IN ('supports','contradicts','depends_on','related')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK(from_item_id <> to_item_id),
  UNIQUE(from_item_id,to_item_id,relationship)
);
CREATE INDEX IF NOT EXISTS idx_cc_cases_updated ON cc_cases(status,updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_cc_case_items_case ON cc_case_items(case_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cc_case_links_case ON cc_case_links(case_id);

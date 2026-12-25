-- Link private Project Library objects to individual Case Board evidence items.
CREATE TABLE IF NOT EXISTS cc_case_item_files (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES cc_case_items(id) ON DELETE CASCADE,
  file_id INTEGER NOT NULL REFERENCES cc_files(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(item_id,file_id)
);
CREATE INDEX IF NOT EXISTS idx_cc_case_item_files_item ON cc_case_item_files(item_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cc_case_item_files_file ON cc_case_item_files(file_id);

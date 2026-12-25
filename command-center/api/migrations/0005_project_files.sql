-- General-purpose private project files. Keep binary content in R2 and searchable metadata in D1.
CREATE TABLE IF NOT EXISTS cc_files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  object_key TEXT NOT NULL UNIQUE,
  file_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'other' CHECK(category IN ('artwork','reference','document','archive','other')),
  notes TEXT NOT NULL DEFAULT '',
  inspection TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK(size_bytes > 0 AND size_bytes <= 26214400),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_cc_files_created ON cc_files(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cc_files_category ON cc_files(category,created_at DESC);

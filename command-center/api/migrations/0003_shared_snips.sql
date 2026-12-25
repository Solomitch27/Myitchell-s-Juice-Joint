-- Private screenshot metadata. Image bytes are stored in the dedicated Command Center R2 bucket.
CREATE TABLE IF NOT EXISTS cc_snips (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  object_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL DEFAULT 'Team screenshot',
  notes TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL CHECK(mime_type IN ('image/png','image/jpeg','image/webp')),
  size_bytes INTEGER NOT NULL CHECK(size_bytes > 0 AND size_bytes <= 12582912),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_cc_snips_created ON cc_snips(created_at DESC);

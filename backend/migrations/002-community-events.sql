-- Apply after backend/schema.sql
CREATE TABLE IF NOT EXISTS bonus_codes(
 id INTEGER PRIMARY KEY AUTOINCREMENT,code TEXT NOT NULL UNIQUE,label TEXT NOT NULL,
 amount REAL NOT NULL,remaining INTEGER NOT NULL,expires_at INTEGER NOT NULL,
 active INTEGER NOT NULL DEFAULT 1,created_by TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS bonus_claims(
 id INTEGER PRIMARY KEY AUTOINCREMENT,code_id INTEGER NOT NULL REFERENCES bonus_codes(id),
 player_id TEXT NOT NULL REFERENCES players(id),claimed_at INTEGER NOT NULL,
 UNIQUE(code_id,player_id)
);
-- raffle_draws is created with its complete auditable schema in migration 010.

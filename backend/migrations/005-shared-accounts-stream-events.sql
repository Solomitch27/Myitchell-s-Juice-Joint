-- Shared Gamer Tag accounts and server-owned stream events.
-- Apply after migrations 002, 003 and 004.
ALTER TABLE players ADD COLUMN vault REAL NOT NULL DEFAULT 0;
ALTER TABLE players ADD COLUMN vault_lock_until INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS account_auth(
 player_id TEXT PRIMARY KEY REFERENCES players(id),
 pin_salt TEXT NOT NULL,
 pin_hash TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS account_sessions(
 token_hash TEXT PRIMARY KEY,
 player_id TEXT NOT NULL REFERENCES players(id),
 expires_at INTEGER NOT NULL,
 created_at INTEGER NOT NULL,
 last_used INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS account_sessions_player ON account_sessions(player_id,expires_at);
CREATE TABLE IF NOT EXISTS account_login_limits(
 gamer_tag TEXT PRIMARY KEY,
 failures INTEGER NOT NULL DEFAULT 0,
 locked_until INTEGER NOT NULL DEFAULT 0,
 updated_at INTEGER NOT NULL
);

-- Provision Host/Mod accounts explicitly after registration:
-- INSERT INTO stream_roles(player_id,role,created_at) VALUES('<player-id>','host',unixepoch()*1000);
CREATE TABLE IF NOT EXISTS stream_roles(
 player_id TEXT PRIMARY KEY REFERENCES players(id),
 role TEXT NOT NULL CHECK(role IN ('host','mod')),
 created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS stream_code_drops(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 code TEXT NOT NULL UNIQUE,
 amount REAL NOT NULL,
 max_claims INTEGER NOT NULL,
 claims INTEGER NOT NULL DEFAULT 0,
 reveal_code INTEGER NOT NULL DEFAULT 0,
 expires_at INTEGER NOT NULL,
 active INTEGER NOT NULL DEFAULT 1,
 created_by TEXT NOT NULL REFERENCES players(id),
 created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS stream_code_claims(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 drop_id INTEGER NOT NULL REFERENCES stream_code_drops(id),
 player_id TEXT NOT NULL REFERENCES players(id),
 claimed_at INTEGER NOT NULL,
 UNIQUE(drop_id,player_id)
);
CREATE TABLE IF NOT EXISTS stream_rain_drops(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 amount REAL NOT NULL,
 max_claims INTEGER NOT NULL DEFAULT 1000,
 claims INTEGER NOT NULL DEFAULT 0,
 expires_at INTEGER NOT NULL,
 active INTEGER NOT NULL DEFAULT 1,
 created_by TEXT NOT NULL REFERENCES players(id),
 created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS stream_rain_claims(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 drop_id INTEGER NOT NULL REFERENCES stream_rain_drops(id),
 player_id TEXT NOT NULL REFERENCES players(id),
 claimed_at INTEGER NOT NULL,
 UNIQUE(drop_id,player_id)
);
CREATE TABLE IF NOT EXISTS stream_bounties(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 title TEXT NOT NULL,
 game_id TEXT NOT NULL,
 target_multiplier REAL NOT NULL,
 reward REAL NOT NULL,
 closes_at INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'active',
 winner_player_id TEXT REFERENCES players(id),
 created_by TEXT NOT NULL REFERENCES players(id),
 created_at INTEGER NOT NULL,
 awarded_at INTEGER
);
CREATE INDEX IF NOT EXISTS stream_bounties_active ON stream_bounties(status,closes_at);
CREATE INDEX IF NOT EXISTS raffle_tickets_weighted ON raffle_tickets(raffle_id,player_id);

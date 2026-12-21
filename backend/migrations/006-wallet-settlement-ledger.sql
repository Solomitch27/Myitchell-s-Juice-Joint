-- Server-owned wallet operation and game settlement ledger foundation.
-- Apply after migrations 002, 003, 004 and 005.
-- This schema intentionally adds no client-callable settlement endpoint.
-- A trusted game engine must validate outcomes before rows can be marked complete.

CREATE TABLE IF NOT EXISTS wallet_operations (
  idempotency_key TEXT PRIMARY KEY CHECK(length(idempotency_key) BETWEEN 16 AND 128),
  player_id TEXT NOT NULL REFERENCES players(id),
  operation_type TEXT NOT NULL CHECK(operation_type IN (
    'wager','payout','tip','vault_transfer','bonus_credit','admin_adjustment'
  )),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','completed','failed')),
  amount_cents INTEGER NOT NULL CHECK(amount_cents <> 0),
  balance_after_cents INTEGER CHECK(balance_after_cents IS NULL OR balance_after_cents >= 0),
  reference_id TEXT,
  request_hash TEXT NOT NULL CHECK(length(request_hash)=64),
  failure_code TEXT,
  created_at INTEGER NOT NULL,
  completed_at INTEGER
);
CREATE INDEX IF NOT EXISTS wallet_operations_player_time
  ON wallet_operations(player_id,created_at DESC);
CREATE INDEX IF NOT EXISTS wallet_operations_status_time
  ON wallet_operations(status,created_at);

CREATE TABLE IF NOT EXISTS game_round_settlements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id TEXT NOT NULL REFERENCES players(id),
  fair_session_id INTEGER NOT NULL REFERENCES fair_sessions(id),
  nonce INTEGER NOT NULL CHECK(nonce >= 0),
  idempotency_key TEXT NOT NULL UNIQUE CHECK(length(idempotency_key) BETWEEN 16 AND 128),
  game_id TEXT NOT NULL,
  wager_cents INTEGER NOT NULL CHECK(wager_cents > 0),
  payout_cents INTEGER NOT NULL CHECK(payout_cents >= 0),
  client_seed TEXT NOT NULL,
  server_seed_hash TEXT NOT NULL CHECK(length(server_seed_hash)=64),
  outcome_digest TEXT NOT NULL CHECK(length(outcome_digest)=64),
  outcome_version TEXT NOT NULL,
  settlement_json TEXT NOT NULL CHECK(json_valid(settlement_json)),
  settled_at INTEGER NOT NULL,
  UNIQUE(fair_session_id,nonce)
);
CREATE INDEX IF NOT EXISTS game_rounds_player_time
  ON game_round_settlements(player_id,settled_at DESC);
CREATE INDEX IF NOT EXISTS game_rounds_game_time
  ON game_round_settlements(game_id,settled_at DESC);

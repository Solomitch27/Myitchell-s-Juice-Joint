-- Retry-safe atomic movement between active Play credits and Hotbox Vault.
-- Apply after migrations 002–007.
CREATE TABLE IF NOT EXISTS vault_transfers (
  idempotency_key TEXT PRIMARY KEY CHECK(length(idempotency_key) BETWEEN 21 AND 100),
  player_id TEXT NOT NULL REFERENCES players(id),
  direction TEXT NOT NULL CHECK(direction IN ('in','out')),
  amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
  request_hash TEXT NOT NULL CHECK(length(request_hash)=64),
  status TEXT NOT NULL CHECK(status='completed'),
  created_at INTEGER NOT NULL,
  claim_token TEXT NOT NULL UNIQUE CHECK(length(claim_token)=32)
);
CREATE INDEX IF NOT EXISTS vault_transfers_player_time
  ON vault_transfers(player_id,created_at DESC);

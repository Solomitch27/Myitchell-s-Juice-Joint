-- Atomic, retry-safe player-to-player virtual credit tips.
-- Apply after migrations 002–006.
CREATE TABLE IF NOT EXISTS tip_transfers (
  idempotency_key TEXT PRIMARY KEY CHECK(length(idempotency_key) BETWEEN 20 AND 100),
  sender_id TEXT NOT NULL REFERENCES players(id),
  recipient_id TEXT NOT NULL REFERENCES players(id),
  amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
  request_hash TEXT NOT NULL CHECK(length(request_hash)=64),
  status TEXT NOT NULL CHECK(status='completed'),
  created_at INTEGER NOT NULL,
  claim_token TEXT NOT NULL UNIQUE CHECK(length(claim_token)=32),
  CHECK(sender_id <> recipient_id)
);
CREATE INDEX IF NOT EXISTS tip_transfers_sender_time ON tip_transfers(sender_id,created_at DESC);
CREATE INDEX IF NOT EXISTS tip_transfers_recipient_time ON tip_transfers(recipient_id,created_at DESC);

-- Atomic, retry-safe Make It Rain distributions for shared Gamer Tag accounts.
-- Apply after migrations 002–008.
CREATE TABLE IF NOT EXISTS rain_transfers (
  idempotency_key TEXT PRIMARY KEY CHECK(length(idempotency_key) BETWEEN 21 AND 100),
  sender_id TEXT NOT NULL REFERENCES players(id),
  requested_cents INTEGER NOT NULL CHECK(requested_cents > 0),
  amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
  each_cents INTEGER NOT NULL CHECK(each_cents > 0),
  recipient_count INTEGER NOT NULL CHECK(recipient_count BETWEEN 2 AND 50),
  recipient_ids_json TEXT NOT NULL CHECK(json_valid(recipient_ids_json)),
  request_hash TEXT NOT NULL CHECK(length(request_hash)=64),
  claim_token TEXT NOT NULL UNIQUE CHECK(length(claim_token)=32),
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rain_transfers_sender_time
  ON rain_transfers(sender_id,created_at DESC);

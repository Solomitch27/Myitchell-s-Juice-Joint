-- Auditable, one-time Golden Ticket raffle draws and atomic virtual-credit prizes.
-- Apply after migrations 002–009.
CREATE TABLE IF NOT EXISTS raffle_draws (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  raffle_id INTEGER NOT NULL UNIQUE REFERENCES raffles(id),
  winner_player_id TEXT NOT NULL REFERENCES players(id),
  drawn_at INTEGER NOT NULL,
  drawn_by TEXT NOT NULL REFERENCES players(id),
  idempotency_key TEXT NOT NULL UNIQUE CHECK(length(idempotency_key) BETWEEN 23 AND 88),
  request_hash TEXT NOT NULL CHECK(length(request_hash)=64),
  prize_cents INTEGER NOT NULL CHECK(prize_cents > 0),
  winner_ticket_count INTEGER NOT NULL CHECK(winner_ticket_count > 0),
  total_tickets INTEGER NOT NULL CHECK(total_tickets > 0),
  ticket_roll INTEGER NOT NULL CHECK(ticket_roll >= 0 AND ticket_roll < total_tickets),
  claim_token TEXT NOT NULL UNIQUE CHECK(length(claim_token)=32)
);
CREATE INDEX IF NOT EXISTS raffle_draws_winner_time
  ON raffle_draws(winner_player_id,drawn_at DESC);

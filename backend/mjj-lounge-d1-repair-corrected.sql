-- Myitchell's Juice Joint D1 repair for database mjj-lounge
-- RUN ONCE ONLY in Cloudflare D1 Studio.
-- Preserves the existing tables by renaming them as legacy backups.
-- Leaves cf_kv untouched. Uses the exact project schema and migrations.
-- Verified existing names: Bonus_claims, Bounties, Raffel_tickets.
ALTER TABLE "Bonus_claims" RENAME TO legacy_bonus_claims;
ALTER TABLE "Bounties" RENAME TO legacy_bounties;
ALTER TABLE "Raffel_tickets" RENAME TO legacy_raffel_tickets;

-- SOURCE: backend/schema.sql
CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY,display_name TEXT,credits REAL NOT NULL DEFAULT 10000,vip_tier TEXT NOT NULL DEFAULT 'member',created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS ledger(id INTEGER PRIMARY KEY AUTOINCREMENT,player_id TEXT NOT NULL REFERENCES players(id),kind TEXT NOT NULL,amount REAL NOT NULL,note TEXT NOT NULL,created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS ledger_player_time ON ledger(player_id,created_at DESC);
CREATE TABLE IF NOT EXISTS fair_sessions(id INTEGER PRIMARY KEY AUTOINCREMENT,player_id TEXT NOT NULL REFERENCES players(id),server_seed TEXT NOT NULL,server_hash TEXT NOT NULL,revealed_seed TEXT,client_seed TEXT NOT NULL,nonce INTEGER NOT NULL DEFAULT 0,active INTEGER NOT NULL DEFAULT 1,created_at INTEGER NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS one_active_fair_session ON fair_sessions(player_id) WHERE active=1;
CREATE TABLE IF NOT EXISTS chat(id INTEGER PRIMARY KEY AUTOINCREMENT,player_id TEXT NOT NULL REFERENCES players(id),message TEXT NOT NULL CHECK(length(message)<=240),created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS chat_recent ON chat(id DESC);
CREATE TABLE IF NOT EXISTS hits(id INTEGER PRIMARY KEY AUTOINCREMENT,player_id TEXT NOT NULL REFERENCES players(id),game_id TEXT NOT NULL,game_name TEXT NOT NULL,multiplier REAL NOT NULL,win REAL NOT NULL,replay_json TEXT,created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS hits_recent ON hits(id DESC);
CREATE TABLE IF NOT EXISTS raffles(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,description TEXT NOT NULL,closes_at INTEGER NOT NULL,active INTEGER NOT NULL DEFAULT 1,created_by TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS raffle_tickets(id INTEGER PRIMARY KEY AUTOINCREMENT,raffle_id INTEGER NOT NULL REFERENCES raffles(id),player_id TEXT NOT NULL REFERENCES players(id),ticket_count INTEGER NOT NULL,created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS bounties(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,game_id TEXT NOT NULL,target_multiplier REAL NOT NULL,reward REAL NOT NULL,description TEXT NOT NULL,closes_at INTEGER NOT NULL,active INTEGER NOT NULL DEFAULT 1,created_by TEXT NOT NULL);


-- SOURCE: backend/migrations/002-community-events.sql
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


-- SOURCE: backend/migrations/003-community-presence.sql
ALTER TABLE players ADD COLUMN last_seen INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS players_online ON players(last_seen DESC);

CREATE UNIQUE INDEX IF NOT EXISTS players_display_name_unique ON players(lower(display_name)) WHERE display_name IS NOT NULL;


-- SOURCE: backend/migrations/004-vip-rewards.sql
-- VIP reward foundation. Reward balances remain zero until authoritative
-- server-side game settlements are connected and a reward policy is approved.
CREATE TABLE IF NOT EXISTS vip_reward_policy (
 id INTEGER PRIMARY KEY CHECK(id=1),
 rakeback_rate REAL NOT NULL DEFAULT 0.035 CHECK(rakeback_rate>=0 AND rakeback_rate<=0.25),
 weekly_enabled INTEGER NOT NULL DEFAULT 0 CHECK(weekly_enabled IN (0,1)),
 monthly_enabled INTEGER NOT NULL DEFAULT 0 CHECK(monthly_enabled IN (0,1)),
 updated_at INTEGER NOT NULL
);
INSERT OR IGNORE INTO vip_reward_policy(id,rakeback_rate,weekly_enabled,monthly_enabled,updated_at)
VALUES(1,0.035,0,0,0);

CREATE TABLE IF NOT EXISTS vip_wager_events (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 player_id TEXT NOT NULL REFERENCES players(id),
 round_id TEXT NOT NULL UNIQUE,
 game_id TEXT NOT NULL,
 wager REAL NOT NULL CHECK(wager>0),
 payout REAL NOT NULL DEFAULT 0 CHECK(payout>=0),
 house_edge REAL NOT NULL CHECK(house_edge>=0 AND house_edge<=0.25),
 net_result REAL NOT NULL,
 settled_at INTEGER NOT NULL,
 source TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS vip_wager_player_time ON vip_wager_events(player_id,settled_at DESC);

CREATE TABLE IF NOT EXISTS vip_reward_claims (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 player_id TEXT NOT NULL REFERENCES players(id),
 reward_type TEXT NOT NULL CHECK(reward_type IN ('rakeback','weekly','monthly')),
 amount REAL NOT NULL CHECK(amount>0),
 period_start INTEGER,
 period_end INTEGER,
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS vip_reward_claims_player_time ON vip_reward_claims(player_id,created_at DESC);

CREATE TABLE IF NOT EXISTS vip_reward_periods (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 player_id TEXT NOT NULL REFERENCES players(id),
 reward_type TEXT NOT NULL CHECK(reward_type IN ('weekly','monthly')),
 period_start INTEGER NOT NULL,
 period_end INTEGER NOT NULL,
 wager_total REAL NOT NULL DEFAULT 0,
 edge_value REAL NOT NULL DEFAULT 0,
 net_result REAL NOT NULL DEFAULT 0,
 reward_amount REAL NOT NULL DEFAULT 0,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','available','claimed','void')),
 created_at INTEGER NOT NULL,
 UNIQUE(player_id,reward_type,period_start)
);


-- SOURCE: backend/migrations/005-shared-accounts-stream-events.sql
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


-- SOURCE: backend/migrations/006-wallet-settlement-ledger.sql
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


-- SOURCE: backend/migrations/007-idempotent-player-tips.sql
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


-- SOURCE: backend/migrations/008-idempotent-vault-transfers.sql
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


-- SOURCE: backend/migrations/009-idempotent-community-rain.sql
-- Atomic, retry-safe Make It Rain distributions for shared Gamer Tag accounts.
-- Apply after migrations 002–008.
CREATE TABLE IF NOT EXISTS rain_transfers (
  idempotency_key TEXT PRIMARY KEY CHECK(length(idempotency_key) BETWEEN 21 AND 100),
  sender_id TEXT NOT NULL REFERENCES players(id),
  requested_cents INTEGER NOT NULL CHECK(requested_cents > 0),
  amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
  each_cents INTEGER NOT NULL CHECK(each_cents > 0),
  recipient_count INTEGER NOT NULL CHECK(recipient_count BETWEEN 1 AND 50),
  recipient_ids_json TEXT NOT NULL CHECK(json_valid(recipient_ids_json)),
  request_hash TEXT NOT NULL CHECK(length(request_hash)=64),
  claim_token TEXT NOT NULL UNIQUE CHECK(length(claim_token)=32),
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rain_transfers_sender_time
  ON rain_transfers(sender_id,created_at DESC);


-- SOURCE: backend/migrations/010-auditable-raffle-draws.sql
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

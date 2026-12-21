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

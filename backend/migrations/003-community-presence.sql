ALTER TABLE players ADD COLUMN last_seen INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS players_online ON players(last_seen DESC);

CREATE UNIQUE INDEX IF NOT EXISTS players_display_name_unique ON players(lower(display_name)) WHERE display_name IS NOT NULL;

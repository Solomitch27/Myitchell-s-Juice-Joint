from pathlib import Path
import sqlite3

root = Path(__file__).resolve().parents[1]
db = sqlite3.connect(":memory:")
db.execute("PRAGMA foreign_keys=ON")
db.executescript((root / "backend/schema.sql").read_text())

migrations = sorted((root / "backend/migrations").glob("*.sql"))
expected = [f"{number:03d}" for number in range(2, 11)]
actual = [path.name[:3] for path in migrations]
assert actual == expected, f"Migration sequence must be 002–010, got {actual}"
for migration in migrations:
    db.executescript(migration.read_text())

required_tables = {
    "players", "ledger", "fair_sessions", "chat", "hits", "raffles", "raffle_tickets",
    "bonus_codes", "bonus_claims", "stream_roles", "stream_code_drops", "stream_code_claims",
    "stream_rain_drops", "stream_rain_claims", "stream_bounties", "vip_reward_policy",
    "vip_wager_events", "vip_reward_claims", "vip_reward_periods", "wallet_operations",
    "game_round_settlements", "tip_transfers", "vault_transfers", "rain_transfers", "raffle_draws"
}
actual_tables = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
missing = required_tables - actual_tables
assert not missing, f"Missing backend tables: {sorted(missing)}"
player_columns = {row[1] for row in db.execute("PRAGMA table_info(players)")}
assert {"display_name", "credits", "vault", "vault_lock_until", "last_seen", "vip_tier"} <= player_columns
assert not db.execute("PRAGMA foreign_key_check").fetchall(), "Foreign-key violations in migrated schema"
print(f"Backend schema OK: base schema + {len(migrations)} ordered migrations; {len(required_tables)} required tables present.")

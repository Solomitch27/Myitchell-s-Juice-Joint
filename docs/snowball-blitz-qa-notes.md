# Snowball Blitz QA assertion notes

The deterministic browser fixture expects the first paid spin to award 10 Free Spins, the first Free Spin to land another three-or-more Snowflake trigger and increase the visible remaining count from nine to fourteen, then the remaining feature to settle after 15 total free spins. The browser assertion checks the remaining-spin state rather than the transient message, which is replaced by the normal feature countdown after settlement.

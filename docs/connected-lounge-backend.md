# Connected lounge API deployment

The site is hosted on GitHub Pages, which cannot run private server code. These files add a Cloudflare Workers + D1 backend foundation. It is NOT live until you deploy it and configure player authentication.

## Setup
1. Create a Cloudflare Worker named `mjj-lounge-api`.
2. Create a D1 database named `mjj-lounge`; execute `backend/schema.sql`.
3. Bind that database to the Worker as `DB`.
4. Paste `backend/worker.js` into the Worker and deploy.
5. Protect the Worker with Cloudflare Access. Set Worker variables `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, and `ADMIN_EMAILS` (comma-separated admin emails).
6. Add the deployed API base URL and Access login/token flow to the front end before enabling shared features.

## Endpoints
- Session: GET /api/session; POST /api/round; POST /api/seed/rotate; POST /api/client-seed.
- Wallet/social: GET /api/wallet; POST /api/tip; GET/POST /api/chat.
- Community: GET /api/hits; GET /api/raffle; GET /api/bounties; admin POST /api/admin/bounty.

## Not yet production-complete
The browser slot engines still need to call the server round endpoint and reproduce the exact game result from its HMAC output before PitBoss may label their outcomes provably fair. Hit publishing/replay verification, raffle wager eligibility, bounty settlement, broader abuse limits, and account recovery still require trusted server workflows. Never trust a client-submitted wager or win. Do not migrate localStorage balances automatically. Virtual credits only; no cash value or cash prizes.

## Community event additions (migration 002)
Apply `backend/migrations/002-community-events.sql` after the base schema.
- `POST /api/rain`: debit the host's virtual credits and distribute an equal share to a random group of registered players.
- `GET /api/bonus-codes` and `POST /api/bonus/redeem`: list active drops and enforce one claim per player per code.
- Admin-only `POST /api/admin/bonus-code`: create a code with a fixed amount, claim limit, and expiry.
- Admin-only `POST /api/admin/raffle`: create a raffle event.

Important: these are API endpoints, not yet connected to the browser UI. Raffle ticket accrual must be implemented from trusted settled wagers; do not accept wager amounts from the browser. Bounty settlement and verified hit publishing still require a trusted round-settlement endpoint. Before public use, add rate limits, idempotency keys, abuse review, and transactional concurrency tests.


## Browser connection bridge (December 2026)

The static lounge now loads `js/lounge-api.js` before the app shell. It exposes
`window.JJ_API` methods for the authenticated session, wallet, chat, hits,
raffles, bounties, bonus codes, and seed controls. It does **not** silently
replace the browser-local wallet or claim that the backend is live.

To enable it, define `window.JJ_API_BASE` before `js/lounge-api.js` loads,
pointing to the HTTPS origin where this Worker is deployed, for example:

```html
<script>window.JJ_API_BASE = "https://api.example.com";</script>
<script src="js/lounge-api.js"></script>
```

Protect that API origin with the same Cloudflare Access application and
configure the Access cookie to be sent to the API origin. The Worker accepts
either a Bearer Access JWT or the `CF_Authorization` cookie; cross-origin
requests include credentials and the Worker allows credentials only from the
published GitHub Pages origin. Use a dedicated HTTPS custom domain for the
Worker and verify the Access cookie/domain behavior before enabling UI writes.
Never put a Cloudflare secret, service token, or private key in browser code.

The API bridge is a connection layer, not proof that every community feature is
production-ready. The local slot engines still do not use server-authoritative
round settlement, recent-hit publishing is not implemented, and chat/player
identity fields require the corresponding schema and account UX. Keep the
visible local session and demo wallet labels honest until those integrations
are completed and tested end to end.

## VIP rewards foundation (migration 004)

Apply `backend/migrations/004-vip-rewards.sql` after migrations 002 and 003.
The VIP Club now presents the reward rules:
- Rakeback formula: verified wager × configured game house edge × 3.5%.
- Weekly Boost: Saturday at 12:30 UTC, designed around VIP tier, the previous seven days' eligible wager volume, game-specific edge, and net-loss uplift.
- Monthly Bonus: around the 15th, designed around VIP tier, 30-day volume, average edge, and monthly profit/loss, with a stronger factor for losing months.

`GET /api/rewards` exposes the configured rakeback rate and whether weekly/monthly rewards are enabled. Weekly and monthly rewards default to disabled. The schema includes verified wager events, reward claims, and reward periods so a future trusted settlement service can accrue and audit rewards.

**Not activated:** the existing browser games do not yet submit server-authoritative wager, payout, game-edge, and net-result settlements. Therefore the endpoint reports zero claimable rewards and the VIP page keeps claiming disabled. Do not turn on reward flags or credit accounts from browser-reported values. The weekly/monthly tier multipliers and loss uplift remain policy choices and are not invented or represented as Stake's private rates. All rewards are virtual credits only.

## Hotbox Vault, Tab and PitBoss stream deck (browser-local preview)

The browser wallet now includes:
- Hotbox Vault deposits with a five-minute Tilt Check lock; moving credits back to play requires the cooldown to expire and a confirmation.
- A zero-balance emergency Tab with a $5,000 local demo limit. It only opens at exactly $0.00 with no outstanding Tab. Thirty percent of future game wins is withheld until the Tab is repaid.
- Golden Ticket entries accrue locally at one ticket per $1,000 of lifetime demo wagers.
- PitBoss 27 has a Host PIN gate (42027), a separate Mod PIN (default 27420) stored in localStorage and rotatable by Host, and Stream Events controls for code drops, rain, bounties and raffle draws. Host/Mod badges can appear beside the current local profile in chat.
- Lounge chat has a local-preview redeem box and supports `/claim CODE`.

These controls are **not shared-account features**. GitHub Pages stores the demo wallet and event claims in the viewer's browser. A Host/Mod PIN embedded in client JavaScript is not secure authorization, and localStorage cannot prevent duplicate claims across devices. Bounty results are not independently verified; raffle entry lists are local/manual; cross-player awards cannot be credited. The Host-only RTP dial and economy override tools are not part of the current PitBoss build.

Before enabling real shared stream events, move role checks and event creation/claim/settlement to the authenticated Worker, use server-side player identities and idempotent claims, verify bounties from trusted game settlements, and draw raffle winners from server-recorded ticket balances. Do not treat local preview awards as network-wide credits. Virtual credits only.


## Shared Gamer Tag accounts and stream event API (migration 005)

Apply `backend/migrations/005-shared-accounts-stream-events.sql` after the base schema and migrations 002, 003, and 004. This migration adds server-side PIN authentication, 30-day sessions, a shared Vault balance/cooldown, Host/Mod role assignments, unique event-claim records, and bounty/raffle event tables.

### Gamer Tag account setup
- `POST /api/account/register` creates a unique 3–20 character Gamer Tag and a four-digit PIN account with 10,000 starter virtual credits.
- `POST /api/account/login` signs in from another device. PINs are salted and derived with PBKDF2-SHA-256 (150,000 iterations); the server stores only the derived hash.
- Five failed attempts lock that Gamer Tag for 15 minutes. Successful login clears the lockout.
- The API returns a random 256-bit bearer token, stores only its SHA-256 hash, and expires sessions after 30 days. Sign out revokes the current token.
- The PIN is intentionally four digits per the requested UX, but that is a weak credential. Do not reuse a banking/email PIN. There is no recovery flow yet; a lost PIN cannot currently be reset. Add verified recovery before public launch.

### Shared account / wallet scope
- `GET /api/wallet` returns the server account's credits, Vault, lock timestamp and VIP tier.
- `POST /api/vault/transfer` moves server-held credits between Play and Vault; deposits lock withdrawals for five minutes.
- **Important:** the existing browser slot engines still run on the local demo wallet. Their wagers and payouts are not server-settled, so the account's server wallet is not yet the balance used by slot spins. Do not transfer or import localStorage balances into the account. Cross-device game balance and server-authoritative VIP wager progress require a trusted game settlement integration, not a browser-reported balance.

### Server stream events
- `POST /api/events/code` creates a Host/Mod-only promo drop. `POST /api/events/code/claim` enforces one claim per account and the server claim cap.
- `POST /api/events/rain` creates a 60-second promotional drop. `POST /api/events/rain/claim` credits each account once.
- `POST /api/events/bounty` creates a Host/Mod-only bounty; `POST /api/events/bounty/award` credits a Gamer Tag once and marks the bounty claimed.
- `GET /api/events` exposes active public announcements without exposing unrevealed promo codes.
- The raffle draw endpoint uses only ticket rows already stored in D1: `POST /api/events/raffle/draw`. It cannot use the local ticket count or manually typed browser entries.
- **Raffle tickets are not yet automatically accrued.** The slot games do not submit trusted server settlements. Never accept a browser-supplied wager total as raffle eligibility. Ticket accrual will be enabled only after wager settlement is authoritative.
- Bounty awards are currently Host/Mod-approved manual awards. They are not automatically verified from game results because game outcomes are still client-side.

### Provisioning Host and Mod roles
After creating the accounts, find their player IDs in D1:
```sql
SELECT id, display_name FROM players ORDER BY created_at DESC;
```
Assign roles explicitly in the D1 console:
```sql
INSERT OR REPLACE INTO stream_roles(player_id, role, created_at)
SELECT id, 'host', CAST(strftime('%s','now') AS INTEGER) * 1000
FROM players WHERE lower(display_name) = lower('YOUR_HOST_GAMERTAG');

INSERT OR REPLACE INTO stream_roles(player_id, role, created_at)
SELECT id, 'mod', CAST(unixepoch('subsec') * 1000 AS INTEGER)
FROM players WHERE lower(display_name) = lower('YOUR_MOD_GAMERTAG');
```
Remove access with `DELETE FROM stream_roles WHERE player_id='...';`. The Worker checks this server-side role table for event creation and awards. The existing 42027 / 27420 browser gate is only a visual convenience and is not authorization; do not rely on a PIN embedded in GitHub Pages to secure Host controls. The Host/Mod badges in connected chat come from the server role table.

### Deployment checklist
1. Apply migration 005 to the same D1 database used by the Worker.
2. Deploy the latest `backend/worker.js`.
3. Edit `js/lounge-config.js` and set `window.JJ_API_BASE` to the Worker HTTPS origin. `index.html` loads this public-origin config before `js/lounge-api.js`. Only put the public HTTPS URL there—never add a Cloudflare secret, Access service token, or private key.
4. Keep Cloudflare Access configured for legacy admin endpoints; account sessions use the new bearer-token flow.
5. Create the Host and Mod Gamer Tag accounts, then provision their `stream_roles` rows as above.
6. Test registration, login from a second device, session revocation, code claim duplicates, expired Rain claims, and one-time bounty awards against a non-production D1 database first.

All balances and awards are virtual credits with no cash value. No feature should be described as live until the Worker is deployed, migration 005 is applied, the API base is configured, and the connected flows have been tested.


### PitBoss 27 server role gate
When `js/lounge-config.js` points to the Worker, the Host and Mod unlock buttons call `GET /api/stream/access` and only open the matching deck for the role returned by D1 `stream_roles`. A missing role or failed API check leaves the deck locked. The old browser PINs remain only as an offline preview when the API is not configured; they do not authorize connected event creation, awards, or raffle draws. Rotate or revoke connected roles by updating/deleting the account's `stream_roles` row in D1. The browser-local Mod PIN setting is disabled while connected.


### Account PIN change and session revocation
Signed-in Gamer Tag accounts can change their four-digit PIN from the Profile page. `POST /api/account/pin/change` requires the current account bearer session, verifies the existing PIN using the same PBKDF2-SHA-256 derivation, stores a fresh random salt and derived hash, and revokes every other account session while retaining the current device session. If a PIN is forgotten, this does not provide recovery; a separately verified recovery process is still required. The four-digit PIN remains a deliberately weak credential and should not be reused elsewhere.


## Wallet operation and round-settlement ledger foundation (migration 006)

Apply `backend/migrations/006-wallet-settlement-ledger.sql` after migrations 002–005. It adds:

- `wallet_operations`: a unique idempotency key, player, operation type, pending/completed/failed state, signed integer-cent delta, request hash, optional resulting balance, reference, and timestamps. The unique key is the database-level duplicate guard for future wallet mutations.
- `game_round_settlements`: one record per player fair-session nonce, with a unique idempotency key, game ID, integer-cent wager/payout, client seed, committed server-seed hash, outcome digest, engine/version identifier, and validated settlement JSON. Unique constraints prevent a nonce or request from being settled twice.

**This is a data-layer foundation, not an activated settlement service.** The game-round endpoint is not activated either. Stream reward claims, player tips, and Hotbox Vault transfers now write their own completed wallet operations, but the existing `POST /api/round` still returns a seed-derived HMAC digest and advances a nonce; it does not calculate a game result, validate a wager, or debit/credit the wallet. The browser games remain local demo games. Do not call the games server-settled or provably fair, and do not move browser balances into the shared account.

The next implementation must run the exact game math in a trusted server environment, validate the committed seed and nonce, and use a single atomic D1 transaction/batch that claims the idempotency key, records the round, and updates the wallet and ledger together. It must reject reused keys/nonces, negative balances, mismatched game versions, and client-authored payout claims. Test concurrent duplicate submissions and forced failures against a disposable D1 database before enabling any settlement endpoint. Virtual credits only.


### Shared account server activity history
The authenticated Gamer Tag profile now requests `GET /api/wallet/history`. The Worker returns up to 60 newest records from `wallet_operations` and `game_round_settlements`, scoped to the signed-in player. Wallet deltas and game net results are returned in integer cents; the profile formats them for display. This read-only endpoint does not accept a player ID from the browser and requires an account bearer session.

The profile labels this as **server account activity** and explicitly excludes browser-local demo spins. Until trusted settlement is implemented, the round section remains empty; existing local demo transactions are not copied into this history. The endpoint requires migration 006 and the matching updated Worker. It has not been live-tested against a deployed Cloudflare D1 database.


### Stream reward credits now enter the wallet operation ledger
The code-drop and Make It Rain claim handlers now use D1 batches to create the unique claim, increment the event claim count, credit the player's server balance, add the legacy activity row, and write a completed `bonus_credit` record to `wallet_operations` as one atomic batch. Each event/player pair uses a deterministic idempotency key, and the operation stores the amount in integer cents plus a SHA-256 request hash. The authenticated wallet history endpoint therefore includes these server-issued stream credits.

This change applies to stream code and Rain claims only. It does not yet make tips, Vault transfers, bounties, raffle prizes, or slot wagers/payouts part of a fully idempotent transaction service. The claim routes require migration 006. D1 batch behavior and concurrent duplicate-claim handling still need integration tests against a disposable Cloudflare D1 database before production use.


### Atomic player-to-player tips (migration 007)

Apply `backend/migrations/007-idempotent-player-tips.sql` after migrations 002–006 and deploy the matching Worker. `POST /api/tip` now requires an authenticated Gamer Tag account session and a client-generated idempotency key. The Worker validates the recipient and amount, then uses one D1 batch to create a unique transfer record, debit the sender, credit the recipient, add both legacy ledger rows, and write both signed integer-cent `tip` operations to `wallet_operations`. A conditional transfer insert checks the sender's available credits before any guarded follow-up statement can change either balance.

The browser retains the same request key when retrying an unchanged tip after a network error. A successful retry returns the original transfer without moving credits again; reusing a key with different sender/recipient/amount details is rejected. Sender and recipient activity histories each receive their own signed entry. Tips are virtual credits only.

This implementation requires migration 007 and the updated Worker. It has not been live-tested against a deployed D1 database; verify insufficient funds, same-key retries, altered-payload key reuse, and concurrent duplicate requests against a disposable D1 database before public use.


### Atomic Hotbox Vault transfers (migration 008)

Apply `backend/migrations/008-idempotent-vault-transfers.sql` after migrations 002–007 and deploy the matching Worker. Authenticated server Vault deposits and withdrawals now use one D1 batch: a unique transfer record is conditionally claimed, active Play and Vault balances move together, the legacy activity row is added, and a signed integer-cent `vault_transfer` operation is written to the wallet history. Deposits start the five-minute lock; withdrawals are rejected until it expires and while the Vault balance is insufficient.

The Vault UI keeps the same idempotency key when retrying an unchanged transfer after a connection error. A completed retry returns the existing result without moving credits again; a key reused for a different direction or amount is rejected. Local preview Vault behavior remains separate when the backend is not configured.

This requires migration 008 and the updated Worker/API scripts. It has not been live-tested against D1; verify concurrent duplicate deposits/withdrawals, insufficient balances, lock timing, and altered-payload key reuse against a disposable database before public use.


### Atomic community Make It Rain (migration 009)

Apply `backend/migrations/009-idempotent-community-rain.sql` after migrations 002–008 and deploy the matching Worker and API bridge. The shared-account `POST /api/rain` route now requires a Gamer Tag account session and uses one D1 batch to claim a unique transfer, debit the sender only for the amount actually distributed, credit the selected active players, and write a signed integer-cent wallet-history operation for the sender and every recipient. The split is rounded down to whole cents; any remainder stays with the sender. A transfer with no eligible active recipients is rejected before any balance change.

The browser generates an idempotency key and keeps it when retrying the same amount and recipient count after an uncertain network response. The server returns the original distribution on a same-payload retry and rejects reuse of that key with changed details. Recipient IDs are recorded with the transfer for auditability. The route does not trust a browser-supplied recipient list or balance. This feature remains virtual credits only.

Migration 009 and the updated Worker/API files must be deployed together. Automated source-level smoke checks cover account auth, the atomic batch, balance guard, per-player wallet entries, integer-cent allocation and retry behavior. Live concurrency and D1 integration testing remain outstanding.


### Auditable Golden Ticket raffle draws (migration 010)

Apply `backend/migrations/010-auditable-raffle-draws.sql` after migrations 002–009 and deploy the matching Worker and browser API/control-panel files. The raffle list now includes closed-but-undrawn events and reports each player's tickets per raffle; a draw is rejected until the configured close time has passed. The Host/Mod-only draw uses server-generated cryptographic randomness with rejection sampling to avoid modulo bias, records the selected ticket roll and ticket totals, and uses a single guarded D1 batch to close the raffle, credit the winner, and write the prize to `wallet_operations` and the legacy ledger. A unique raffle constraint prevents a second winner or second prize.

The browser retains a draw idempotency key while the result is uncertain. Repeating the same request returns the recorded winner and prize; reusing the key for different details is rejected. The stored audit row captures the raffle, winner, ticket counts, selected ticket index, prize, operator, request hash and unique claim token. This is an auditable virtual-credit raffle draw; it is not a public cryptographic proof or a guarantee about ticket accrual. Ticket accrual remains disabled until wagers are authoritatively settled by the server. Migration 010 and updated Worker/API/control-panel files must be deployed together. Source-level smoke checks are added; live D1 concurrency tests remain outstanding.



## Recent Hits board and Big Win Replays (frontend feed)

The public `GET /api/hits` response now includes a limited, sanitized hit record with public Gamer Tag, game name, multiplier, win amount and timestamp. It deliberately omits `replay_json`; the public endpoint must not expose client-authored replay snapshots. The dashboard has a compact hit ticker, refreshed every 30 seconds while the page is visible, and the Recent Hits page separates server-recorded shared hits from local demo wins. The page also exposes the existing 50×+ local replay archive with replay controls. Local snapshots remain device-only and are not fairness proofs.

**Publishing is still gated:** there is no client-callable hit publisher. The current browser slot games do not produce trusted server settlements, so this feed will stay empty until a future trusted settlement service validates a round and writes its hit record. The existing game engines and payout math were not changed. The browser replay archive remains available for the illustrated local prototypes; server-verified replay playback requires trusted outcome storage and a verified game engine. Deploy the Worker and updated static assets together. These are source-level checks only; no live Worker/D1 integration test has been performed.



## Lounge Floor Chat: presence, VIP identity and slow mode

The authenticated `GET /api/presence` endpoint returns a five-minute online count and up to eight public display names with VIP tiers. It exposes no player IDs or private account fields. The chat panel refreshes this roster every 30 seconds while visible and refreshes when the tab regains focus. The chat renderer shows server-returned VIP tier labels and server Host/Mod badges; it no longer adds locally inferred staff badges to shared messages. `POST /api/chat` applies server-side slow mode: a player must wait at least 1.5 seconds between messages and is limited to eight messages in a rolling 30-second window. The browser chat still polls messages every six seconds. This feature requires the updated Worker and configured D1 backend; no live backend test is implied by source-level checks.

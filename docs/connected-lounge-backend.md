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
The browser slot engines still need to call the server round endpoint and reproduce the exact game result from its HMAC output before PitBoss may label their outcomes provably fair. Hit publishing/replay verification, Make-It-Rain distribution, raffle wager eligibility, bounty settlement, idempotency keys, abuse limits, and account recovery still require trusted server workflows. Never trust a client-submitted wager or win. Do not migrate localStorage balances automatically. Virtual credits only; no cash value or cash prizes.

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

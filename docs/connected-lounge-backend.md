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

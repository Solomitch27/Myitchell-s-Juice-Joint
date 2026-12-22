# Connected lounge backend

This folder contains the Cloudflare Worker and D1 schema for the shared-account version of Myitchell's Juice Joint. It is deliberately separate from GitHub Pages: the browser repository must never contain database credentials, Access service tokens, signing secrets, or privileged role credentials.

## Current release boundary

The website still runs its slot and blackjack rounds against a **browser-local virtual-credit demo wallet**. The Worker supports Gamer Tag accounts, server wallet records, Vault transfers, stream events, chat, and a seed-commitment demonstration. The Worker does **not** yet calculate and settle game rounds. Its `POST /api/round` endpoint returns an HMAC digest and advances a nonce; it does not debit a wager, generate a trusted game result, credit a payout, or feed VIP rewards. Do not enable a shared-wallet launch or describe current games as server-settled/provably fair.

The server API origin is intentionally blank in `js/lounge-config.js`. Do not set it to a guessed URL. Configure it only after a Worker is deployed and verified.

## D1 provisioning

Copy `wrangler.toml.example` to `wrangler.toml`, create the D1 database in Cloudflare, and replace only the `database_id` placeholder with the exact ID returned by Cloudflare. The example contains no secrets. From the repository root, apply the schema and migrations to the new database:

```bash
npx wrangler d1 execute mjj-lounge --remote --file=backend/schema.sql
for migration in backend/migrations/0*.sql; do
  npx wrangler d1 execute mjj-lounge --remote --file="$migration"
done
npx wrangler deploy --config wrangler.toml
```

Run this only against a newly created staging database first. Do not re-run the non-idempotent `ALTER TABLE` migrations against an already migrated database. The loop applies files in lexical order (002 through 010).

1. Create a Cloudflare D1 database dedicated to the lounge.
2. Apply `backend/schema.sql` once.
3. Apply each migration exactly once, in this order:

   - `002-community-events.sql`
   - `003-community-presence.sql`
   - `004-vip-rewards.sql`
   - `005-shared-accounts-stream-events.sql`
   - `006-wallet-settlement-ledger.sql`
   - `007-idempotent-player-tips.sql`
   - `008-idempotent-vault-transfers.sql`
   - `009-idempotent-community-rain.sql`
   - `010-auditable-raffle-draws.sql`

   The repository CI runs `python3 tools/backend-schema-check.py` against SQLite to verify the base schema, migration order, required tables and foreign keys. This is a schema check, not a substitute for a live D1 concurrency test.

4. Deploy the exact `backend/worker.js` revision from the reviewed branch. Bind the D1 database as `DB`.
5. Configure Cloudflare Access variables only where required by the legacy Access-authenticated endpoints: `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, and `ADMIN_EMAILS`. Keep secrets in Cloudflare, not Git.
6. Configure the Access application and an HTTPS API origin whose cookie behavior has been verified for the published site. Set Worker environment secrets (never commit these values):

   ```bash
   npx wrangler secret put ACCESS_TEAM_DOMAIN
   npx wrangler secret put ACCESS_AUD
   npx wrangler secret put ADMIN_EMAILS
   ```

   `ADMIN_EMAILS` should contain only the authorized admin identities expected by the Worker.
7. Set the public Worker origin in `js/lounge-config.js`. This is a public URL, not a secret. The current CORS allowlist is `https://solomitch27.github.io`; if the site moves to a custom domain, update and test the Worker allowlist before switching the frontend.
8. Create the official host and moderator Gamer Tag accounts. Provision their roles in D1 using the exact account IDs; never use a browser PIN as authorization.

## Before enabling shared-wallet play

A trusted settlement service is still required. It must:
- derive reproducible random output from the committed server seed, client seed and unique nonce;
- run the exact versioned game engine on the server, not accept client-authored boards or payouts;
- validate the wager, game version, maximum win and all feature-state transitions;
- atomically claim the idempotency key and fair-session nonce, debit the wager, credit the validated payout, and write the ledger and settlement records;
- reject insufficient balances, duplicate requests, stale nonces, mismatched engine versions and altered outcome payloads;
- derive VIP XP, rakeback, Recent Hits, bounties and raffle tickets only from the verified settlement record;
- pass duplicate-request, concurrent-request, forced-failure and recovery tests against a disposable D1 database before production.

The current slot engines have not been ported into a trusted Worker runtime. The existing seed-proof panel is not a game fairness certificate.

## Required live integration tests

Run against a separate non-production D1 database and a deployed staging Worker:
- registration, duplicate Gamer Tags, login lockout, logout and PIN change/session revocation;
- account balance consistency across two devices;
- Vault deposit cooldown, withdrawal confirmation, duplicate idempotency keys and insufficient funds;
- duplicate stream-code and Rain claims, expiry and claim-cap concurrency;
- Host/Mod role separation and auditability;
- chat limits, safe text rendering and rate limiting;
- raffle draw with duplicate submissions and verified server ticket rows;
- worker CORS, Access cookie/Bearer auth and failure behavior;
- game settlement concurrency and exact reproducibility (currently a blocker).

## Launch policy

Until trusted game settlement and live D1 integration tests pass, keep the connected-wallet and stream tools in preview/disabled state and label local game activity as demo-only. All credits and awards are virtual with no cash value. No production deployment is implied by a successful repository CI run.


The repository's browser workflow also opens every currently playable cabinet against the checked-out source, verifies the shared audio controls, and exercises the Blackjack deal/action flow. These are local-demo UI tests; they do not replace live D1 account, settlement, or concurrency tests.

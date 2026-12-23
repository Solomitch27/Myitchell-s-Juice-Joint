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

## Legacy browser wallet and Bonus Hunt import

The frontend now performs a one-time, local-browser import from `nyx1000_v2` and `nyx_saved_bonuses_v1` before the lounge UI loads. The import is versioned by `jj_legacy_migration_v1` and is idempotent.

- The two `nyx_*` source keys are read-only. The importer never rewrites or deletes them.
- Existing `jj_*` destination values are captured in `jj_legacy_import_backup_v1` before the imported wallet is made active.
- Play Balance and Vault are copied into the current local demo wallet. VIP XP and lifetime wagered totals are imported separately; the VIP tier is derived from the saved XP thresholds.
- Legacy rakeback, weekly/monthly claim timestamps, daily reload counters/reset time, Tab state/debt, raffle ticket count, gamer tag, and lifetime stats are preserved in the new local namespace. Historical raffle tickets and reward balances are not promoted to server-verified or claimable rewards.
- Full saved Bonus Hunt records are copied to `jj_saved_bonus_records_v1`; their game IDs are merged into the current `jj_bonus_hunt` list.
- The old `pinHash` is intentionally not copied into the new account system because its hash format and security properties are unknown. The original source save remains untouched; shared-account authentication must be established through the protected server account flow.
- `window.NyxStorage` is a compatibility facade for existing cabinets. Its `getWallet`, `saveWallet`, `getBonuses`, and `saveBonuses` methods operate on the new `jj_*` namespace and do not write back to the legacy keys.
- The old daily-reload counter is retained for review rather than automatically applied to the current Cage rule, whose one-per-rolling-24-hour behavior is different.

This is a browser-local data import, not a server account migration. It does not move balances between devices or into D1. A future authenticated server migration must be a separately reviewed, player-verified process and must not trust browser-submitted balances.

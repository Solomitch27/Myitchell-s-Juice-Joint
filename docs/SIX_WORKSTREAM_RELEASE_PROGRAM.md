# Midnight Lounge — six-workstream release program

This is a release-candidate work plan for the existing Myitchell's Juice Joint / Midnight Lounge. It is not authorization to merge or deploy.

## Release controls
- Work only on this branch until reviewed.
- Preserve the existing site, working game behavior, and approved raster artwork.
- No merge to main, GitHub Pages deployment, production database migration, balance migration, or public activation without explicit owner approval.
- Virtual credits only; no cash value or cash prizes.
- No SVG files, inline SVG, data-URI SVG, SVG libraries, or SVG references. Replace referenced assets with approved raster art before deleting any source.
- Fix source-of-truth code; do not append CSS override layers.
- Never describe simulated floor characters as real customers.

## Architecture decision required before backend implementation
The repository currently contains two competing backend directions:
1. Cloudflare Workers + D1 (backend/worker.js, docs/connected-lounge-backend.md, js/lounge-api.js).
2. Supabase Auth + Postgres wallet/economy schema (PR #12 and the connected Supabase project).
Do not connect both as independent authorities for the same account, wallet, round, VIP, chat, or community event. Select one authoritative backend and define a migration/compatibility boundary before implementing cross-system writes. Current connected Supabase project has the economy tables but no deployed Edge Functions; its data tables are empty. Do not infer that the Cloudflare Worker is deployed or that Supabase is wired to the live page.

## Workstream 1 — authoritative wallet and game settlement
- Keep browser-local credits explicitly labelled demo-only.
- Define a server-authoritative round contract: authenticated player, game ID/version, wager, idempotency key, server-generated round seed/nonce, authoritative debit, deterministic outcome replay, payout cap, atomic credit, immutable ledger entry.
- Reject client-supplied win amounts, house edge, RTP, VIP XP, rakeback, or raffle eligibility as authority.
- Add per-game server adapters and replay fixtures; verify insufficient funds, duplicate requests, concurrency, disconnect/retry, zero payout, maximum payout, and rollback.
- Do not enable real/shared wallet play until every playable game has a deterministic server verifier and end-to-end tests.

## Workstream 2 — shared social and community services
- Implement authenticated chat, presence, moderation, host/mod role checks, rate limits, and abuse controls on the selected backend.
- Make Rain, tips, bonus claims, bounties, raffles, and PitBoss actions server-authoritative, transactional, idempotent, and auditable.
- Accrue raffle tickets and bounty eligibility only from verified settled events.
- Keep simulated floor activity clearly marked as house simulation.
- Test cross-account visibility, permission denial, duplicate claims, concurrency, spam limits, and moderation actions.

## Workstream 3 — game coverage
- Audit every game card against its actual runtime, engine, artwork, status label, controls, wallet adapter, and regression tests.
- Current registry lists six live/demo games: Couch Lock, Solo's Stash, Christmas Heist, Bio Hazard 1000, Snowball Blitz, and Midnight Blackjack. A registry status is not proof of a production-ready backend integration.
- Separately verify Keno, Mines, and Crash before listing them as playable; otherwise keep them clearly unavailable/coming soon.
- Add launch, bet, spin/play, settlement, replay, error recovery, and mobile interaction tests for each game.
- Confirm every game uses the shared wallet abstraction and does not bypass the authoritative settlement layer when that layer is enabled.

## Workstream 4 — complete browser, accessibility, and responsive audit
- Run the all-destination desktop and mobile audit for Casino, Sportsbook, Live Casino, Cage, Promotions, VIP, Lounge, Recent Hits, PitBoss 27, Profile, search, and all drawers.
- Check page exceptions, console errors, failed/4xx/5xx requests, missing/decode-failed images, horizontal overflow, focus order, keyboard operation, accessible names, contrast, and touch targets.
- Run axe-core and Pa11y; review and fix findings at the owning component.
- Capture screenshots at phone, tablet portrait, tablet landscape, desktop, and wide desktop sizes.
- Validate all navigation controls actually render the intended destination and that search empty/match states work.

## Workstream 5 — release candidate and operational readiness
- Consolidate the accepted work into one reviewed candidate branch/PR; keep independent drafts out of main until their diffs and dependencies are reconciled.
- Run syntax checks, engine unit tests, statistical/RTP simulations, site smoke tests, schema/migration tests, game Playwright tests, accessibility checks, full-tab browser audit, and Lighthouse.
- Verify account confirmation, sign-in, reset/recovery, session refresh/revocation, RLS isolation, wallet ledger, backup/restore, monitoring, rate limits, and rollback.
- Document exact commit SHA, workflow URLs, artifacts, pass/fail/pending results, known limitations, and a rollback plan.
- Do not call the site launch-ready while any required test is pending or any production-critical feature is still local/demo-only.

## Workstream 6 — visual identity, assets, and codebase cleanup
- Preserve the premium speakeasy direction: obsidian, warm amber/gold, restrained forest green, walnut; keep the approved logo, welcome art, and custom game cabinets.
- Verify all referenced assets exist and decode; replace SVG art and icons with suitable raster artwork or accessible CSS/text fallbacks before removing originals.
- Audit CSS load order, duplicate selectors, obsolete overrides, duplicated state/event handlers, and competing feature implementations. Consolidate only after screenshots/regressions prove no behavior loss.
- Confirm hero/card art crops, cabinet scaling, chips, emblems, typography, chat width, and the six-item mobile dock at all target viewports.

## Current verified facts at kickoff
- Existing GitHub Actions runs reported successful game-playability/mobile checks and project-integrity checks on earlier recovery revisions; these do not certify the entire release candidate.
- A separate full-tab audit PR is draft and must be run against the exact candidate revision before its results count.
- Supabase project mjj-lounge is active in us-west-2; economy tables exist with RLS enabled and are currently empty. Supabase reports one informational RLS-without-policy finding on private.wallet_transfer_requests, plus unused-index notices.
- Supabase has no deployed Edge Functions at kickoff.
- The repository's current app uses local demo wallet credits; the account UI itself explicitly says game spins remain local until server settlement is connected.
- Snowball Blitz appears in the live registry, so its status must be reconciled with the existing PR #12 statement that it was previously marked Coming Soon. Tests must decide the real status; do not rely on stale documentation.
- PR #12, #17, #18, and #19 are draft work with overlapping ownership/dependencies. Reconcile diffs before any merge.

## Acceptance rule
Each workstream must have code, tests, and recorded evidence. A checklist/documentation update alone does not complete a workstream. Release status is GREEN only when all required gates pass on the same candidate commit and the owner explicitly approves release.
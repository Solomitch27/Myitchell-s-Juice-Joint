# Economy, VIP, Lounge Social and PitBoss 27 Specification

This document extends the existing Myitchell's Juice Joint game/lobby specification. It is an implementation brief for the virtual-credit social casino; it does not authorize a live deployment.

## Product and safety rules

- All balances, rewards, XP, vault funds, bonus-hunt entries and raffle tickets are virtual credits with zero cash value.
- Display the footer exactly as: "Hosted by Solomitc27 • Virtual credits only • No cash value • 21+ Entertainment Only".
- Show a lightweight first-visit 21+ acknowledgment before entering the lounge. Store the acknowledgment locally; do not represent it as identity or age verification.
- Official Host/Founder identity is **Solomitc27** in PitBoss 27, Host Reference headers, the default host chat profile ([HOST] Solomitc27), and footer branding.
- Preserve all existing working localStorage data and key names. In particular, never overwrite, rename, or reset `nyx1000_v2`, `nyx_saved_bonuses_v1`, VIP XP, or Vault balances during UI or feature updates. Use versioned migrations that read and validate existing data, preserve unknown fields, and provide rollback-safe writes.
- Exact repository image filenames must be verified before use. Image and CSS references must point to the exact lowercase repository filenames, including `bg-lounge.png`, `logo-juice-joint.png`, `hero-lounge.png`, and the actual square game-cover filenames. Do not guess filenames or leave broken image boxes.
- Add lightweight Web Audio API effects (reel ticks, cascade chimes, big-win fanfare, button clicks) behind one global mute state, available in the header and every game cabinet. No external MP3 files. Audio must respect browser autoplay rules and must never play before a user gesture.

## 1. The Cage — wallet, vault and house economy

### Play balance and daily reload

- A new local profile/session initializes with **$10,000.00** in virtual play credits only when no valid existing balance is present.
- Never reset an existing player's balance on page load, deploy, game update or schema migration.
- Daily Reload grants **$4,000** and has a five-claim progression/availability display. The claim timer resets every 24 hours. The precise meaning of "5/5 daily claims" should be represented clearly in the UI and implemented consistently; do not silently grant five reloads if the intended rule is one $4,000 claim per day.
- Persist claim timestamps and claim count alongside the wallet state.

### Hotbox Vault and Tilt Check

- Players can move virtual credits from active Play Balance into The Vault.
- Vault withdrawals require a confirmation: "Tilt Check: Confirm withdrawal to active play?"
- Transfers must be atomic within the local state model: debit one side and credit the other exactly once. Reject invalid, negative, non-finite or over-balance amounts.

### Zero-balance house tab

- Offer only when both active Play Balance and Vault are exactly $0.00.
- Advance a $2,500 virtual-credit house tab.
- While the tab is outstanding, garnish **30% of each winning spin payout** and apply the garnished amount to the tab principal. Credit the remaining 70% to the player. Never garnish the wager or a losing spin.
- Stop garnishing when the tab is repaid; cap the final garnishment at the outstanding amount.
- Show tab balance and repayment history transparently. Prevent duplicate loans.

### Bonus Hunt Queue

- Use the existing key `nyx_saved_bonuses_v1`; preserve its existing data and shape through migration.
- Let players/hosts save triggered Free Spins from any supported slot, with game identity, saved bonus state and creation time.
- Display and launch saved bonuses sequentially for a stream run. A queue entry must not be consumed until the bonus has successfully opened; prevent duplicate launches and accidental loss.

### Gamer Tag and 4-digit PIN profile

- Provide a lightweight profile modal for Gamer Tag and a 4-digit PIN to protect local backup/restore of balance, Vault and VIP XP.
- A client-only PIN and localStorage are not secure authentication and cannot provide reliable cross-device sync. Do not claim otherwise. For a real restore across devices, add a backend with salted PIN hashing, rate limiting, recovery and server-side profile records. Never store a plain PIN in localStorage, source code or public repository.
- Until that backend exists, label the feature as a local-device profile/backup prototype, not account security.

## 2. VIP Club, Rakeback and boosts

### Tier progression

XP is earned at **1 XP per $1 wagered**.

| Tier | XP threshold | Rakeback |
|---|---:|---:|
| Bronze | 0 | 0.25% |
| Silver | 5,000 | 0.50% |
| Gold | 15,000 | 1.00% |
| Platinum | 30,000 | 2.00% |
| Obsidian | 50,000 | 3.00% |

Obsidian includes the chat crown and boosted daily reloads. The exact boosted reload amount must be configured explicitly before implementation; do not invent it.

### Reward streams

1. **Instant Rakeback:** Accrues on each settled wager using the agreed formula: wager × configured house-edge rate × tier rakeback percentage. Claim at any time into active Play Balance. Use the actual settled wager and game configuration; do not estimate from displayed RTP.
2. **Weekly Boost:** One claim per seven-day period. Amount is based on VIP tier, the preceding seven days of wager volume and a lossback cushion when weekly net is negative.
3. **Monthly Bonus:** One claim per 30-day period. Amount is based on VIP rank, 30-day wager volume and monthly net profit/loss.

The weekly and monthly reward coefficients, lossback caps and Obsidian reload boost need explicit configuration values before coding; the UI must not imply a guaranteed amount before those rules are set. Store claim windows using timestamps and prevent duplicate claims across reloads.

## 3. Lounge Floor Chat and social feed

- **Recent Hits ticker:** Show settled wins of 50× or higher across supported games with Gamer Tag, game name, multiplier and payout. Only display verified game settlement events; never fabricate wins.
- **Live Chat:** Player messages, VIP rank badges, Obsidian crown, Host/Mod badges and peer-to-peer virtual-credit tipping.
- **AI Chat:** Interactive AI pit-boss commentary, clearly distinguished from human users and never presented as a real host or player.
- **Public Claim & Redeem:** Support `/claim CODE` and clickable Make It Rain banners. Validate eligibility and duplicate claims centrally when a backend is available; local-only demo claims must be labeled as local simulation.
- Add basic moderation, rate limits, message length limits and safe rendering. Never inject chat content as HTML.

## 4. PitBoss 27 — Host and Mod stream deck

### Roles and access

- Official Host: **Solomitc27**.
- Host access unlocks the full deck: Real-Time RTP Dial, house economy/balance overrides, Session Check (client seed, hashed server seed, spin nonce and net P/L), stream rundown and all stream event controls.
- Mod access unlocks only Stream Events and Chat Moderation. It must not expose RTP controls, seed controls or balance overrides.
- Host can change the Mod credential.
- The supplied Host and Mod PINs are configuration secrets, not credentials to embed in browser JavaScript. A static GitHub Pages client cannot securely gate privileged operations. Production access control requires server-side authentication, role checks and audit logs. Until then, any client-only deck is a clearly labeled visual/demo shell and must not control authoritative balances, RNG or rewards.
- Host and Mod badges are [HOST] and [MOD], with gold and emerald treatments respectively.

### Stream event tools

1. **Secret Stream Code Drop:** Host/Mod creates a code with a $1,000, $10,000, $25,000 or custom virtual-credit amount and a claim cap (for example, first 10 or 25 eligible viewers). Publish a gold alert banner. Enforce one claim per player and the global cap atomically on the server.
2. **Make It Rain:** Launch a 60-second claim window with a live countdown. Each eligible viewer can claim once before expiry. Sidebar countdown and chat banner must share one authoritative event timer.
3. **Stream Bounty Manager:** Publish a pinned multiplier challenge (example: first to hit 250× on Bio Hazard 1000 wins $50,000 virtual credits). Determine winners from verified settlement records, then allow Host to award. Log the award.
4. **Golden Ticket Raffle:** Award one ticket per $1,000 wagered, using settled wager totals and carryover for partial increments. Host/Mod can open an animated wheel/winner picker. Draw fairly from the eligible ticket pool, record the draw and automatically credit the virtual prize.

## 5. Audio and brand presentation

- Use one shared Web Audio sound manager and one persisted global mute preference.
- Expose the same mute state in the site header and every cabinet; changing it in one place updates all others.
- Generate short procedural effects only after user interaction; keep effects lightweight and avoid continuous background audio.
- Apply Solomitc27 host branding consistently without changing existing game identities or custom artwork.

## 6. Data integrity and release acceptance

- Existing localStorage keys and player values survive refresh, navigation, feature upgrades and version migrations.
- Wallet transfers, tab garnishes, rakeback claims, reloads, code claims, rain claims, tips and raffle awards cannot double-apply.
- Game settlements are the single source of truth for wager XP, rakeback, Recent Hits, bounties and raffle tickets.
- The client must not be treated as authoritative for RNG, RTP, balance overrides, role permissions or prize awards. A backend is required for real multi-user streams and trustworthy fairness claims.
- Validate every repository image URL against the actual tracked file and test for failed network/image loads at desktop and mobile sizes.
- Test first-visit acknowledgment, returning-player behavior, mute synchronization, storage migration, wallet edge cases, timers, role separation, chat moderation and all claim caps.
- No production release until the above are implemented and end-to-end verified. No live deployment without explicit approval.

## Implementation dependencies / unresolved values

Before implementing the reward engine, define the weekly boost tier base amounts, weekly lossback formula and cap, monthly bonus coefficients/formula, and Obsidian reload boost. For real multi-user features, establish a backend/authentication and authoritative wallet/settlement service; localStorage alone is suitable only for a single-device demo.

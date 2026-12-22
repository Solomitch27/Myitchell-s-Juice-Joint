# Pre-launch UX, Visual Architecture & Cleanup Audit

Audit date: 2026-12-22  
Target: `art/restore-lobby-chips-and-game-asset-audit` (draft PR #10)  
Live deployment: unchanged. This document is an evidence-based audit and refactor plan, not a claim that cleanup or release QA is complete.

## Executive verdict

The project has a strong original identity and a meaningful set of custom game assets, but it is not yet at a clean launch standard. The largest maintainability/performance risk is accumulated CSS override layering: `index.html` currently loads 24 stylesheets, includes a large inline responsive override, and the base `css/style.css` is approximately 238 KB. The stylesheet contains sequential "PROMPT" blocks and repeated component/media-query definitions. This is a strong indicator that previous visual fixes were layered rather than consolidated at their source.

Do not delete CSS files or remove selectors by filename/age alone. Several later files contain currently active fixes. First map selector ownership and computed styles, then consolidate into a small set of intentional layers and prove visual parity at all target breakpoints.

## 1. Evidence captured

- Live public page text/structure was fetched from the deployed GitHub Pages URL. It exposes the header/search, $10,000 play balance, wallet and account controls, THE JOINT, Make It Rain, Featured Games, Casino Lobby, Vault, jokes, live chat/floor activity, lounge and footer.
- The current branch's `index.html` was inspected. It loads 23 CSS files and contains an inline responsive override with high-specificity `!important` rules for tablet/mobile layout.
- `css/style.css` is approximately 238,413 characters and includes the base design plus many appended prompt-numbered overrides, including multiple overlapping definitions for game grids, game art, cards, header, sidebar, responsive layout and mobile navigation.
- `css/game-art-fallbacks.css` also contains lobby layout/card styling, not just image fallbacks. This mixes responsibilities and duplicates rules already present in the main stylesheet.
- `js/games.js` is a useful central game registry for the six current flagship titles.
- `js/wallet.js` currently initializes and persists the demo wallet under `jj_demo_balance` and `jj_demo_vault`, rather than the desired canonical `nyx1000_v2` schema. It also persists daily reload, tab, transaction, wager and raffle state under separate keys. Any migration must be additive, versioned and non-destructive.
- Resolved in the current draft: The Cage now allows one $4,000 reload per rolling 24 hours at exactly $0.00, with a five-claim progress tracker, and the emergency Tab is capped at $2,500. Regression tests cover the 24-hour boundary, persisted progress, Tab cap and 30% payout garnish.
- The public site currently labels the balance as virtual play balance and the footer says virtual credits/no cash value. The supplied 21+ acknowledgment and full Solomitc27 host footer wording still need verification against the current rendered UI.
- The current game registry marks Couch Lock, Solo's Stash, Christmas Heist, Bio Hazard 1000 and Midnight Blackjack as live demos, while Snowball Blitz is coming soon. "Live" must be understood as a local demo/prototype, not production multiplayer or a completed server-settled game.

## 2. Stake-inspired design patterns worth adopting

Use Stake as a usability benchmark, not as a pixel-for-pixel visual template. Public Stake.us help material and independent descriptions show a consistent product structure:

1. **Persistent top utility bar:** brand/section navigation, balance/wallet, search and account/notifications remain easy to reach.
2. **Clear left navigation:** favourites, recent games, challenges, originals, slots, table games, promotions and support are grouped predictably; sidebar can collapse to preserve play space.
3. **Lobby discovery hierarchy:** promotional/featured area, search, category tabs and clearly separated game shelves. Users can find a game by title or category without scrolling through an undifferentiated wall.
4. **Consistent game cards:** recognizable cover, concise game title, optional provider/status/active-player metadata, and a clear action. Cards use consistent dimensions and image treatment.
5. **Social chat as a deliberate utility:** chat can be opened/collapsed without taking over the game grid or forcing a narrow content column.
6. **Wallet and VIP are first-class destinations:** balances, vault, rewards and profile should be reachable in one predictable place.
7. **Responsive adaptation:** desktop can use a side navigation and optional chat rail; tablet should prioritize content; mobile should use compact navigation and a collapsible chat surface.

For Juice Joint, preserve the custom Midnight Lounge/speakeasy atmosphere, illustrated medallions, bespoke cabinets and game-specific palettes. The improvement is hierarchy, spacing, navigation clarity, card consistency and speed—not copying Stake's branding, artwork, exact color scheme or page composition.

## 3. Side-by-side product comparison

| Experience | Stake-inspired pattern | Current Juice Joint evidence | Recommended direction |
|---|---|---|---|
| Header | Persistent compact utility bar | Balance and multiple controls are present; header CSS is overridden in several layers | One canonical header component; group balance/wallet/profile/audio; avoid wrapping into a tall mobile stack |
| Navigation | Collapsible sidebar with grouped destinations | Desktop sidebar plus separate mobile nav; inline overrides force layout | One navigation model with desktop collapse and mobile bottom navigation; remove conflicting grid/flex rules after parity tests |
| Lobby | Search + category tabs + curated shelves | Featured Games and Casino Lobby exist; category and shelf hierarchy is evolving | Add a clear discovery row: search, category filters, featured originals, continue playing, new games; keep disabled games visibly labeled Coming Soon |
| Game cards | Consistent art, title, metadata and play action | Six custom chips/covers; CSS card rules repeated in multiple files | One card component contract and one authoritative CSS block; use contain/crop intentionally per asset aspect ratio |
| Chat | Optional right-side social panel | Chat/floor activity and simulation are present; hidden at some breakpoints and reintroduced at others | Desktop collapsible rail; mobile drawer/sheet; never let chat silently disappear or crush the grid |
| Wallet/Vault | Clear balance and protected vault actions | Cage/Vault UI exists; local demo wallet has legacy keys and rule mismatches | Stabilize wallet state/migration first; then polish visual flow and transaction history |
| VIP | Visible tier/progress and rewards | VIP CSS/modules exist, but no full production settlement/account integration | Expose progress and claims only when backed by real persisted calculations; mark demo-only where appropriate |
| Trust/fairness | Clear account, history and fairness surfaces | PitBoss panels exist, but seed proof is not connected to outcome generation | Label as demo until server-side RNG, commitment, nonce and settlement are genuinely connected |

## 4. Root-cause cleanup plan

### Phase A — Establish a safe baseline
- Keep all work on the existing draft branch or a child branch; do not deploy or merge without approval.
- Capture full-page and viewport screenshots at 1920, 1440, 1280, 1024 landscape, 820, 768 and 390/375 widths.
- Record current DOM structure, computed styles and interaction behavior for header, sidebar, featured shelf, lobby cards, chat, vault, modals and footer.
- Record console errors, failed network requests, image decode failures, long tasks and layout shifts.

### Phase B — CSS consolidation (highest priority)
- Build a selector ownership map across all 23 stylesheets and inline CSS.
- Identify duplicate selectors, conflicting declarations, stale prompt-numbered blocks, obsolete experiments and unused stylesheets.
- Move each component's authoritative rules beside its component layer: tokens/base, shell/navigation, lobby/cards, panels/modals, game cabinets, responsive rules.
- Remove duplicate/obsolete rules only after confirming no active component depends on them.
- Replace broad `!important` and ID-heavy override chains with component-scoped rules and explicit layout breakpoints.
- Keep the original visual appearance during the first consolidation pass; visual redesign comes after the cascade is predictable.
- Keep `game-art-fallbacks.css` focused on image failure states; move lobby/card layout rules into the canonical lobby layer.

### Phase C — Asset integrity and performance
- Inventory every local `<img>`, CSS background and preload against exact repository paths, including case-sensitive filenames.
- The requested friendly names `bg-lounge.png`, `logo-juice-joint.png`, and `hero-lounge.png` are not present in the inspected repository tree. Existing matching assets include `assets/optimized/midnight-juice-joint-casino-lounge.webp`, `assets/optimized/moody-luxurious-speakeasy-lounge.webp`, `assets/optimized/myitchell-s-juice-joint-logo.webp`, and `assets/optimized/welcome-to-the-juice-joint.webp`. Use actual existing paths or explicitly add approved files; do not point markup at filenames that do not exist.
- Verify all six game covers and chips, optimized artwork, symbol atlases and cabinet art.
- Remove stale Bubble CDN dependencies where local source art is already available and approved; preserve existing uploaded art rather than substituting generic imagery.
- Keep only critical above-the-fold preloads; lazy-load below-the-fold game art; set intrinsic dimensions/aspect ratios to prevent layout shifts.
- Avoid loading unused game assets before a player opens that game.

### Phase D — Interaction and release hardening
- Verify navigation, search, category filters, game launch/close, favorites, bonus queue, wallet/vault, reload, tab, profile, chat, mute and modals.
- Reconcile the wallet product rules (daily reload eligibility/count, tab amount, debt garnish, vault lock/withdrawal confirmation) before visual implementation.
- Preserve existing localStorage keys and perform a tested additive migration; never reset balances or XP during CSS/layout work.
- Ensure Host/Mod secrets and balance overrides are not trusted to client-side PIN checks. Production privileges require a server-authoritative permission check.
- Keep RTP/fairness labels honest: client-only demo seeds are not proof of fair outcomes.
- Verify reduced-motion behavior, keyboard focus, accessible labels, contrast, touch targets, and 60fps animation on real devices.
- Test all critical journeys from a clean browser and from a browser with existing stored balances/profile data.

## 5. Release blockers

- CSS is request-bundled in two ordered files, but selector ownership and duplicate/obsolete rule cleanup are not complete. Bundling is a transport optimization, not proof that the cascade is maintainable.
- No current screenshot-backed visual audit has been completed in this pass; browser automation and the earlier PR workflow screenshots are separate evidence, not substitutes for fresh captures.
- Wallet storage and product rules are inconsistent with the newer canonical specification.
- Server-side account, host/mod authorization, outcome generation and settlement need to be verified before those features are presented as secure/production.
- Game prototypes still have advertised mechanics that are not implemented in full; Coming Soon titles must remain disabled until built.
- Exact asset path audit is incomplete; the three requested friendly PNG filenames are absent from the inspected tree.

## 6. Acceptance criteria before calling the visual cleanup complete

- A small, intentional set of authoritative stylesheet layers; no unexplained cascade overrides or dead CSS. The current two-bundle transport layer is only an interim performance improvement.
- No missing images, console errors, horizontal overflow or broken navigation at supported widths.
- Header, navigation, featured shelf, lobby, chat and wallet maintain consistent spacing and clear hierarchy.
- Search/filter and every visible action works.
- No data loss across refresh, update or storage migration.
- Mobile and desktop screenshots reviewed side by side.
- Automated smoke, accessibility and responsive checks pass on the actual branch source.
- A separate end-to-end product audit confirms games, wallet and session data—not just appearance.

## Reference sources

- Stake.us VIP program and reward structure: https://help.stake.us/en/articles/6790075-stake-us-vip-program-overview
- Stake.us VIP club overview: https://help.stake.us/en/articles/8570642-vip-club-overview
- Stake.us lobby usability overview (third-party): https://blask.com/score/sweepstakes-casinos/stake-us/
- Stake.us experience and navigation overview (third-party): https://next.io/sweepstakes-casinos-us/stake-us/

These sources inform general interaction patterns only. Juice Joint retains its own brand, mechanics, artwork and virtual-credit positioning.


## Latest draft implementation pass

- The Cage now enforces one $4,000 zero-balance reload per rolling 24-hour period, displays a five-claim progression counter, and caps the zero-balance Tab at $2,500 with 30% of future wins garnished toward repayment.
- Added automated wallet regression coverage for the 24-hour boundary, persisted five-claim progress, the Tab cap, and win garnishment.
- Header and game-cabinet sound controls now share the same persisted mute state. Bio Hazard, the multi-slot cabinets, and Midnight Blackjack expose the shared control; spin/cascade/win effects route through the shared procedural audio manager.
- The 21+ acknowledgment now moves keyboard focus into the gate and keeps Tab focus within the confirmation until accepted. It remains an acknowledgment, not identity verification.
- Added an automated SQLite validation of the D1 base schema and migrations 002–010, and documented backend provisioning and the trusted-settlement release gate in `backend/README.md`.
- Extended the browser playability workflow to exercise every currently playable cabinet and verify cabinet/header audio synchronization. The run against the latest source is pending; do not mark this check passed until its exact-head artifact is available.
- The core wallet, game and community services are still not a production-connected shared game economy. The Worker API origin is blank and must be provisioned/configured; trusted server-side game settlement remains the largest launch blocker.

- PitBoss no longer accepts hardcoded/local Host or Mod PINs. It remains locked until a signed-in account has a matching server-provisioned role; the browser cannot grant roles or submit a manual raffle ticket list.
- Midnight Blackjack now includes up to four split hands, split-ace one-card stands, double after split, Ace-upcard insurance at 2:1, 3:2 natural blackjack, dealer stands on soft 17, and the requested 120ms card-slide motion. The full cabinet browser test is being extended to exercise those states.
- Offline live-chat placeholders and the fake static Make It Rain countdown were removed. The local chat is explicitly marked as local-only; the rain timer is shown only for an actual server event.

- Legacy browser-data migration is intentionally not guessed: the current repository does not define the `nyx1000_v2` object shape, the `nyx_saved_bonuses_v1` queue schema, or the legacy VIP XP field names. Those keys remain untouched. A verified migration cannot be completed until the exact stored payload shape is captured; silently initializing the new `jj_demo_*` wallet beside an existing legacy wallet would risk showing the wrong balance.

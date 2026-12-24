# New High-Volatility Slots — Design Roadmap

Status: **planned concepts; not yet implemented or playable**  
Project: Myitchell's Juice Joint  
Art standard: bespoke, richly illustrated cabinet and symbol art consistent with the Bio Hazard 1000 benchmark.

These ten concepts extend the existing portfolio. They are not replacements for the six current flagship games. Named commercial titles are broad inspiration references only; final art, names, math, layouts, and implementation must be original.

## 1. Dead Man's Hand
- Reference direction: Western outlaw duel; broad inspiration from Wanted Dead or a Wild / 2 Wild 2 Die.
- Layout: 5×5.
- Core feature: VS Duel Expanding Reels. A VS badge expands its reel into two outlaw gunfighters carrying 2×–100× multipliers. The duel selects a winning multiplier, applied to each winning payline crossing that reel.
- Motion: 350ms vertical curtain expansion with gunshot flash and muzzle-smoke particles; winning multiplier badge flips in with a 200ms scale-bounce.
- Math decisions: duel selection probabilities, tie behavior, reel stacking, and payout scope.

## 2. Blackout Protocol
- Reference direction: Post-apocalyptic bunker; broad inspiration from Mental / xWays Hoarder.
- Layout: 5×4.
- Core feature: Splitter Cells and Radiation Multipliers. Marked Quarantine Frames split a contained symbol into 2 or 4 stacked copies, increasing ways (target design ceiling: 100,000+). Geiger Orbs add +2× to +50× to the relevant reel header.
- Motion: 180ms horizontal laser-cut slice; split pieces fan out within cell bounds without overlapping neighbors.
- Math decisions: how split copies count for ways, whether split effects chain, and how header multipliers combine.

## 3. Neon Ronin
- Reference direction: Cyberpunk Tokyo alley; broad inspiration from Razor Shark / Retro Tapes.
- Layout: 5×4.
- Core feature: Mystery Stacks and Nudge Reveals. Four-high Cyber-Katana Mystery Stacks nudge down one row per spin, then reveal matching high-pay samurai gear or Golden Oni Coins worth 1×–1000× the bet.
- Motion: unified 1×4 frame; 220ms cubic-bezier downward nudge; all mystery stacks open together with a 250ms slash effect.
- Math decisions: whether coins are instant awards, how nudges persist, and how multiple stacks resolve.

## 4. Iron Syndicate
- Reference direction: Mob heist; broad inspiration from The Dog House Megaways / Le Bandit.
- Layout: 6×5.
- Core feature: Sticky Multiplier Wild Safes and Gold Safe Squares. Wild safes land with 2× or 3× multipliers and remain locked for the Free Spins round. Winning combinations leave Brass Plates; a Syndicate Boss landing converts plates into 1×–500× cash coins.
- Motion: 160ms metallic lock-clank and micro-shake; pinned corner multiplier badge pulses when involved in a win.
- Math decisions: plate persistence, coin conversion rules, and bonus retriggers.

## 5. Overdose 1000
- Reference direction: Underground rave / neon chemistry; broad inspiration from Gates of Olympus 1000 / Sweet Bonanza 1000.
- Layout: 6×5 scatter pays; 8+ matching symbols anywhere pay and tumble.
- Core feature: Neon Drop Bombs and Adrenaline Vials with 2×–1000× multipliers. Vials collected during cascades sum into a persistent Free Spins bonus multiplier.
- Motion: 200ms neon shockwave symbol pop; 240ms gravity drop; vials detonate at tumble end and send energy arcs to the total-win counter.
- Math decisions: scatter awards, bonus trigger, retrigger, multiplier persistence, and win cap.

## 6. Penthouse Afterhours
- Reference direction: VIP rooftop lounge / side-stage host concept.
- Layout: 5×4.
- Core feature: Side-Stage Host Level-Up Meter. VIP Chip symbols fly into a vertical meter beside the animated host. Every five chips upgrades the lowest-paying symbol into a high-pay gold emblem, awards +2 spins, and advances the global win multiplier through 2× → 3× → 5× → 10×.
- Motion: 300ms curved Bezier chip flight; host celebration and symbol-morph flash on level-up.
- Math decisions: meter carryover, level cap, chip collection timing, and global multiplier scope.

## 7. Apex Predator
- Reference direction: Dark jungle apex hunt; broad inspiration from Buffalo King Megaways / Raging Rhino.
- Layout: 6×4.
- Core feature: Stacked High-Pays and Multiplying Wilds. Black Panther and White Tiger symbols land in seamless 2–4-row vertical stacks across reels. Claw Wild multipliers of 2×, 3×, and 5× multiply together on winning ways (example: 2× × 3× × 5× = 30×).
- Motion: multi-row animal art renders as one tall banner, not repeated miniature symbols; 420ms reel-stop bounce.
- Math decisions: stack-generation weights, wild combination order, and cap handling.

## 8. Vault 777
- Reference direction: Brutalist bank vault; broad inspiration from Chaos Crew 2 / Stake Originals.
- Layout: 5×5.
- Core feature: Reel-Header Multiplier Climbers. Each of five columns begins at 1×. Cracker Tools add +2× to +25× to a column header; Master Keys multiply that header by ×2, ×3, or ×5. Bonus payout uses the sum of all five column headers.
- Motion: 180ms mechanical odometer digit flip; vertical laser highlights the boosted column.
- Math decisions: header reset timing, multiple tool/key resolution, and payout relationship to winning columns.

## 9. Grim Harvest
- Reference direction: Dark reaper / cursed orchard; broad inspiration from Hand of Anubis / RIP City.
- Layout: 5×5.
- Core feature: Soul Orb Reels and Expanding Reaper Wilds. Scythe Wilds expand downward to the bottom of a reel when they can connect a win. Passing through a Soul Orb absorbs its 2×–100× multiplier for the expanded column.
- Motion: 90ms per row downward slice; soul-flame burst on orb absorption; combined multiplier badge locks at the center of the expanded reel.
- Math decisions: orb collection order, multiple-orb combination, and expanded-wild persistence.

## 10. High Stakes
- Reference direction: Classic high-limit VIP table / vault challenge; broad inspiration from Limbo / Mines / Cash Eruption.
- Layout: 5×3.
- Core feature: Hold & Spin Diamond Lock. Six or more Platinum Chips or Diamonds trigger three respins on a clean 15-position vault grid. Filling all 15 positions awards the 10,000× Grand Jackpot.
- Motion: 320ms normal / 130ms turbo reels; 150ms metallic coin-lock scale-snap; when five positions are locked, a 1.2s glowing-border suspense spin.
- Math decisions: respin reset rules, symbol values, full-grid probability, and confirmation that the 10,000× jackpot stays within the platform-wide 10,000× cap.

## Universal stacking and animation guardrails

1. True multi-cell stacking: A 2-, 3-, or 4-row symbol is one semantic visual container spanning the required grid rows (grid-row: span N). Artwork scales cleanly; do not render duplicate mini-symbols or clipped borders.
2. 60fps-friendly motion: Animate reel drops, nudges, and flying meter trails with GPU-friendly transform: translate3d() and opacity. Avoid top/left layout shifts. Respect reduced-motion preferences and keep layout stable on mobile and desktop.
3. Non-blocking celebrations: Multiplier bursts, expanding wild banners, and symbol-morph flashes should generally last 200–350ms and be immediately skippable by tap or Spacebar. Do not block input or delay settlement; turbo mode must remain responsive.
4. Asset quality: Use original custom illustrations, crisp at small reel sizes, with dedicated Wild, Scatter, multiplier, bonus, and feature assets. No emoji placeholders.
5. Shared engine contracts: All games use the existing shared wallet/settlement interfaces, global max-win enforcement, sound mute state, telemetry, and accessible controls. Do not create separate balance stores or overwrite existing localStorage keys.
6. Math before polish: Each game requires a documented math model, symbol weights, feature probabilities, RTP simulation, volatility/hit-rate analysis, and max-win tests before being described as production-ready. Do not claim a target RTP until validated.
7. Performance and correctness: Test animation stacking, turbo/skip, resize, reduced motion, touch input, keyboard input, and payout settlement at desktop/tablet/mobile sizes.

## Delivery order

These are roadmap additions, not a commitment to build all ten before stabilizing the current flagship games. Prioritize the shared wallet/settlement foundation and complete existing flagships first. Then select new games by portfolio variety and art readiness. Build one complete vertical slice at a time: math spec → original art → engine → integration → automated and browser QA.

## Status

All ten concepts are recorded as planned. No playable implementation, art package, RTP certification, or release status is implied by this document.

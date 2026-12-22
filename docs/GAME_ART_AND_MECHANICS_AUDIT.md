# Myitchell's Juice Joint — Game Art, Lobby Chips & Mechanics Audit

Audit baseline: `main` at the time this document was created. This is an inventory and implementation plan, not a claim that every prototype is production-ready.

## 1. Lobby chip visibility — fixed in this branch

The game-card renderer already outputs a `.jj-game-chip` image for each registered game. Two later CSS rules suppressed it:

- `css/style.css`: a global `.jj-game-chip { display:none!important; }` rule.
- `css/game-art-fallbacks.css`: a second rule hid chips inside `#jj-casino-lobby`.

Both suppressions have been removed. The existing chip art is now allowed to render in the main casino lobby. The featured hero shelf remains a separate, cleaner presentation and may continue to omit the small chip overlay.

The chip SVGs are currently 200×200 round logo medallions. They are branded, but materially simpler than the detailed illustrated game-symbol art. The next art pass should deepen each chip with its own game-specific illustrated emblem, matching the established Bio Hazard art quality bar. Do not replace game artwork with emoji or generic stock icons.

The first cover-art repair is also included in this branch: the Bio Hazard, Solo's Stash, and Christmas Heist cabinet previews now give their internal symbol uses explicit dimensions; Couch Lock's preview now embeds its symbol definitions locally instead of relying on external SVG `<use>` references that were not appearing inside the card's `<img>`. This fills the previously empty black reel wells with the existing original symbols. Snowball Blitz and Blackjack already show their inline cabinet motifs.

## 2. Existing flagship artwork and game implementation

| Game | Existing repository art | Current implementation status | Missing / mismatch against the supplied cabinet spec |
|---|---|---|---|
| Bio Hazard 1000 | `assets/games/bio-hazard.svg`, `assets/chips/bio-hazard.svg`, `assets/symbols/bio-hazard.svg`, `assets/symbols/bio-hazard-art-atlas.svg/.webp`, source PNG and optimized atlas | Dedicated 6×5 demo engine exists | The lobby label says “15,625 ways” although the design describes scatter-pays. Reconcile the label and pay rules; retain the custom illustrated atlas. Verify the 10,000× cap and 100×/500× global buy policy centrally. |
| Couch Lock | `assets/games/couch-lock.svg`, `assets/chips/couch-lock.svg`, `assets/symbols/couch-lock.svg`, `assets/symbols/couch-lock-real-art.webp`, bulldog mascot | Playable 7×7 prototype and a separate math engine exist | Current multi-slot prototype has cluster/tumble play, but the complete Sugar Rush-style marked-cell doubling through 1,024× and sticky free-spin persistence must be verified against the final spec. |
| Santa's Vault / Christmas Heist | `assets/games/christmas-heist.svg`, `assets/chips/christmas-heist.svg`, `assets/symbols/christmas-heist.svg`, source cabinet/symbol PNG and optimized cabinet art | Playable 5×3 prototype with a Gift-triggered Hold & Win | Current board is 5×3, not the requested 5×4 or 6×5. Current trigger is 4+ Gifts, not 3+ Vault Scatters. The coin/safe/key collection set, expanding multiplier wilds, and two-scatter suspense sequence are not implemented. Add Vault Coin, Collector Safe, Multiplier Key, and Vault Scatter art. |
| Solo's Stash | `assets/games/solos-stash.svg`, `assets/chips/solos-stash.svg`, `assets/symbols/solos-stash.svg` | Playable 5×4 prototype with expanding full-reel Wilds | Current engine does not implement the VS duel multiplier or sticky expanded Wilds throughout Free Spins. Add dedicated Scatter and VS/Duel art. |
| Snowball Blitz | `assets/games/snowball-blitz.svg`, `assets/chips/snowball-blitz.svg`, `assets/optimized/neon-winter-slot-symbol-showcase-1-.webp`, `assets/optimized/snowball-blitz-enchanted-ice-slot-frame-1-.webp`, `assets/optimized/snowball-blitz-frostbound-fortune.webp` | Lobby entry is marked coming soon; no dedicated slot engine/config is registered in the multi-slot engine | The existing 4×4 winter symbol showcase is not yet exposed as a dedicated symbol atlas under `assets/symbols/`. Build its 6×5 scatter-pay engine, multiplier-bomb tumble sequence, Frostfall bonus, and mystery blocks. The current registry metadata incorrectly describes a 5×5 / 5×3 game. |
| Midnight Blackjack | `assets/games/midnight-blackjack.svg`, `assets/chips/midnight-blackjack.svg` | Standalone playable blackjack demo exists | Current main-branch prototype explicitly has no Split or Insurance option. Add Split, verify double-down eligibility and dealer soft-17 behavior, and implement the requested 120ms card-slide timing. Do not assume the art badge is a substitute for a full table felt/card treatment. |

### Asset quality notes

- Bio Hazard's original symbol atlas is the best available symbol-art benchmark: bespoke objects, heavy illustrated detail, controlled neon lighting, metallic framing, and distinct game-specific color language.
- The Snowball Blitz source art already includes a coherent winter symbol family (star, snowflake, pinecone, moon, mitten, cocoa, bell, lantern, fox, owl, wolf, crown, orb, Wild, Scatter, Mystery Chest) and a matching cabinet frame. Preserve and migrate this art; do not redraw it with generic placeholders.
- Christmas Heist and Solo's Stash already have original SVG symbol definitions. Extend those sets with the missing feature symbols rather than replacing the existing ones.
- Current chip SVGs are mostly text-led medallions. They are present but were hidden by CSS. Reintroduce them first, then upgrade each emblem with custom illustrated motifs.

## 3. Additional games already prototyped in the repository's unmerged development work

The open draft PR `build/engine-foundation-033` contains code for:

- Midnight Keno — 5 picks from 40; 10 drawn; paytable test reports 96.5641755% theoretical RTP.
- Midnight Mines — 25 tiles; configurable mine count; safe-tile multiplier and cashout.
- Midnight Crash — rising multiplier and cashout before crash.
- Midnight Plinko — 8-row pin board; current prototype uses a 97% theoretical return.
- Midnight Dice — configurable over/under chance; 97% model.
- Midnight Roulette — European single-zero wheel.
- Midnight Blackjack — also contains a separate 1–4 seat same-device pass-and-play implementation.

These are real code prototypes, not merely roadmap titles. However, they are not in the current `main` registry/runtime. Their original PR explicitly describes them as browser-local virtual-credit prototypes, and says the fairness seed journal is illustrative rather than connected to game RNG or settlement.

Do not merge that old branch wholesale: it has diverged substantially from current `main`. Port and test the individual game modules into the current wallet, app, navigation, and design system. The current branch also lacks their dedicated `assets/games/midnight-*.webp` covers and `assets/chips/` art.

## 4. Dark-fantasy trio and future originals

No confirmed current-main assets or engines were found for:

- Mimic Mayhem
- Vamp's Vault
- Wisp Keeper
- Nyxara 1000
- Dragon's Inferno
- Dead Zone
- Nerd Unit

Treat these as original productions requiring their own symbol atlas, feature symbols, cabinet frame, lobby chip, paytable, and math model. Do not mark them playable until those parts are implemented and tested.

## 5. Reference-game research — mechanics to learn from, not copy

- **Gates of Olympus 1000**: 6×5 grid, 8+ matching symbols anywhere, tumbling wins, 2×–1,000× multiplier symbols summed at the end of a tumble, 4+ Scatters for 15 Free Spins, and +5 spins for 3+ bonus scatters. The official release describes a 15,000× maximum. Our global 10,000× cap is a deliberate house rule and must override reference-game caps.
  - https://www.pragmaticplay.com/en/games/gates-of-olympus-1000/
  - https://www.pragmaticplay.com/en/news/zeus-strikes-mighty-multipliers-in-pragmatic-plays-latest-release-gates-of-olympus-1000/
- **Sugar Rush 1000**: 7×7 grid, 5+ adjacent cluster pays, tumbling, positions mark after wins, and spot multipliers double up to 1,024×; marked spots persist through Free Spins. This is the direct mechanical reference for Couch Lock.
  - https://www.pragmaticplay.com/en/games/sugar-rush-1000/
- **Wanted Dead or a Wild**: 5×5 paylines and DuelReels; VS symbols expand into wild reels and reel multipliers affect connected wins. This is the strongest reference for the expanding-reel duel idea in Solo's Stash and part of Santa's Vault.
  - https://www.hacksawgaming.com/games/wanted-dead-or-a-wild
- **Le Bandit**: 6×5 cluster pays, cascades, Golden Squares activated by a Rainbow, coin values, clover modifiers, and Pot of Gold collectors. This is a useful reference for a collection sequence, but its actual feature is not the same as a conventional three-respin Hold & Win.
  - https://www.hacksawgaming.com/games/le-bandit
- **Bloodthirst**: Hacksaw describes it as a 5×4, 10-payline game. Its distinctive feature is stacked monster symbols expanding into Monster Reels / a Monster Takeover, not a Blood Moon multiplier-orb system. Use the monster-reel presentation as inspiration for Vamp's Vault; the Blood Moon orbs and Hold & Win vault are our own hybrid mechanics.
  - https://www.hacksawgaming.com/news/february-news-round-up
  - https://stake.us/casino/games/hacksaw-bloodthirst
- **Chaos Crew 2 / Hand of Anubis**: Chaos Crew 2 is a 5×5, 19-payline title with multiplier characters and a three-life bonus; Hand of Anubis is a 5×6 cluster game with Soul Orbs and a refilling-spin bonus. These are references for Mimic Mayhem's payline/cluster hybrid and character-driven wild behavior, not templates to copy.
  - https://www.hacksawgaming.com/games/chaos-crew-2
  - https://www.hacksawgaming.com/games/hacked-hand-of-anubis
- **Reactoonz**: 7×7 clusters of 5+, tumbling alien symbols, and a charge meter that triggers special grid-wide features. This supports Wisp Keeper's cluster-plus-meter structure.
  - https://www.playngo.com/games/reactoonz
- **Santa Paws vs. Sweet Bonanza 1000**: Santa Paws is a separate Games Global / Microgaming-era 5-reel, 20-payline title, not a Pragmatic Play 6×5 scatter-pay game. For Snowball Blitz's 6×5 scatter/tumble structure, Sweet Bonanza 1000 and Pragmatic's Santa-themed 6×5 tumble games are the more relevant mechanical references. Keep Santa Paws as a visual/theme inspiration only.
  - https://www.slotsonline.com/online-slots/reviews/santa-paws-1186.htm
  - https://www.pragmaticplay.com/en/games/santas-great-gifts/
  - https://www.pragmaticplay.com/en/games/santas-xmas-rush/
- **Stake Mines and Plinko**: Mines uses a 5×5 tile field with a chosen mine count, safe picks increasing the multiplier, and cashout at the player's choice. Plinko uses a peg pyramid, configurable rows and risk levels, and edge pockets with larger multipliers. The current Midnight Plinko prototype's fixed 8 rows is a starting point, not the full adjustable Stake-style control set.
  - https://stake.com/casino/games/mines
  - https://stake.com/casino/games/stake-plinko
- **Stake Blackjack**: Hit, Stand, Split, and Double Down are standard player actions; natural Blackjack pays 3:2 in the cited rules.
  - https://stake.com/casino/games/blackjack

## 6. Global system gaps to resolve before calling the lineup complete

- Current main wallet persists `jj_demo_balance`; the supplied spec names `nyx1000_v2`. The storage contract needs one explicit migration/compatibility bridge and one authoritative wallet API used by every game.
- The PitBoss seed panel currently explains that its seed proof is not connected to game outcomes or payouts. Do not describe the games as provably fair until the server-side outcome and settlement pipeline actually uses the committed seeds and nonce.
- The 10,000× maximum win must be enforced in the shared settlement layer, not implemented inconsistently in each cabinet.
- Standard 100× / 500× Bonus Buy, 1.25× Ante with doubled scatter odds, autoplay options, keyboard controls, turbo timing, and the shared reel/cascade FX should be common cabinet services rather than duplicated per-game controls.
- The current site is a virtual-credit prototype. Any RTP shown in a cabinet must be labeled as a design target or tested theoretical result until the actual complete math model has passed independent validation.

## 7. Recommended build order

1. Restore and verify the existing lobby chip art (this branch).
2. Finish Snowball Blitz symbol-atlas integration using the already-approved source art.
3. Complete the missing feature symbols and mechanics for Couch Lock, Solo's Stash, and Santa's Vault.
4. Port Midnight Keno, Mines, Crash, Plinko, Dice, and Roulette from the unmerged prototype work, with matching original lobby chips/covers.
5. Build the dark-fantasy trio as distinct original games with complete symbol/cabinet/chip packages.
6. Add Nyxara 1000, Dragon's Inferno, Dead Zone, and Nerd Unit after the core lineup is verified.

A game is not “complete” just because a lobby card or a spin button exists. Its art, symbols, math, bonus features, controls, wallet settlement, replay/history events, responsive cabinet, and regression tests must all agree with the approved specification.

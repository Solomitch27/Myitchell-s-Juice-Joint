# Stake-Inspired UX Comparison and Release Gap Audit

Date: 2026-12-22
Scope: Myitchell's Juice Joint current draft branch, compared with publicly documented Stake.us interaction patterns. This is design research, not a claim of access to Stake's private source code.

## Reference patterns worth adopting

Public descriptions of Stake.us consistently identify a three-zone desktop composition: persistent left navigation, central casino/game content, and a right-side community chat. The header keeps wallet/account actions accessible. The lobby is organized with search, horizontal category shortcuts, curated rows, provider discovery, and personal destinations such as favorites, recent games, challenges, and gameplay history. On mobile, the chat is moved out of the way and navigation is adapted for one-handed use.

Sources:
- Stake.us VIP Club official help center: https://help.stake.us/en/articles/8570642-vip-club-overview
- Stake.us reload official help center: https://help.stake.us/en/articles/7999235-what-is-a-reload-how-it-works-and-what-are-the-ways-to-get-it
- Stake.us interface review and lobby layout: https://blask.com/score/sweepstakes-casinos/stake-us/
- Stake.us UX and categories overview: https://www.gamingtoday.com/sweepstakes-casinos/stake-us/

## Side-by-side implementation assessment

| Experience area | Stake-inspired pattern | Current MJJ draft observation | Required work |
|---|---|---|---|
| Global shell | Persistent header, left navigation, center content, optional right chat | Three-zone shell already exists | Simplify competing CSS rules; validate actual widths and breakpoints |
| Lobby discovery | Search, category chips, curated shelves, provider/category discovery | Search and featured/lobby grids exist; category navigation and curation are not yet a complete cohesive system | Build real category/filter state, favorites and recents from game activity |
| Wallet | Always-visible balance and clear wallet entry | Header balance and Cage destinations exist; wallet still uses legacy demo key | Reconcile to canonical nyx1000_v2 without resetting old keys |
| Social layer | Persistent chat, activity feed, rain/drop interactions | Chat and floor simulation exist; several actions remain demo/local-only | Distinguish local simulation from server-backed events and prevent fake live claims |
| VIP | Clear rank progress and claimable benefits | VIP views exist; reward formula inputs still need final configuration and settlement integration | Connect XP/rewards to authoritative settled wagers |
| Personal destinations | Favorites, recents, challenges, gameplay history | Some account/history and bonus-hunt views exist | Connect each view to real persisted activity, not static placeholders |
| Mobile | Preserve key actions; chat becomes a separate drawer/page; fast compact navigation | Responsive browser checks previously passed, but many late overrides remain | Re-test after stylesheet cleanup and ensure touch/keyboard parity |
| Performance | Shallow navigation, stable layout, fast image loading | Existing visual QA passed; stylesheet stack is large and cascade-heavy | Consolidate duplicate declarations by component after computed-style audit |

## Codebase cleanup finding

index.html currently loads a large chain of independently authored stylesheets, including the base stylesheet, multiple lounge refresh/lock/correction/polish passes, and an inline responsive override. Several files repeat global body, shell, header, section-heading and breakpoint declarations. This is a real source of cascade complexity and regression risk.

Do not simply delete the later files or remove !important rules in bulk. First capture computed styles/screenshots at the required desktop, tablet, and phone widths; map each winning declaration to its source; then move the canonical rules into component-owned stylesheets and delete superseded declarations. Keep the existing art, navigation behavior and game engines intact.

## New implementation in this draft

- Added a first-visit 21+ acknowledgment, explicitly labeled as an acknowledgment and not identity/age verification.
- Added the exact official footer identity/disclaimer: Hosted by Solomitc27 • Virtual credits only • No cash value • 21+ Entertainment Only.
- Added a procedural Web Audio manager with a persisted global mute preference and callable click, spin tick, cascade, and big-win sounds. The header mute control is wired. Individual game-cabinet controls and event hooks still need integration.
- Existing wallet and bonus-hunt storage keys were not modified by these changes.

## Release blockers that remain

1. Canonical wallet/settlement layer and safe migration from legacy keys.
2. Verified game settlement events feeding VIP XP, rakeback, Recent Hits, bounties, and raffle tickets.
3. Secure server-side Host/Mod authorization; never ship PINs as client-side secrets.
4. Real multiplayer chat, tipping, code drops, and rain claims require backend enforcement; current local simulation must remain clearly labeled.
5. Complete missing flagship mechanics and test each game; do not label a prototype as production-ready.
6. Consolidate the CSS cascade using screenshot/computed-style evidence.
7. Integrate sound events and cabinet-level mute controls into every game.
8. Full end-to-end QA and release review.

## Product direction

Keep the Stake-inspired information architecture and interaction speed, but preserve MJJ's own identity: moody speakeasy photography, deep forest-green surfaces, antique-gold details, custom illustrated game art, Solomitc27 host identity, and the lounge's streamer-first social layer. The goal is not a pixel clone; it is a faster, more coherent, more distinctive original product.

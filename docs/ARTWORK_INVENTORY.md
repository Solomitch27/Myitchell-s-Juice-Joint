# Slot and Lounge Artwork Inventory

Audit date: 2026-12-23  
Audited ref: `feature/ai-control-room-foundation`

This is a filename/reference audit of the repository tree. It does not claim that every image has been visually inspected. Original uploads are preserved; do not delete or rename source files until their contents and references have been checked.

## Original uploaded raster artwork at repository root

| Source file | Likely subject | Current use / status |
|---|---|---|
| `Neon Biohazard Slot Machine Interface(1).png` | Bio Hazard cabinet / interface concept | Source artwork present; optimized copy exists. Current Bio Hazard cabinet is still primarily rendered by the in-game DOM/CSS rather than this full screenshot. |
| `Neon Biohazard Slot Symbol Atlas.png` | Bio Hazard symbol sheet | Source artwork present; optimized copy exists. The game uses the dedicated cropped WebP sprite atlas in `assets/symbols/bio-hazard-symbol-atlas.webp`. |
| `Neon Christmas Heist Slot Machine(1).png` | Christmas Heist cabinet / game concept | Source artwork present; optimized copy exists. Not currently wired as the live cabinet art; current symbol rendering uses `assets/symbols/christmas-heist.svg`. |
| `Neon Couch Lock Lounge.png` | Couch Lock lounge / cabinet concept | Source artwork present; optimized copy exists. Current game uses a separate external cabinet image and local symbol atlas; confirm the concept image before replacing either. |
| `Neon Winter Slot Symbol Showcase(1).png` | Winter / Snowball symbol showcase | Source artwork present; optimized copy exists. Not currently wired into Snowball Blitz gameplay. |
| `Snowball Blitz_ Enchanted Ice Slot Frame(1).png` | Snowball Blitz cabinet/frame | Source artwork present; optimized copy exists. Not currently wired into the game registry/cabinet. |
| `Snowball Blitz_ Frostbound Fortune.png` | Snowball Blitz game scene / key art | Source artwork present; optimized copy exists. Not currently wired into the game registry. |
| `1000022160.webp` | Unclassified | Needs visual identification before assigning a game or renaming. |
| `1000022162.webp` | Unclassified | Needs visual identification before assigning a game or renaming. |

## Lounge / brand / shared artwork

| Source file | Intended role | Optimized copy |
|---|---|---|
| `Midnight Juice Joint Casino Lounge.png` | Casino/lobby environment concept | `assets/optimized/midnight-juice-joint-casino-lounge.webp` |
| `Moody Luxurious Speakeasy Lounge.png` | Lounge atmosphere / background reference | `assets/optimized/moody-luxurious-speakeasy-lounge.webp` |
| `Myitchell’s Juice Joint Logo.png` | Main brand logo | `assets/optimized/myitchell-s-juice-joint-logo.webp` |
| `Welcome to the Juice Joint.png` | Welcome/hero heading artwork | `assets/optimized/welcome-to-the-juice-joint.webp` |
| `Luxury Casino Icon Grid.png` | Shared casino icon source sheet | `assets/optimized/luxury-casino-icon-grid.webp` |
| `Opulent Gold and Purple Casino Icons.png` | Shared casino icon source sheet | `assets/optimized/opulent-gold-and-purple-casino-icons.webp` |
| `Four-Tier Cannabis VIP Badges.png` | VIP tier badge artwork | `assets/optimized/four-tier-cannabis-vip-badges.webp` |

## Existing local game art assets

- Game cards: `assets/games/{bio-hazard,couch-lock,christmas-heist,solos-stash,snowball-blitz,midnight-blackjack}.svg`
- Lobby chips: `assets/chips/{bio-hazard,couch-lock,christmas-heist,solos-stash,snowball-blitz,midnight-blackjack}.svg`
- Local symbol art: Bio Hazard WebP atlas, Couch Lock WebP atlas, plus SVG symbol sheets for Solo's Stash and Christmas Heist.
- Local cover art currently exists for Christmas Heist and Solo's Stash.
- Local lounge hero, logo, icons, and mascot assets also exist under `assets/`.

## Findings / safe next steps

1. There is more slot artwork in the repository than is currently connected to the game UI. Christmas Heist and Snowball Blitz have especially clear unused raster concept art.
2. The root-level source names are untidy (spaces, punctuation, and `(1)` suffixes), but the optimized WebP copies already use normalized kebab-case names. The current optimizer intentionally reads root-level PNG/JPEG source files, so blindly moving or renaming those originals would break its input discovery.
3. Keep the original source files unchanged for now. Use the normalized `assets/optimized/` copies for runtime references, and add explicit semantic filenames only when the exact artwork is identified and its game-specific role is approved.
4. Before wiring a concept image into a slot, inspect the image itself and compare it with the target cabinet/layout. A full-screen concept screenshot should not automatically become a symbol atlas or a CSS background.
5. Snowball Blitz is currently marked `coming-soon` in `js/games.js`; the presence of art does not mean its game engine or gameplay is complete.

No source art was deleted, renamed, or replaced during this audit.

# Slot and Lounge Artwork Inventory

Audit date: 2026-12-23  
Audited ref: `feature/ai-control-room-foundation`

This is a filename, reference, and visual-content audit of the repository assets reviewed in this pass. Original source files are preserved. No source artwork was deleted, moved, or renamed.

## Confirmed root-level slot artwork

| Source file | Visually confirmed contents | Recommended role | Current integration |
|---|---|---|---|
| `Neon Biohazard Slot Machine Interface(1).png` | Project Zero cabinet/interface concept | Visual direction reference for Project Zero | Source and optimized copy present; live cabinet remains DOM/CSS-rendered. |
| `Neon Biohazard Slot Symbol Atlas.png` | Project Zero symbol sheet | Source for toxic lab symbols | Dedicated cropped WebP atlas is integrated at `assets/symbols/bio-hazard-symbol-atlas.webp`. |
| `Neon Christmas Heist Slot Machine(1).png` | Christmas Heist cabinet/game concept | Cabinet and layout reference | Source and optimized copy present; not wired as live cabinet art. |
| `1000022160.webp` | Christmas Heist symbol sheet: Santa wild, vault-door scatter, jeweled gift sack, elf, reindeer, sleigh, blueprint, treasure vault, key, naughty-list book, and dynamite | **Christmas Heist symbol source**; crop individual transparent symbols if needed | Newly visually identified. Not yet integrated as a sprite atlas. Preserve the full sheet as source. |
| `1000022162.webp` | Full Christmas Heist game-screen concept showing the title, jackpot banner, 5-column symbol presentation, and bottom controls | **Christmas Heist full-screen visual reference / concept** | Newly visually identified. It is a flattened mockup with baked-in text, amounts, and controls; do not use it as a live interactive game screen or background. |
| `Neon Couch Lock Lounge.png` | Premium dark leather lounge / couch hero with gold COUCH LOCK lettering and green cannabis accents | Couch Lock lobby card hero | Optimized copy is wired to the Couch Lock registry card image on `recovery/couch-lock-artwork-and-lobby-2026-12-23`; cabinet/environment integration remains a separate task. |
| `Neon Winter Slot Symbol Showcase(1).png` | Winter-themed slot symbol showcase | Snowball Blitz symbol source/reference | Source and optimized copy present; not wired into gameplay. |
| `Snowball Blitz_ Enchanted Ice Slot Frame(1).png` | Snowball Blitz cabinet/frame | Snowball Blitz cabinet frame | Source and optimized copy present; not wired into game registry/cabinet. |
| `Snowball Blitz_ Frostbound Fortune.png` | Full Snowball Blitz game concept with ice queen, winter symbols, and embedded controls | Snowball Blitz visual reference / concept | Optimized copy present; not wired into game registry. Flattened concept only, not a live interactive screen. |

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
- Local symbol art: Project Zero WebP atlas, Couch Lock WebP atlas, plus SVG symbol sheets for Solo's Stash and Christmas Heist.
- Local cover art currently exists for Christmas Heist and Solo's Stash.
- Local lounge hero, logo, icons, and mascot assets also exist under `assets/`.


## Snowball Blitz — current runtime integration

The current `feature/ai-control-room-foundation` branch registers Snowball Blitz as `live` in `js/games.js`. Runtime assets include:

- `assets/games/snowball-blitz.svg` — lobby cabinet/card art.
- `assets/chips/snowball-blitz.svg` — dedicated lobby chip.
- `assets/symbols/snowball-blitz.svg` — custom winter symbol artwork used by the board.
- `assets/optimized/snowball-blitz-enchanted-ice-slot-frame-1-.webp` — supplied enchanted-ice cabinet frame used by the live cabinet.
- `assets/optimized/snowball-blitz-frostbound-fortune.webp` — flattened concept reference only; not used as an interactive screen.

The deterministic engine and desktop/mobile browser feature checks pass on the current development revision. The original `Neon Winter Slot Symbol Showcase(1).png` remains preserved but is not the runtime symbol atlas.
## Solo's Stash — Emerald Vault concept board and runtime art

The owner-supplied Library artwork `Solo’s Stash: Emerald Vault.png` was inspected on 2026-12-23. It is a 1536×1024 concept board containing a square reserve-jar cover direction, a walnut-and-gold cabinet direction, and 11 separate symbol concepts (papers, grinder, ashtray, lighter, private-stash seal, bud, bullion, safe, reserve jar, WILD, and SCATTER key).

Current branch runtime files:

- `assets/covers/solos-stash-cover.svg` — square emerald reserve cover.
- `assets/games/solos-stash.svg` — walnut / antique-gold cabinet frame.
- `assets/symbols/solos-stash.svg` — 11 custom symbol vectors.
- `js/solo-stash-engine.js` — weighted symbol and payout engine.

**Integration status:** these are new branch-local vector assets created to make the game playable while preserving the approved visual direction. They are not extracted pixel-for-pixel crops from the supplied PNG concept board. The original board remains the visual source of truth for a later fidelity pass; do not mark the supplied source artwork as integrated until its cabinet and symbol art have been extracted and compared in-browser.

## Owner-character artwork supplied in chat (2026-12-23)

Two additional 1254×1254 WebP composite artworks were supplied directly by the project owner in this conversation. They are not yet repository files; do not claim they are integrated or rename their uploaded originals.

| Supplied artwork | Confirmed content | Intended game use | Integration decision |
|---|---|---|---|
| Christmas Heist / SoloMitch27 composite | SoloMitch27 owner-character portrait (purple cap, headphones, sunglasses, beard), Solo crown, Santa Wild, reindeer, sleigh, vault and holiday loot; title banner reads “SOLOMITCH27 EST. 2020”. | Christmas Heist owner-character portrait symbol / premium identity symbol; title/brand treatment reference. | Preserve full composite as source. Extract the owner portrait as a separate transparent/clean-edged symbol only after a careful crop; do not use the flattened screen as the live game UI. |
| Project Zero / SoloMitch27 composite | Same owner-character portrait and “SOLOMITCH27 EST. 2020” identity, with toxic-lab symbols, biohazard scatter, gas mask, green/purple palette and bonus imagery. | Project Zero owner-character portrait symbol / identity art. | Preserve full composite as source. Compare the portrait with the current 12-symbol Project Zero atlas before adding it; do not silently replace an existing pay symbol or alter the RTP symbol weights. |

The portrait is confirmed by the supplied images, not inferred from the earlier generic Santa artwork. These owner-character composites supersede the earlier uncertainty about whether the Christmas artwork depicts SoloMitch27. Their uploaded originals should be retained separately from any derived crops.

## Findings and safe next steps

1. **Christmas Heist has a substantial, previously unclassified art set.** The two numeric WebP files are not random assets: one is a dedicated symbol sheet and the other is a full-screen game concept. The symbol sheet is the stronger candidate for actual gameplay integration; the flattened concept is a visual reference only.
2. **Snowball Blitz is live on the current development branch.** Its 5×3 engine, custom SVG winter-symbol art, optimized enchanted-ice cabinet frame, and Free Spins flow are integrated. The dedicated Playwright check verifies the cabinet art and symbols plus the 10-spin award and retrigger on mobile and desktop. The one-million-round simulation is an engineering diagnostic, not independent RTP certification. The separate symbol-showcase source sheet remains an unintegrated art-fidelity candidate; the flattened Frostbound Fortune screen remains reference-only.
3. **Couch Lock's neon lounge image is the lobby-card hero** on the recovery branch; it remains distinct from the reel-symbol atlas and the in-game cabinet.
4. Root-level source names contain spaces, punctuation, and numeric suffixes. The optimizer may depend on root-level PNG/JPEG discovery, so do not rename or move original uploads. Runtime assets should use normalized optimized copies or explicitly named derived assets.
5. Do not wire a flattened game-screen screenshot into an interactive game. Rebuild the live interface with DOM/CSS and use the image only as a visual reference; crop individual symbols from symbol sheets when needed.
6. Next integration candidates, in order: (a) inspect/crop the Christmas Heist sheet into individual symbol assets and compare against its current SVG symbols; (b) compare the remaining Snowball Blitz symbol-showcase source against its custom SVG runtime symbols for a fidelity decision—the supplied enchanted-ice cabinet frame is already integrated; (c) compare Solo's Stash's original cabinet and symbol source art against its branch-local vectors; (d) decide whether the Couch Lock hero belongs on its lobby card, cabinet intro, or game background.
7. The inventory is intentionally conservative: it records confirmed visual content and integration status without replacing existing art or assuming that every concept should be used at runtime.

No source artwork was deleted, renamed, moved, or replaced during this audit.

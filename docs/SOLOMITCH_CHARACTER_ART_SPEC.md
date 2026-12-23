# SoloMitch27 Owner-Character Artwork Integration Spec

Status: source references confirmed; implementation pending  
Date: 2026-12-23  
Target branch: `feature/ai-control-room-foundation`

## Source artwork

The project owner supplied two 1254×1254 WebP composite images in the conversation:

1. Christmas Heist composite — SoloMitch27 portrait, “SOLOMITCH27 EST. 2020” banner, Santa Wild, vault scatter, holiday loot, and a symbol-sheet section.
2. Bio Hazard composite — the same SoloMitch27 portrait and identity banner, surrounded by toxic-lab/cannabis-themed symbols, biohazard scatter, gas-mask imagery, and a bonus symbol.

The full composites are reference artwork, not ready-to-use live game screens. Their reel frames, balance values, buttons, jackpot copy, and control labels are baked into the pixels.

## Required treatment

- Preserve both full-resolution original uploads. Do not overwrite, discard, or rename them.
- Extract a separate SoloMitch27 portrait asset for each game, using the portrait shown in the supplied symbol sheet. Preserve the full portrait, avoid cutting off the cap/headphones/beard, and remove neighboring symbols and reel borders. Prefer a clean transparent edge if it can be achieved without damaging the artwork; otherwise retain a clean square crop with a dark background.
- Use semantic derived names:
  - `assets/symbols/christmas-heist-solomitch27.webp`
  - `assets/symbols/bio-hazard-solomitch27.webp`
- Keep the two variants separate because their lighting, palette, and game identity differ.
- Do not assign a payout value, wild/scatter behavior, or symbol weight based on appearance alone. The game owner must approve the gameplay role.
- Do not alter Bio Hazard RTP math, symbol weights, or its 10,000× cap as part of this art integration.
- Do not turn the flattened composites into the live game interface. Rebuild all controls and dynamic values using the existing game UI.
- Add the owner portrait to the actual reel-symbol rendering only after checking symbol sizing, accessibility labels, high-DPI rendering, and mobile scaling.
- Keep the “SOLOMITCH27 EST. 2020” title treatment as a visual reference. Do not add it as a new overlay until the title/header layout is checked against the existing game cabinet.

## Acceptance checks

1. Portrait crops are visually clean at reel-symbol size and do not include adjacent symbols, UI controls, or baked-in text.
2. Both full composite sources remain preserved.
3. Each portrait asset is game-specific and has a semantic filename.
4. No existing symbol is displaced without explicit design approval.
5. No game math, wallet behavior, or payout configuration changes.
6. Desktop and mobile symbol layouts remain legible.
7. Browser screenshot comparison confirms that the portrait fits the cabinet and reel style without looking like a pasted screenshot.

## Current limitation

This spec records the confirmed artwork and safe integration contract. The uploaded source images are not yet committed as repository assets, and the portrait crops are not yet wired into either game's runtime. Do not describe this work as complete until the assets are committed, referenced by the relevant game renderer, and browser-checked.

# Bio Hazard 1000 — RTP and Feature Audit

**Status:** the calibrated 6×5 engine is connected to the live Bio Hazard 1000 demo cabinet. The cabinet uses the local original symbol atlas, the supplied Dr. Toxin portrait, responsive reel cells, a sticky bonus multiplier display, and the 100× Free Spins purchase flow. Virtual credits only; this is not a certified casino product.

## Reproduction

Compile and run the C++ reference simulator:

```bash
g++ -O3 -std=c++17 tools/bio-hazard-rtp-audit.cpp -o /tmp/bh-audit
/tmp/bh-audit 10000000 200000 5.9055 23.725 33.30
```

The audit uses two independent deterministic seeds for each mode:

- Natural game: **20,000,000 paid spins total** (10,000,000 per seed: `20261220` and `20261221`).
- 100× Bonus Buy: **400,000 purchased features total** (200,000 per seed: `20261223` and `20261224`).
- The C++ reference simulator follows the JavaScript engine's winning-tumble multiplier collection and persistent Free Spins multiplier rules.

## Natural-game results

| Measure | Combined simulated result |
|---|---:|
| Base tumble return | 59.9315% |
| Scatter award return | 2.0715% |
| Free-spin feature return | 34.4659% |
| **Total natural RTP** | **96.4689%** |
| Hit frequency | 29.7644% |
| 4+ scatter feature frequency | 0.47795% (about 1 in 209.23 paid spins) |
| Average final sticky multiplier per natural feature | 2.4024× |
| Highest observed win | 15,000× cap |

## 100× Bonus Buy results

| Measure | Combined simulated result |
|---|---:|
| **Bonus Buy RTP** | **96.5271%** |
| Average return per purchased feature | 96.5271× bet |
| Average Free Spins played, including retriggers | 17.7645 |
| Average retriggers per purchased feature | 0.5536 |
| Average winning Free Spins per feature | 5.2173 |
| Average final sticky multiplier per purchased feature | 2.3946× |
| Highest observed feature win | 15,000× cap |

These are empirical Monte Carlo estimates. They are close to the 96.50% natural-game and 96.55% Bonus Buy design targets, but they are not a formal mathematical proof or independent certification. Keep independent-seed reruns as release QA because the multiplier distribution is intentionally high-volatility.

## Implemented game rules

- 6 columns × 5 rows; 30 symbol positions.
- Ten original illustrated pay symbols: Barrel, Hazmat Mask, Flask, Specimen Jar, Injector, A, K, Q, J and 10.
- 8 or more matching pay symbols anywhere on the board qualify; wins tumble and refill, up to 12 cascades.
- Dr. Toxin WILD substitutes for pay symbols.
- 4+ Biohazard Scatters on a paid spin award 15 Free Spins and a scatter award: 4 = 3×, 5 = 5×, 6+ = 100× bet.
- 3+ Scatters during Free Spins retrigger 5 additional spins.
- Multiplier vials range from 2× to 1000× and are collected only when a winning tumble sequence occurs. Their values add together and multiply the total base win for that sequence. Tier weights: 2–5× (68%), 8–15× (21.5%), 25–50× (7.5%), 100–250× (2.4%), 500–1000× (0.6%).
- During Free Spins, multipliers collected on a winning spin add to a sticky total. That total applies to the current spin's win and remains active for subsequent winning Free Spins. A multiplier landing on a non-winning spin is not collected. The sticky total resets when the feature ends.
- The Bonus Buy costs 100× the selected bet and starts the 15-spin Free Spins feature. Its cost is included in the shared session wager, round count, and NET metrics.
- The cabinet’s **SAVE TO HUNT** control uses the same `jj_bonus_hunt` queue as the lobby game-card ✦ control and the Bonus Hunt page; changes synchronize in both directions.
- Maximum win is capped at 15,000× the base bet.

## Calibration profiles

The engine deliberately keeps separate return scales for the base game, naturally triggered Free Spins, and the 100× Bonus Buy. A naturally triggered feature and a 100× purchase have different expected returns; using one identical feature scale would not meet both RTP targets. The current reference values are:

- Base game scale: 5.9055
- Natural Free Spins scale: 23.725
- Bonus Buy Free Spins scale: 33.30

## Integration and QA

- `js/bio-hazard-engine.js` contains the seedable game engine, sticky multiplier settlement, and simulation API.
- `js/demo-slot.js` connects the engine to the shared wallet, cabinet, bet/ante/turbo controls, autoplay, Bonus Buy, sticky multiplier bank, and SAVE TO HUNT queue control. Bet and win events feed the lounge activity ledger; Bonus Buy cost counts toward session wager and NET.
- `assets/symbols/bio-hazard-art-atlas.svg` is the 768×384, 4×2 sprite atlas built from the eight original Bio Hazard symbol paths (Hazard, Flask, DNA, Barrel, Mask, Injector, Orb and Bio Scatter); A/K/Q/J/10 remain metallic low-pay lettering. The supplied Dr. Toxin portrait remains unchanged.
- `tools/bio-hazard-engine.test.js` covers 6×5 scatter-pay rules, sticky accumulation, non-winning multiplier rejection, caps, and feature resets.
- `tools/bio-hazard-rtp-audit.cpp` is the high-volume reference simulator.
- `.github/workflows/bio-hazard-visual-check.yml` checks desktop and mobile rendering, 30 square reel cells, full five-row board visibility, original symbol atlas and Dr. Toxin portrait loading, one paid spin, and the 100× Bonus Buy flow.

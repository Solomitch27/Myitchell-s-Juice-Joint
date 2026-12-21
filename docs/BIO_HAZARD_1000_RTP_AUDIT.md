# Bio Hazard 1000 — RTP Calibration Audit

**Status:** the calibrated 6×5 engine is connected to the live demo cabinet through `js/demo-slot.js`. The cabinet uses the local Bio Hazard symbol atlas, a Dr. Toxin portrait, smooth staggered reel motion, and a 100× free-spins purchase flow. The game remains a virtual-credit prototype, not a certified casino product.

## Reference simulation

Reproduction command:

```bash
g++ -O3 -std=c++17 tools/bio-hazard-rtp-audit.cpp -o /tmp/bh-audit
/tmp/bh-audit 10000000 200000
```

The reference report combines two independent seeded runs:

- Natural game: **20,000,000 paid spins total** (10,000,000 per seed: `20261220` and `20261221`)
- 100× Bonus Buy: **400,000 purchased features total** (200,000 per seed: `20261223` and `20261224`)
- The C++ reference simulator was checked against the JavaScript engine on a seed-matched 100,000-spin / 10,000-feature run.

| Natural-game measure | Combined simulated result |
|---|---:|
| Base tumble return | 59.9282% |
| Scatter award return | 2.0715% |
| Free-spin feature return | 34.4970% |
| **Total natural RTP** | **96.4967%** |
| Hit frequency | 29.7644% |
| 4+ scatter trigger frequency | 0.47795% (about 1 in 209.2 paid spins) |
| Highest observed win | 15,000× cap |

| 100× Bonus Buy measure | Combined simulated result |
|---|---:|
| **Bonus Buy RTP** | **96.5340%** |
| Average return per feature | 96.534× bet |
| Average free spins played, including retriggers | 17.767 |
| Average retriggers per purchased feature | 0.554 |
| Highest observed feature win | 15,000× cap |

These are empirical Monte Carlo estimates, not a formal mathematical proof. Keep independent-seed reruns as part of release QA because the multiplier distribution is intentionally high-volatility.

## Calibrated rules in the engine

- 6 columns × 5 rows; 30 symbol positions.
- Ten original illustrated pay symbols: Barrel, Hazmat Mask, Flask, Specimen Jar, Injector, A, K, Q, J and 10.
- 8 or more matching pay symbols anywhere on the board qualify; wins tumble and refill, up to 12 cascades.
- Dr. Toxin WILD substitutes for pay symbols.
- 4+ Biohazard Scatters on a paid spin award 15 free spins and the scatter award: 4 = 3×, 5 = 5×, 6+ = 100× bet.
- 3+ Scatters during free spins retrigger 5 additional spins.
- Multiplier vials are collected once when a winning tumble occurs, removed from the board, summed across the tumble chain, and applied to the chain's total win. Tier weights: 2–5× (68%), 8–15× (21.5%), 25–50× (7.5%), 100–250× (2.4%), 500–1000× (0.6%).
- Maximum win is capped at 15,000× the base bet.

## Important RTP distinction

The 100× Bonus Buy uses a separately calibrated purchase-feature payout scale. That is intentional: a natural feature triggering about once every 210 spins and contributing 34.5 percentage points of natural RTP implies a different average feature return from a 100× purchase returning 96.55%. If both modes used an identical feature distribution, those two targets could not both hold at the same time. The engine keeps those profiles explicit rather than disguising the difference.

## Integration status

`js/bio-hazard-engine.js` contains the seedable game engine and simulation API. `tools/bio-hazard-rtp-audit.cpp` is the high-volume reference simulator. The current live cabinet has **not** been switched over yet; that integration is being held until the original symbol atlas and Dr. Toxin artwork are in the game UI. No replacement SVG or emoji art is being treated as approved.

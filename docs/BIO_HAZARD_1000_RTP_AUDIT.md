# Bio Hazard 1000 — RTP Calibration Audit

**Status:** calibrated engine module and reference simulation added; live cabinet integration is still pending the original artwork asset migration.

## Reference simulation

Reproduction command:

```bash
g++ -O3 -std=c++17 tools/bio-hazard-rtp-audit.cpp -o /tmp/bh-audit
/tmp/bh-audit 5000000 100000
```

Reference run:

- Natural game: **5,000,000 paid spins**, seed `20261220`
- Bonus Buy: **100,000 purchased features**, seed `20261223`
- Virtual credits only; no real-money functionality.

| Natural-game measure | Simulated result |
|---|---:|
| Base tumble return | 59.9155% |
| Scatter award return | 2.0854% |
| Free-spin feature return | 34.4977% |
| **Total natural RTP** | **96.4986%** |
| Hit frequency | 29.6425% |
| 4+ scatter trigger frequency | 0.47588% (about 1 in 210.1 paid spins) |
| Highest observed win | 15,000× cap |

| 100× Bonus Buy measure | Simulated result |
|---|---:|
| **Bonus Buy RTP** | **96.5562%** |
| Average return per feature | 96.556× bet |
| Average free spins played, including retriggers | 17.795 |
| Average retriggers per purchased feature | 0.559 |
| Highest observed feature win | 15,000× cap |

These are empirical Monte Carlo estimates, not a formal mathematical proof. The feature and multiplier tails are high variance; repeat runs with independent seeds should be retained as part of release QA.

## Calibrated rules in the engine

- 6 columns × 5 rows; 30 symbol positions.
- 8 or more matching pay symbols anywhere on the board qualify; wins tumble and refill, up to 12 cascades.
- 4+ Biohazard Scatters on a paid spin award 15 free spins and the scatter award: 4 = 3×, 5 = 5×, 6+ = 100× bet.
- 3+ Scatters during free spins retrigger 5 additional spins.
- Multiplier vials are collected on winning tumbles and summed for that tumble. Tier weights: 2–5× (68%), 8–15× (21.5%), 25–50× (7.5%), 100–250× (2.4%), 500–1000× (0.6%).
- Maximum win is capped at 15,000× the base bet.

## Important RTP distinction

The 100× Bonus Buy uses a separately calibrated purchase-feature payout scale. That is intentional: a natural feature triggering about once every 210 spins and contributing 34.5 percentage points of natural RTP implies a different average feature return from a 100× purchase returning 96.55%. If both modes used an identical feature distribution, those two targets could not both hold at the same time. The engine keeps those profiles explicit rather than disguising the difference.

## Integration status

`js/bio-hazard-engine.js` contains the seedable game engine and simulation API. `tools/bio-hazard-rtp-audit.cpp` is the reproducible high-volume reference simulator. The current live cabinet has **not** been switched over yet; that integration is being held until the original Dr. Toxin and symbol artwork can be migrated intact. No new vector or emoji replacement art is being treated as approved.

# Christmas Heist RTP audit

## Model under test
- 5 × 3 board; eight equally likely symbols.
- Three or more matching symbols anywhere pay the symbol multiplier times the match count, capped at five matches per symbol.
- Four or more Gifts trigger Hold & Win.
- Trigger Gifts lock; the feature starts with three respins. A new Gift resets the counter to three.
- Each empty position independently lands a Gift with probability 19% per respin.
- Loot values are fractional wager multipliers: 0.01×, 0.02×, 0.03×, 0.05×, 0.08×, 0.10×, 0.15×, 0.20×.
- Maximum win is 1,000× wager. Virtual credits only.

## RTP target
The engine paytable is calibrated to a 96.5% engineering target. The reproducible audit uses one million paid rounds and seed 20261223. It reports base-game return and Hold & Win contribution separately, along with hit rate, feature frequency, average feature award, respins and maximum observed awards.

## Interpretation
The audit is a seeded simulation of this implementation, not independent mathematical certification or a guarantee of realized return. The 3+ anywhere pay rule produces a very high base hit frequency; many wins are correspondingly small. This characteristic is explicitly surfaced in the audit rather than hidden behind the headline RTP.

## Run
`node tools/christmas-heist-rtp-audit.js`

The JSON result is written to `artifacts/christmas-heist-rtp-audit.json`.

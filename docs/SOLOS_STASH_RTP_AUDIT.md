# Solo's Stash — prototype math audit

## Model

- Grid: 5 columns × 4 rows.
- Symbols: 9 paying symbols, expanding WILD, and SCATTER key.
- Symbol weights sum to exactly 100%.
- Three or more matching paying symbols anywhere award the symbol multiplier multiplied by up to five matched positions.
- Any reel containing a WILD expands to fill that reel. Expanded WILDS substitute for the most frequent paying symbol on the board.
- Three or more SCATTER keys award 10 Free Spins; 3+ SCATTER keys during Free Spins award 5 additional spins.
- Free Spins use the triggering wager and do not deduct another wager.
- Win cap: 500× wager per round.

## Reproducible seeded simulation

Run:

```sh
node tools/solo-stash-rtp-audit.js
```

Seed: `20261223`; sample: 1,000,000 paid rounds at 1-credit wager.

| Metric | Result |
|---|---:|
| Base-game return | 93.4030% |
| Free-spin contribution | 3.0835% |
| Total estimated RTP | **96.4864%** |
| Scatter trigger rate | 0.3193% |
| Paid-spin hit rate | 99.9839% |
| Free Spins awarded | 31,930 |
| 50×+ results (paid and free rounds) | 207 |
| Largest observed paid-round win | 73.1367× |

## Important limitations

This is a deterministic seeded simulation of the current prototype model, not a mathematical proof, independent certification, or production casino RNG audit. The near-100% hit frequency means the current design is intentionally very low volatility on ordinary spins, with most returns being small; rare premium-symbol combinations create the larger hits. The 500× cap is enforced, but the sampled largest paid-round result was 73.1367×. Re-run the seeded audit after any change to symbol weights, pay values, wild behavior, scatter frequency, or feature rules.

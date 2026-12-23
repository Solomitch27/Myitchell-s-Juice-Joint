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

## Symbol weights and base pay multipliers

| Symbol | Per-cell weight | Base multiplier per matched symbol |
|---|---:|---:|
| Rolling papers | 23.5% | 0.02457× |
| Grinder | 19.0% | 0.03276× |
| Ashtray | 15.0% | 0.04914× |
| Lighter | 12.0% | 0.06552× |
| Private-stash seal | 10.0% | 0.09828× |
| Bud | 7.0% | 0.16380× |
| Bullion | 5.0% | 0.57330× |
| Safe | 3.0% | 2.45700× |
| Reserve jar | 1.5% | 13.10400× |
| WILD | 2.5% | Expands its reel |
| SCATTER key | 1.5% | 10 Free Spins at 3+ |

For each paying symbol, the base multiplier is multiplied by the number of matched positions, up to five. The WILD substitutions are included in the match count. All payouts from one round are summed before the 500× round cap is applied.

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
| Free Spins awarded | 32,510 |
| 50×+ results (paid and free rounds) | 207 |
| Largest observed paid-round win | 73.1367× |

## Volatility interpretation

The current "3 or more matching symbols anywhere" rule combined with the 11-symbol roster creates an extremely high ordinary-spin hit frequency. Most of those hits are small; rare premium-symbol and expanding-WILD combinations create the larger results. This is therefore a high-hit-frequency, small-award profile, not a conventional low-hit-frequency high-volatility slot. The 96.4864% RTP estimate does not by itself describe the player experience.

## Important limitations

This is a deterministic seeded simulation of the current prototype model, not a mathematical proof, independent certification, or production casino RNG audit. The near-100% hit frequency means the current design is intentionally very low volatility on ordinary spins, with most returns being small; rare premium-symbol combinations create the larger hits. The 500× cap is enforced, but the sampled largest paid-round result was 73.1367×. Re-run the seeded audit after any change to symbol weights, pay values, wild behavior, scatter frequency, or feature rules.

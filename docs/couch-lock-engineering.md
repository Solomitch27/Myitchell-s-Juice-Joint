# Couch Lock engineering notes

## Reference principles

- Stake Engine's public documentation separates game mathematics from the browser presentation. A game math build defines outcomes and their weights; the remote game server selects an outcome and sends event data; the frontend renders those events. The Couch Lock rebuild follows the same separation between a round resolver and a visual event player, but it currently runs locally in the browser.
- NoLimit City is a creative benchmark for distinctive game identity, high-volatility math and feature-driven presentation. Couch Lock uses those broad design principles only; it does not copy proprietary xMechanics, assets, names or game rules.

## Current Couch Lock rules

- 7 columns × 7 rows.
- A win is a group of at least 5 identical symbols connected horizontally or vertically. Diagonal contact does not connect.
- Winning groups are removed. Remaining symbols fall within their columns and new symbols enter from the top.
- Cascades stop when no qualifying group remains or after 20 cascade steps.
- Maximum award is capped at 1,000× the wager in both the round resolver and wallet settlement.
- The browser resolver uses Web Crypto for outcome symbol selection. Reel-only filler symbols are presentation and do not affect the outcome.
- The frontend receives the initial board and a replayable list of cluster/tumble events from `js/couch-lock-engine.js`.
- Reel animation is separate from the outcome: three filler boards scroll before the resolved board stops, and each tumble plays a short falling-symbol animation without blur.
- Optional sound effects are off by default. Desktop spacebar spins when focus is not on a control, and autoplay requires an explicit confirmation. Turbo changes animation timing only.

## Math calibration

The original values were not calibrated: a reproducible one-million-round simulation returned 198.5138%. The Couch Lock base symbol values were reduced and rounded to cents to target 96.5% under the current equal-weight symbol model.

Current base values (before cluster-size multiplier):

| Symbol | Base value |
| --- | ---: |
| Leaf | 1.46× |
| Bud | 1.94× |
| Bong | 2.43× |
| Papers | 2.92× |
| Jar | 3.89× |
| Grinder | 4.86× |
| Crown | 5.83× |
| Dog | 7.29× |

The cluster-size multipliers are defined in the Couch Lock configuration in `js/multi-slot-demo.js`. `tools/couch-lock-rtp-audit.js` uses a fixed seed and one million rounds; CI fails if its simulated RTP drifts more than 0.25 percentage points from 96.5%.

The current fixed-seed one-million-round audit reports 96.4852% simulated RTP, 17.6108% hit frequency, 0.1942 average cascades per spin, 2.6485× payout standard deviation, and a 98.66× largest observed result. Payout bands were 82.3892% no-win, 10.0323% in 1–5×, 7.4051% in 5–20×, and 0.1734% in 20–100×; no 100×+ result appeared in that sample.

A Monte Carlo result is an estimate under the audited model, not a proof of exact theoretical RTP, certification, or a guarantee of future outcomes. The simulator must be rerun whenever symbol weights, pay values, cluster rules, tumble behavior, or win caps change.

## Important production boundary

The site is hosted as static GitHub Pages files and uses a local virtual-credit wallet. It does not have a remote game server, authenticated sessions, server-side outcome selection, or a production wallet. This is not equivalent to a production Stake Engine RGS. Provider-grade deployment would require a backend/RGS, independently verified math files and RNG, event protocol validation, security review, and real-device visual testing.

## Automated checks

- `node --test tools/couch-lock-engine.test.js`: cluster connectivity, diagonal exclusion, gravity, cent rounding, replay data and win-cap behavior.
- `node tools/couch-lock-rtp-audit.js 1000000`: deterministic one-million-round RTP, hit-frequency and cascade audit.
- `.github/workflows/project-integrity.yml`: syntax, unit tests, RTP audit, site smoke tests, artwork validation and existing reference simulator checks.

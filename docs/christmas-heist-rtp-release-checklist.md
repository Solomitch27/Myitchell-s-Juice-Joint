# Christmas Heist RTP release gate

- [x] Replace unscaled whole-number pay awards with wager-scaled fractional multipliers.
- [x] Scale Hold & Win loot to fractional wager multipliers.
- [x] Add deterministic one-million-paid-round simulation with fixed seed.
- [x] Report base-game and Hold & Win RTP contributions separately.
- [x] Assert the simulated return is within 0.75 percentage points of the 96.5% engineering target.
- [x] Confirm engine tests, seeded RTP audit, repository regression checks, and mobile/desktop browser flow pass in GitHub Actions.
- [x] Review the JSON audit and browser report artifacts.

## Verified result

- Workflow: [Christmas Heist engine verification](https://github.com/Solomitch27/Myitchell-s-Juice-Joint/actions/runs/51365985249)
- Verified commit: `92f34274d34804bc62e22bfb703e76234d71688e`
- Seeded paid rounds: 1,000,000; seed: `20261223`
- Total simulated RTP: **96.5026977%**
- Base-game contribution: **84.8831387%**
- Hold & Win contribution: **11.6195590%**
- Bonus trigger frequency: **10.734%**
- Base-game hit frequency: **99.765%**
- Average Hold & Win award: **1.0825× wager**
- Browser QA: mobile 390×844 and desktop 1440×900; 5×3 reels; Hold & Win trigger, respin settlement, no horizontal overflow, no browser exceptions.
- Audit and browser artifacts: attached to the workflow run.

## Interpretation

This is a seeded engineering simulation, not independent mathematical certification or a guarantee of realized return. The 3+ anywhere pay rule creates a very high base hit frequency; many wins are correspondingly small. That frequency is reported explicitly rather than hidden behind the headline RTP.

All credits are virtual and have no cash value. No merge or deployment was performed.

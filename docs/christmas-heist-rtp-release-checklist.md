# Christmas Heist RTP release gate

- [x] Replace unscaled whole-number pay awards with wager-scaled fractional multipliers.
- [x] Scale Hold & Win loot to fractional wager multipliers.
- [x] Add deterministic one-million-paid-round simulation with fixed seed.
- [x] Report base-game and Hold & Win RTP contributions separately.
- [x] Assert the simulated return is within 0.75 percentage points of the 96.5% engineering target.
- [ ] Confirm the updated engine, RTP audit, repository regression checks, and mobile/desktop browser flow pass in GitHub Actions.
- [ ] Review the uploaded JSON artifact before marking this gate green.

The simulation is engineering evidence, not independent RTP certification.

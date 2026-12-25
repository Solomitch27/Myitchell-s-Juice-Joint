# Snowball Blitz — prototype rules and verification scope

## Game setup
- 5 reels × 3 rows; eight original winter symbols.
- Three or more matching paying symbols anywhere on the board pay the listed fixed symbol award once per symbol type.
- Three or more Snowflake scatters award 10 Free Spins. Three or more Snowflakes during Free Spins retrigger five.
- Blizzard WILD expands through its full reel, leaves Snowflake scatters intact, substitutes for a paying symbol, and doubles a qualifying board win.
- Free Spins use the triggering wager and do not deduct additional credits.
- Maximum win: 500× the triggering wager.

## Verification
- Deterministic engine tests cover board geometry, symbol roster, scatter awards, wild expansion, scatter preservation, wager scaling, cap metadata, seeded randomness, and reproducible simulation.
- Browser QA forces the Free Spins trigger and verifies the complete feature on desktop and mobile, including paid-spin and cabinet-exit locks.
- Repository regression checks verify engine load order, game registration, and the custom winter symbol artwork.

## Math disclosure
This is a virtual-credit prototype. The symbol weights and fixed 3+ symbol awards are calibrated against a seeded one-million-paid-round simulation with free spins and retriggers included. The simulation is an engineering diagnostic, not an independent certification or a promise of a particular RTP. RTP should not be advertised until the math has been independently reviewed.

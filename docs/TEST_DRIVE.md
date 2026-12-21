# Midnight Lounge — Test Drive Notes

This branch is a development preview. It is not merged into the main branch.

## Current playable floor

- Midnight Keno
- Midnight Mines
- Midnight Crash
- Midnight Plinko
- Midnight Dice
- European Roulette
- Midnight Blackjack

The current wallet is browser-local virtual play credits. It has no cash value, no deposits, no withdrawals and no redemption.

## Blackjack test

1. Open Midnight Blackjack from the casino lobby.
2. Select 1, 2, 3 or 4 seats.
3. Set a wager per seat and deal the table.
4. The active seat uses Hit, Stand or Double.
5. After standing or busting, the turn advances to the next active seat.
6. After the final player acts, Dealer Jack reveals and plays the dealer hand.
7. Each seat is settled separately into the shared demo wallet.

The four-seat mode is same-device pass-and-play. All hands are visible and seats share one browser wallet. It is not remote multiplayer and is not secure against client-side tampering. Remote play requires a server-authoritative table service and authenticated player sessions.

## Fairness Lab test

1. Open Fairness Lab from the sidebar.
2. Inspect the current SHA-256 demo commitment and nonce counter.
3. Read the “What would have happened?” section to see the counter continuation if the current seed had not been rotated.
4. Rotate the demo seed to archive its reveal.
5. In the previous-seed section, select “Preview next nonce fingerprint.”

The fingerprint is an illustrative SHA-256 value, not a game result. Current game engines do not use the demo seed. No alternate spin or table result can be reconstructed from this journal.

## RTP policy

A 96.5% RTP is a theoretical target, not a promise about an individual session. No slot should display a verified 96.5% claim until its actual game math, paytable, feature probabilities, maximum exposure, simulation results and independent checks are tied to a versioned build. A Monte Carlo run alone is not a mathematical proof.

## Current development boundaries

- Slot reel FX are a reusable presentation foundation; they are not yet connected to ten completed branded slot engines.
- Original cabinet/symbol image assets need to be present in the repository before those exact assets can be wired into the slot builds.
- Fairness history and wallet are browser-local demo systems.
- Remote four-player blackjack needs backend dealing, synchronized state, reconnect handling, account identity and authoritative wallet settlement.

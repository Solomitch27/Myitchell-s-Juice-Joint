# Juice Joint Dice

## Starting point and artwork inventory

Implementation is based on draft PR #12 at `bd4e972c46165808157ab44bffe315cc245392a1`, which contains the existing `nyx1000_v2` compatibility bridge. Main's artwork archive contains the following files.

| Asset | Resolution | Transparency | Use |
| --- | --- | --- | --- |
| dice-table-hero-v2.png | 1672 × 941 | RGB, opaque | Selected source for tray and lobby cover; two baked dice |
| dice-table-hero-v1.png | 1672 × 941 | RGB, opaque | Alternate reference; three baked dice |
| dice-art-direction-board.png | 1672 × 941 | RGBA, alpha present | Art direction reference |
| dice-screen-concept.png | 1672 × 941 | RGBA, mostly opaque | Layout reference |
| README.md | — | — | Archive instructions |

The archive has no isolated production dice sprites. The two dice are removed from a derivative of the selected hero, and separate raster sprites are generated for the six outcomes. Original artwork remains unchanged. The screen concept is never used as the interface.

## Implementation plan

1. Preserve the source hero and derive a clean felt background and transparent dice sprites.
2. Add an isolated two-dice math module, wager ticket and accessible responsive table.
3. Register the game and use the existing wallet, VIP and session tracking APIs.
4. Verify all 36 outcomes, cent rounding, settlement, launch and responsive interactions locally.

## Rules

Two independent six-sided dice are rolled with browser cryptographic randomness and rejection sampling. Low is 2–6, high is 8–12, and 7 loses both. Exact totals 2–12 and any double are available. Double six is the same outcome as exact 12. The owner approved a 97% target return. Gross payouts include the stake and are rounded to the nearest cent per winning wager. For an outcome with `n` of 36 equally likely combinations, gross payout is `stake × 0.97 × 36 / n`. Cent rounding can slightly change the effective return at a given stake. Any double has 6 combinations, low/high have 15, and exact totals have 1,2,3,4,5,6,5,4,3,2,1.

The existing wallet supplies local virtual credits, VIP progress and session statistics. Its legacy migration remains unchanged. This is local demo settlement, with no cash value or server-verifiable fairness. Each ticket is debited and settled synchronously before its visual reveal, so closing or refreshing during animation cannot strand a wager.

## Operation and verification

The table uses the existing blackjack table's $500 maximum as the total ticket limit and accepts stakes from $1.00 in cent increments. Adding the same market increases its stake. Repeat restores the previous ticket for review. A ticket can contain multiple markets, each of which settles against the same pair of dice. The existing Cage Tab may garnish wins under the wallet's normal rules.

The original hero is preserved in `assets/games/dice`. The cover, felt, chip and six transparent die sprites are derived raster assets. On Windows, run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/build-dice-art.ps1` to regenerate the derived files from the source hero. Review the resulting artwork before committing it.

Run `node --test tools/juice-joint-dice.test.cjs tools/wallet.test.cjs` and `node tools/site-smoke-test.js` for math and integration checks. With Playwright and its Chromium browser installed, run `node tools/juice-joint-dice-visual-check.cjs` for local desktop, tablet, phone and reduced-motion checks. Set `DICE_QA_DIR` to place screenshots outside the repository. The browser check serves the checkout on loopback and blocks external requests.

The table's history lasts for the current page session. Wallet transactions and VIP progress use the existing local wallet. The `nyx1000_v2` bridge imports legacy data once into that wallet. Browser-local outcomes and balances can be modified by the browser owner and are unsuitable for real-money or authoritative multiplayer settlement.
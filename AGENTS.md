# Agent instructions — Myitchell’s Juice Joint

## Product and ownership
- Preserve the existing product identity: **Myitchell’s Juice Joint / The Midnight Lounge**.
- This repository is the existing static web casino/lounge. Do not rename it, replace it with a generic template, or start over.
- Preserve working behavior and user-supplied artwork. Inspect the current implementation before changing it.
- Do not merge pull requests, push to `main`, publish, or deploy without the user's explicit approval.

## Hard engineering rules
- **No SVG anywhere.** Do not add SVG files, inline SVG markup, SVG data URIs, SVG icon libraries, or references to SVG assets. Use approved raster assets (WebP, PNG, JPG, AVIF) or accessible CSS/text fallbacks.
- Do not solve defects by appending another CSS override layer. Fix the owning component/style at its source and remove obsolete conflicting rules when safe.
- Avoid duplicate event handlers, duplicate state stores, and parallel implementations of the same feature.
- Never invent backend connectivity, real players, certified RTP, cash value, or provably-fair settlement. Local demo credits are not cash.
- Simulated house characters must be clearly labelled as fictional simulation, never represented as real customers.
- Keep the desktop and mobile experiences intentionally responsive; test both.
- Do not remove assets until all references and runtime fallbacks have been searched and tests updated.

## Visual direction
- Premium speakeasy / Midnight Lounge, not a generic app-store casino.
- Core palette: obsidian, warm amber/gold, restrained forest/emerald green, dark walnut.
- Reuse approved Juice Joint logo and welcome artwork; do not use the reference screenshot as a page background.
- Keep game art, chip art, and game symbols crisp, correctly cropped, and raster-backed.

## Before editing
1. Read the relevant source, tests, workflows, and current branch diff.
2. Identify the owning implementation and root cause.
3. Verify every referenced asset exists in the repository.
4. State the intended files and behavior changes before large or destructive edits.

## Required checks
Run the project integrity workflow and all relevant game/browser tests. At minimum:
- `node --check` on browser JavaScript and tools.
- `node --test tools/couch-lock-engine.test.js`
- `node --test tools/bio-hazard-engine.test.js`
- `node tools/couch-lock-rtp-audit.js 1000000`
- `node tools/site-smoke-test.js`
- Zero-SVG asset and source-reference scan.
- Playwright launch/spin/settlement checks for every game marked playable, at desktop and mobile sizes.
- Check missing images, console errors, horizontal overflow, and accessible labels.
- Report exact commit SHA, workflow run URLs, test outcomes, and unresolved blockers. Never call a release green when any required check is pending or failed.

# Solomitch's Command Center — Build Rules

These are standing project constraints. Every specialist (Systems Architect, Product Builder, QA Sentinel) must read and apply this file before proposing or implementing work. If a request conflicts with these rules, stop and explain the conflict instead of silently overriding them.

## Product boundaries
- This product is **Solomitch's Command Center**, a separate operations workspace. Do not rename it Myitchell's Juice Joint.
- The casino remains **Myitchell's Juice Joint / The Midnight Lounge**. Keep the two products visually, technically, and operationally distinct.
- Command Center API, D1 database, credentials, deployment, and workflows must remain isolated from the casino Worker/database.
- Do not modify casino files or casino production as part of Command Center work.

## Preserve before changing
- Inspect the existing implementation, dependencies, styles, tests, assets, and user-approved references before editing.
- Preserve working features, existing custom artwork, user decisions, and established interfaces unless the owner explicitly asks to change them.
- Do not restart, replace, or simplify an existing system merely because a rebuild is easier.
- Prefer small, reviewable changes with a clear reason and acceptance criteria.

## Engineering quality
- Fix root causes. Do not add patch-layer CSS/JS overrides, duplicate listeners, competing stylesheets, or workaround-on-workaround behavior.
- Remove obsolete or conflicting code when making a root-cause fix; do not leave dead alternatives behind.
- Keep code modular, readable, accessible, and responsive. Avoid unnecessary dependencies and heavy startup work.
- Treat performance as a release requirement: inspect loading, layout stability, network work, observers/timers, and mobile responsiveness.
- Never fabricate backend readiness, connected services, data, successful actions, or test results.

## Design and responsive behavior
- Command Center should feel like a premium, futuristic operations command center: deliberate hierarchy, clear status, strong contrast, restrained luminous accents, and dense-but-readable work surfaces.
- Do not reuse the casino's speakeasy/cannabis lounge visual language for the Command Center.
- Desktop and mobile are first-class. Verify narrow mobile layouts at 390px portrait; no clipped controls, overlapping labels, or horizontal overflow.
- Keep controls actionable and states legible; avoid decorative buttons that do nothing.
- Keep screenshots as review evidence after meaningful UI changes and inspect them, not merely capture them.

## Security and authority
- Never put API keys, owner tokens, passwords, or other secrets in source code, browser storage beyond the documented short-lived session token, screenshots, logs, or chat messages.
- Use server-side authentication and least-privilege tokens. Do not treat a client-side PIN or hidden UI as secure authorization.
- Agents may research, analyze, test, and draft proposals. Writes require the documented owner approval flow.
- No automatic merge, production deploy, publishing, or casino-side action. Obtain explicit owner approval before any production-impacting action.
- Keep owner-approved code changes constrained to `command-center/**` and the dedicated feature branch.

## Required verification and handoff
- Run relevant unit, syntax, integration, and browser tests after changes.
- Verify both desktop and 390px mobile, keyboard/accessibility basics, and no horizontal overflow.
- Inspect the resulting screenshots and report what was actually verified.
- Clearly separate: implemented, tested, configured, deployed, and still blocked.
- Do not call the Command Center live until the dedicated Cloudflare D1 database, Worker secrets, Worker deployment, and live health check are verified.
- Do not call a feature complete when it depends on unconfigured services or mock-only behavior.

## Casino handoff
- Finish and stabilize the Command Center first, then return to the casino in a separate feature branch.
- Casino work must preserve the casino's custom raster artwork and working features. No SVG artwork or SVG placeholders in casino/game UI.
- Keep PitBoss 27 public-facing player features intact while its owner-only streaming controls remain private.

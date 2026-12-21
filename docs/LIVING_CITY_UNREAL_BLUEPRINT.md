# The Living City — Unreal Engine Blueprint

## Vision
An original stylized social life-sim city connected to Myitchell's Juice Joint. Players create an original avatar from presets and optional photo reference, customize an apartment in the Grand Juice Hotel, socialize, visit attractions and optionally take casual jobs. Employment is never required to live in the city. The casino is a destination inside the hotel.

## Districts
- Grand Juice Hotel: lobby, casino floor, apartments, rooftop pool, restaurants and lounge.
- Boardwalk: water park, lazy river, slides, arcade, mini golf and seasonal events.
- Neighborhood: homes, shops, park, transit, car wash and optional part-time jobs.
- Arena: separate tactical team mode with bots filling empty slots.

## Unreal architecture
- UE5 third-person template for first playable prototype.
- Plan multiplayer early; replicate gameplay state and keep authority on server.
- Dedicated servers for competitive modes.
- Evaluate Epic Online Services for identity, friends and sessions; validate current plugin maturity and target platform needs before committing.
- Shared backend owns accounts, virtual-credit ledger, inventory, cosmetics, apartment state and progression.
- Unreal client never directly writes balances. It requests a transaction; backend validates, records an immutable ledger entry and returns the new balance.
- Web casino and Unreal city call the same backend. Current browser localStorage wallet is a mock only, not cross-device or authoritative.

## API contract (design target)
- GET /v1/player/me
- GET /v1/wallet
- POST /v1/wallet/transactions (idempotency key + typed reason)
- GET /v1/inventory
- POST /v1/city/apartment/placements
- GET /v1/player/settings
Use OAuth/OIDC and server-side authorization. Keep credits virtual-only; any cash value or prize feature needs separate legal and platform review.

## Arena prototype
Start with 4v4 or 5v5, bots filling open seats, one compact objective map and short rounds. Expand only after netcode, matchmaking, cost and performance testing. Build a distinctive city-themed objective mode rather than cloning Fortnite or Call of Duty.

## Controls and accessibility
Separate settings for Keyboard & Mouse, Controller, Gameplay, Audio, Graphics, HUD, Accessibility and Privacy. Support remapping, sensitivity, invert axes, dead zones, vibration, toggle/hold options, subtitles, text scale, contrast/color options, safe zones and per-device presets. Save settings to player profile and provide reset defaults.

## Character creator
Use original stylized proportions and modular body, face, hair and wardrobe. Presets first; optional photo upload only with clear consent, deletion controls and a non-photo alternative. Generate an original avatar rather than copying copyrighted characters or promising exact likeness.

## Milestones
1. Greybox hotel lobby, one apartment and one street block; single-player.
2. Avatar creator, movement and apartment save/load.
3. Multiplayer social hub, moderation, friends and emotes.
4. Boardwalk water park mini-game and optional car-wash job.
5. Shared identity and virtual-credit backend in sandbox.
6. Casino portal and shared wallet display with test credits.
7. 4v4/5v5 arena with bots and dedicated-server tests.
8. Performance, security, moderation, accessibility and scale testing.

## Official references
- Networking: https://dev.epicgames.com/documentation/en-us/unreal-engine/networking-overview-for-unreal-engine
- Dedicated servers: https://dev.epicgames.com/documentation/en-us/unreal-engine/setting-up-dedicated-servers-in-unreal-engine
- EOS: https://dev.epicgames.com/documentation/en-us/unreal-engine/online-subsystem-eos-plugin-in-unreal-engine
- Online Services: https://dev.epicgames.com/documentation/en-us/unreal-engine/online-services-in-unreal-engine
- MetaHuman: https://dev.epicgames.com/documentation/metahuman/plugins-overview
- Fortnite controls: https://www.epicgames.com/help/c-34254770/c-81/a10326284
- Fortnite keybinds: https://www.epicgames.com/help/c-34254770/c-33726977/a12569045

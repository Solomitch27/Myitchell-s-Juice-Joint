# Supabase account frontend integration — release checklist

The Midnight Lounge profile page now uses the Supabase email/password client. Gamer Tag remains the public player identity. The old four-digit PIN is not converted or used for authentication.

## Current integration

- Browser client: `js/supabase-auth.js`
- Client library: pinned `@supabase/supabase-js@2.120.1`
- Auth flow: PKCE with persistent sessions and URL callback detection
- Browser key: Supabase publishable key only
- Password minimum: 10 characters
- Signup metadata: Gamer Tag and display name, used only to initialize the player profile
- Database ownership: RLS policies use the authenticated user ID; user-editable metadata is not used for authorization

The profile page supports account creation, email/password sign-in, password reset, password update and sign-out. The server wallet shown in the profile remains separate from local demo game credits.

## Dashboard configuration still required

Before enabling public account creation:

1. In Supabase Dashboard, open **Authentication → URL Configuration**.
2. Set the Site URL to the actual staging origin first. Do not point production auth at GitHub Pages until the release is approved.
3. Add the exact staging callback URL to Redirect URLs. For the eventual GitHub Pages origin, the expected base is:
   `https://solomitch27.github.io/Myitchell-s-Juice-Joint/`
4. Confirm email/password sign-up is enabled and email confirmation is configured as intended.
5. Verify the email confirmation and password recovery templates redirect back to the application.

## Data API exposure gate

This project was created after Supabase's October 30, 2026 Data API exposure change. Newly created tables in `public` may not be exposed automatically. The database has RLS enabled and the required authenticated table privileges, but that does not prove the REST/Data API exposes the schema.

In **Project Settings → API → Data API**, verify that `public` is in the exposed schemas. Do not work around this by granting broad privileges or disabling RLS. After changing the setting, verify signed-in reads of `player_profiles` and `player_wallets` from the browser client.

## Required real-account tests

Use a test email address and enter the password privately in the website, never in chat.

- New signup with valid and invalid Gamer Tags
- Duplicate email and case-insensitive duplicate Gamer Tag
- Email confirmation link returns to the application and creates a usable session
- Sign-in, refresh persistence, sign-out and sign-in on a second browser/device
- Password reset email, recovery callback and password update
- A user cannot read another user's profile or wallet
- User cannot directly update the wallet balance
- Authenticated Vault transfer succeeds, is atomic and is idempotent
- Unauthenticated Vault transfer is rejected

## Not a production game wallet yet

The six game cabinets still use the browser-local demo wallet. The Supabase wallet and Vault RPC are not connected to game wager/payout settlement. Do not describe game balances, wins, VIP XP, rakeback, raffle tickets or fairness outcomes as shared or server-verified until a trusted server-side game engine and settlement path is implemented and tested.

## Release policy

No production Site URL change, merge, deployment, real-account test using the owner's credentials, or balance migration is performed automatically. Keep the public site unchanged until staging verification and explicit release approval.

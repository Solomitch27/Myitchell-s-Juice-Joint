# Supabase authentication foundation

The Supabase account identity uses **email + password**. The public casino identity remains the player's **Gamer Tag**.

## Frontend module

- `js/supabase-auth.js` is an ES module that creates one Supabase client using the project's URL and publishable key.
- The SDK is pinned to `@supabase/supabase-js@2.120.1`.
- The publishable key is intended for browser use; no service-role or secret key is present.
- Exposes `window.JJ_AUTH` for signup, login, logout, password reset, password update, session inspection, and auth-state subscriptions.
- Passwords must be at least 10 characters in this frontend.
- Signup sends the Gamer Tag as user metadata; the database trigger validates and stores it in `player_profiles.username`.
- Email confirmation is expected on hosted Supabase projects. Signup may return no session until the player verifies their email.

## Database behavior

The auth trigger creates the player's profile, wallet, VIP row, rakeback account, and initial 10,000 social-credit ledger entry. Gamer Tags are case-insensitively unique and constrained to 3–20 letters, digits, or underscores.

User metadata is user-editable and is used here only to initialize a public profile label. It must never be used for authorization, roles, wallet ownership, or privileged decisions. Ownership is always derived from `auth.uid()` and enforced by database policies.

## Frontend integration status

- The existing Midnight Lounge profile screen is being connected to this module in draft PR #12. It replaces the old PIN form without changing the rest of the app shell.
- The server wallet shown in the profile remains separate from the local demo game wallet. This integration does not make game wagers or payouts server-authoritative.

## Still required before launch

- Configure Supabase Auth Site URL and allowed redirect URLs for the exact production and staging origins.
- Verify email confirmation and password-reset email delivery with a real test mailbox.
- Add the signup/login/password-reset screens to the existing account modal and retire the old Gamer Tag + PIN form only after a reviewed migration plan.
- Test duplicate Gamer Tags, duplicate email, invalid passwords, confirmation, password reset, session refresh, logout, and RLS-protected profile/wallet reads.
- Do not import legacy PIN hashes or browser-saved balances as trusted account credentials or server balances.
- Do not merge/deploy until staging tests pass and the player-facing account UI is integrated.

The module is loaded by the account integration branch only. It does not alter the local demo game wallet.

# Supabase wallet foundation

This directory contains the Supabase PostgreSQL migrations for the lounge's shared-account backend. It is separate from the existing Cloudflare D1 preview backend and does not change the deployed website.

## Migration sequence

- `20261223033920_mjj_player_economy_foundation.sql` creates the player profile, wallet, ledger, VIP, rakeback, Bonus Hunt, and spin-session/event schema with RLS and ownership policies. It is idempotent to reconcile the already-provisioned live project.
- `20261223034314_mjj_atomic_vault_transfers.sql` adds an idempotent, atomic Vault transfer operation.
- `20261223041906_mjj_email_password_auth.sql` adds Gamer Tag format and case-insensitive uniqueness rules and the email/password signup trigger.
- `20261223043915_mjj_vip_tier_alignment.sql` aligns the database tiers to Bronze 0, Silver 5,000, Gold 15,000, Platinum 30,000 and Obsidian 50,000 XP, with 0.25%–3% rakeback.
- The authenticated user's ID is derived from `auth.uid()`; the browser cannot submit a target player ID.
- The main wallet row is locked during each transfer, so concurrent deposits/withdrawals serialize for that player.
- A transfer moves the main and Vault balances in one database transaction and writes both ledger entries.
- Repeating the same idempotency key and payload returns the original result without moving credits twice. Reusing the key with a different direction or amount is rejected.
- Direct client UPDATE access to `player_wallets` remains revoked. The public RPC is SECURITY INVOKER; the narrowly scoped implementation lives in the non-exposed `private` schema and checks `auth.uid()`.

## Explicit boundaries

This is a database operation foundation, not a completed website integration.

- The existing lounge still uses its local demo wallet for browser game play.
- The existing Gamer Tag + PIN account flow is not Supabase Auth. Do not pass its PIN or legacy session token to Supabase or treat it as a Supabase identity.
- The Vault RPC is ready for an authenticated Supabase session, but the current UI does not yet create or restore one.
- Slot bets and payouts are not enabled through this RPC. Client-authored game outcomes must never be trusted to credit wins. A separate trusted server-side game settlement engine is required before shared-wallet play.
- No legacy wallet balances or Bonus Hunt records have been imported into Supabase.
- Do not deploy or merge this branch into the live site until authentication, wallet integration, and staging tests are complete.

## Browser call shape after authentication is implemented

The authenticated Supabase client can call:

```js
const { data, error } = await supabase.rpc("vault_transfer", {
  p_direction: "deposit", // or "withdrawal"
  p_amount: 25.00,
  p_idempotency_key: crypto.randomUUID().replaceAll("-", "")
});
```

Keep the same idempotency key when retrying the exact same request after a network error. Generate a new key for a new transfer. Never put a service-role key in browser code.

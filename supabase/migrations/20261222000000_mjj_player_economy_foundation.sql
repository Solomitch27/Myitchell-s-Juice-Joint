-- Reproducible Supabase player-economy foundation.
-- Idempotent because the live project was initially provisioned before this file was committed.

create schema if not exists private;

create table if not exists public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text unique check (username is null or char_length(username) between 3 and 24),
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.player_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance numeric(18,2) not null default 10000.00 check (balance >= 0),
  vault_balance numeric(18,2) not null default 0 check (vault_balance >= 0),
  currency_code text not null default 'SC' check (currency_code = 'SC'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  wallet_type text not null default 'main' check (wallet_type in ('main','vault')),
  transaction_type text not null check (transaction_type in ('initial_credit','spin_bet','spin_win','bonus_award','vault_deposit','vault_withdrawal','rakeback_credit','admin_adjustment','reversal')),
  amount numeric(18,2) not null check (amount <> 0),
  balance_after numeric(18,2) not null check (balance_after >= 0),
  reference_type text,
  reference_id uuid,
  idempotency_key text,
  description text,
  created_at timestamptz not null default now(),
  unique (user_id,idempotency_key)
);

create table if not exists public.vip_tiers (
  tier_key text primary key,
  tier_name text not null unique,
  tier_order smallint not null unique check (tier_order >= 0),
  xp_required bigint not null unique check (xp_required >= 0),
  rakeback_rate numeric(6,5) not null default 0 check (rakeback_rate between 0 and 1),
  benefits jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.player_vip (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tier_key text not null default 'bronze' references public.vip_tiers(tier_key),
  xp numeric(18,2) not null default 0 check (xp >= 0),
  lifetime_wagered numeric(18,2) not null default 0 check (lifetime_wagered >= 0),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.rakeback_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  available_amount numeric(18,2) not null default 0 check (available_amount >= 0),
  lifetime_earned numeric(18,2) not null default 0 check (lifetime_earned >= 0),
  lifetime_claimed numeric(18,2) not null default 0 check (lifetime_claimed >= 0),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.rakeback_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(18,2) not null check (amount > 0),
  status text not null default 'available' check (status in ('available','claimed','reversed')),
  source_type text not null default 'wager',
  source_id uuid,
  created_at timestamptz not null default now(),
  claimed_at timestamptz
);

create table if not exists public.bonus_hunts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id text not null,
  game_name text not null,
  bet_amount numeric(18,2) not null check (bet_amount > 0),
  saved_balance numeric(18,2),
  bonus_type text,
  status text not null default 'queued' check (status in ('queued','opened','completed','cancelled')),
  notes text,
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  opened_at timestamptz,
  completed_at timestamptz
);

create table if not exists public.spin_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id text not null,
  game_name text not null,
  bet_amount numeric(18,2) not null check (bet_amount > 0),
  total_spins bigint not null default 0 check (total_spins >= 0),
  total_wagered numeric(18,2) not null default 0 check (total_wagered >= 0),
  total_won numeric(18,2) not null default 0 check (total_won >= 0),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  metadata jsonb not null default '{}'::jsonb
);

create table if not exists public.spin_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.spin_sessions(id) on delete set null,
  game_id text not null,
  bet_amount numeric(18,2) not null check (bet_amount > 0),
  win_amount numeric(18,2) not null default 0 check (win_amount >= 0),
  net_amount numeric(18,2) generated always as (win_amount - bet_amount) stored,
  balance_after numeric(18,2) check (balance_after is null or balance_after >= 0),
  outcome_type text,
  bonus_triggered boolean not null default false,
  created_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists wallet_transactions_user_created_idx on public.wallet_transactions(user_id,created_at desc);
create index if not exists rakeback_transactions_user_created_idx on public.rakeback_transactions(user_id,created_at desc);
create index if not exists bonus_hunts_user_status_position_idx on public.bonus_hunts(user_id,status,position,created_at);
create index if not exists spin_sessions_user_started_idx on public.spin_sessions(user_id,started_at desc);
create index if not exists spin_events_user_created_idx on public.spin_events(user_id,created_at desc);
create index if not exists spin_events_game_created_idx on public.spin_events(game_id,created_at desc);
create index if not exists spin_events_session_id_idx on public.spin_events(session_id);
create index if not exists player_vip_tier_key_idx on public.player_vip(tier_key);

insert into public.vip_tiers(tier_key,tier_name,tier_order,xp_required,rakeback_rate,benefits)
values
  ('bronze','Bronze',0,0,0.0025,'{"label":"Entry tier"}'::jsonb),
  ('silver','Silver',1,5000,0.0050,'{}'::jsonb),
  ('gold','Gold',2,15000,0.0100,'{}'::jsonb),
  ('platinum','Platinum',3,30000,0.0200,'{}'::jsonb),
  ('obsidian','Obsidian',4,50000,0.0300,'{"chat_crown":true}'::jsonb)
on conflict (tier_key) do update set
  tier_name=excluded.tier_name,
  tier_order=excluded.tier_order,
  xp_required=excluded.xp_required,
  rakeback_rate=excluded.rakeback_rate,
  benefits=excluded.benefits;

alter table public.player_profiles enable row level security;
alter table public.player_wallets enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.vip_tiers enable row level security;
alter table public.player_vip enable row level security;
alter table public.rakeback_accounts enable row level security;
alter table public.rakeback_transactions enable row level security;
alter table public.bonus_hunts enable row level security;
alter table public.spin_sessions enable row level security;
alter table public.spin_events enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='player_profiles' and policyname='players read own profile') then
    create policy "players read own profile" on public.player_profiles for select to authenticated using ((select auth.uid())=user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='player_profiles' and policyname='players update own profile') then
    create policy "players update own profile" on public.player_profiles for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='player_wallets' and policyname='players read own wallet') then
    create policy "players read own wallet" on public.player_wallets for select to authenticated using ((select auth.uid())=user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='wallet_transactions' and policyname='players read own wallet ledger') then
    create policy "players read own wallet ledger" on public.wallet_transactions for select to authenticated using ((select auth.uid())=user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='vip_tiers' and policyname='tiers readable by players') then
    create policy "tiers readable by players" on public.vip_tiers for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='player_vip' and policyname='players read own vip') then
    create policy "players read own vip" on public.player_vip for select to authenticated using ((select auth.uid())=user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='rakeback_accounts' and policyname='players read own rakeback account') then
    create policy "players read own rakeback account" on public.rakeback_accounts for select to authenticated using ((select auth.uid())=user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='rakeback_transactions' and policyname='players read own rakeback history') then
    create policy "players read own rakeback history" on public.rakeback_transactions for select to authenticated using ((select auth.uid())=user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='bonus_hunts' and policyname='players manage own bonus hunts') then
    create policy "players manage own bonus hunts" on public.bonus_hunts for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='spin_sessions' and policyname='players read own spin sessions') then
    create policy "players read own spin sessions" on public.spin_sessions for select to authenticated using ((select auth.uid())=user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='spin_events' and policyname='players read own spin events') then
    create policy "players read own spin events" on public.spin_events for select to authenticated using ((select auth.uid())=user_id);
  end if;
end;
$$;

create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at=now();
  return new;
end;
$$;

create or replace function public.handle_new_player()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_gamer_tag text := nullif(new.raw_user_meta_data->>'gamer_tag','');
  v_display_name text := nullif(new.raw_user_meta_data->>'display_name','');
begin
  if v_gamer_tag is not null and v_gamer_tag !~ '^[A-Za-z0-9_]{3,20}$' then
    raise exception 'INVALID_GAMER_TAG';
  end if;
  insert into public.player_profiles(user_id,username,display_name)
    values(new.id,v_gamer_tag,coalesce(v_display_name,v_gamer_tag)) on conflict(user_id) do nothing;
  insert into public.player_wallets(user_id) values(new.id) on conflict(user_id) do nothing;
  insert into public.player_vip(user_id) values(new.id) on conflict(user_id) do nothing;
  insert into public.rakeback_accounts(user_id) values(new.id) on conflict(user_id) do nothing;
  insert into public.wallet_transactions(user_id,transaction_type,amount,balance_after,description,idempotency_key)
    values(new.id,'initial_credit',10000.00,10000.00,'Welcome social credits','welcome:'||new.id::text)
    on conflict(user_id,idempotency_key) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_player() from public,anon,authenticated;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname='player_profiles_set_updated_at' and tgrelid='public.player_profiles'::regclass) then
    create trigger player_profiles_set_updated_at before update on public.player_profiles for each row execute function private.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname='player_wallets_set_updated_at' and tgrelid='public.player_wallets'::regclass) then
    create trigger player_wallets_set_updated_at before update on public.player_wallets for each row execute function private.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname='player_vip_set_updated_at' and tgrelid='public.player_vip'::regclass) then
    create trigger player_vip_set_updated_at before update on public.player_vip for each row execute function private.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname='rakeback_accounts_set_updated_at' and tgrelid='public.rakeback_accounts'::regclass) then
    create trigger rakeback_accounts_set_updated_at before update on public.rakeback_accounts for each row execute function private.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname='on_auth_user_created_mjj' and tgrelid='auth.users'::regclass) then
    create trigger on_auth_user_created_mjj after insert on auth.users for each row execute function public.handle_new_player();
  end if;
end;
$$;

revoke all on all tables in schema public from anon;
grant select on public.player_profiles,public.player_wallets,public.wallet_transactions,public.vip_tiers,public.player_vip,public.rakeback_accounts,public.rakeback_transactions,public.spin_sessions,public.spin_events to authenticated;
grant update on public.player_profiles to authenticated;
grant select,insert,update,delete on public.bonus_hunts to authenticated;
grant all on public.player_profiles,public.player_wallets,public.wallet_transactions,public.vip_tiers,public.player_vip,public.rakeback_accounts,public.rakeback_transactions,public.bonus_hunts,public.spin_sessions,public.spin_events to service_role;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'player_profiles_username_format'
      and conrelid = 'public.player_profiles'::regclass
  ) then
    alter table public.player_profiles
      add constraint player_profiles_username_format
      check (username is null or username ~ '^[A-Za-z0-9_]{3,20}$');
  end if;
end;
$$;

create unique index if not exists player_profiles_username_lower_uidx
  on public.player_profiles (lower(username))
  where username is not null;

create or replace function public.handle_new_player()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_gamer_tag text := nullif(new.raw_user_meta_data->>'gamer_tag','');
  v_display_name text := nullif(new.raw_user_meta_data->>'display_name','');
begin
  if v_gamer_tag is not null and v_gamer_tag !~ '^[A-Za-z0-9_]{3,20}$' then
    raise exception 'INVALID_GAMER_TAG';
  end if;

  insert into public.player_profiles(user_id, username, display_name)
  values (new.id, v_gamer_tag, coalesce(v_display_name, v_gamer_tag))
  on conflict (user_id) do nothing;

  insert into public.player_wallets(user_id) values (new.id)
  on conflict (user_id) do nothing;

  insert into public.player_vip(user_id) values (new.id)
  on conflict (user_id) do nothing;

  insert into public.rakeback_accounts(user_id) values (new.id)
  on conflict (user_id) do nothing;

  insert into public.wallet_transactions(user_id, transaction_type, amount, balance_after, description, idempotency_key)
  values (new.id, 'initial_credit', 10000.00, 10000.00, 'Welcome social credits', 'welcome:' || new.id::text)
  on conflict (user_id, idempotency_key) do nothing;

  return new;
end;
$$;

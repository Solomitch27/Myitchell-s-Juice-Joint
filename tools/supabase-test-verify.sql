-- Runs after all repository migrations have been applied to a clean Postgres 17 database.
insert into auth.users(id,raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000001','{"gamer_tag":"LaunchTester","display_name":"LaunchTester"}'::jsonb),
  ('00000000-0000-4000-8000-000000000002','{"gamer_tag":"SecondPlayer","display_name":"SecondPlayer"}'::jsonb);

do $$
declare
  v_count integer;
  v_result jsonb;
  v_balance numeric(18,2);
  v_vault numeric(18,2);
begin
  select count(*) into v_count from public.vip_tiers;
  if v_count <> 5 then raise exception 'Expected 5 VIP tiers, found %',v_count; end if;
  if not exists(select 1 from public.vip_tiers where tier_key='obsidian' and xp_required=50000 and rakeback_rate=0.03000) then
    raise exception 'Obsidian tier does not match approved progression';
  end if;
  if has_table_privilege('authenticated','public.player_wallets','UPDATE') then
    raise exception 'Authenticated users must not have direct wallet UPDATE privilege';
  end if;
  if not has_function_privilege('authenticated','public.vault_transfer(text,numeric,text)','EXECUTE') then
    raise exception 'Authenticated users must be able to call vault_transfer';
  end if;
  if has_function_privilege('anon','public.vault_transfer(text,numeric,text)','EXECUTE') then
    raise exception 'Anonymous users must not be able to call vault_transfer';
  end if;
  select count(*) into v_count from public.player_wallets;
  if v_count <> 2 then raise exception 'Signup trigger did not create two wallets'; end if;
  select count(*) into v_count from public.wallet_transactions where transaction_type='initial_credit';
  if v_count <> 2 then raise exception 'Signup trigger did not create two welcome ledger entries'; end if;
end;
$$;

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';

do $$
declare
  v_count integer;
  v_result jsonb;
  v_balance numeric(18,2);
  v_vault numeric(18,2);
begin
  select count(*) into v_count from public.player_wallets;
  if v_count <> 1 then raise exception 'RLS failed: first player can see % wallets',v_count; end if;
  select count(*) into v_count from public.player_profiles;
  if v_count <> 1 then raise exception 'RLS failed: first player can see % profiles',v_count; end if;

  v_result := public.vault_transfer('deposit',25,'deposit-key-0000000001');
  if v_result->>'ok' <> 'true' or v_result->>'replayed' <> 'false' then
    raise exception 'First Vault deposit did not settle: %',v_result;
  end if;
  v_result := public.vault_transfer('deposit',25,'deposit-key-0000000001');
  if v_result->>'replayed' <> 'true' then raise exception 'Identical Vault replay was not idempotent: %',v_result; end if;

  v_result := public.vault_transfer('withdrawal',10,'withdrawal-key-0000001');
  if v_result->>'ok' <> 'true' or v_result->>'replayed' <> 'false' then
    raise exception 'Vault withdrawal did not settle: %',v_result;
  end if;

  begin
    perform public.vault_transfer('deposit',26,'deposit-key-0000000001');
    raise exception 'Expected changed-payload idempotency rejection';
  exception when unique_violation then
    null;
  end;

  select balance,vault_balance into v_balance,v_vault
  from public.player_wallets
  where user_id=auth.uid();
  if v_balance <> 9985.00 or v_vault <> 15.00 then
    raise exception 'Unexpected atomic Vault balances: main %, vault %',v_balance,v_vault;
  end if;
end;
$$;

reset role;
reset request.jwt.claim.sub;

do $$
begin
  begin
    insert into auth.users(id,raw_user_meta_data)
    values ('00000000-0000-4000-8000-000000000003','{"gamer_tag":"launchtester"}'::jsonb);
    raise exception 'Expected case-insensitive duplicate Gamer Tag rejection';
  exception when unique_violation then
    null;
  end;
  begin
    insert into auth.users(id,raw_user_meta_data)
    values ('00000000-0000-4000-8000-000000000004','{"gamer_tag":"bad tag"}'::jsonb);
    raise exception 'Expected invalid Gamer Tag rejection';
  exception when raise_exception then
    if sqlerrm <> 'INVALID_GAMER_TAG' then raise; end if;
  end;
end;
$$;

select 'Supabase migration, signup trigger, RLS, VIP and atomic Vault tests passed.' as result;

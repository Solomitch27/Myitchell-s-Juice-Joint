create table if not exists private.wallet_transfer_requests (
  user_id uuid not null references auth.users(id) on delete cascade,
  idempotency_key text not null,
  request_hash text not null,
  direction text not null check (direction in ('deposit','withdrawal')),
  amount numeric(14,2) not null check (amount > 0),
  main_balance_after numeric(14,2) not null check (main_balance_after >= 0),
  vault_balance_after numeric(14,2) not null check (vault_balance_after >= 0),
  created_at timestamptz not null default now(),
  primary key (user_id, idempotency_key)
);

alter table private.wallet_transfer_requests enable row level security;
revoke all on private.wallet_transfer_requests from anon, authenticated, public;

create or replace function private.apply_vault_transfer(
  p_direction text,
  p_amount numeric,
  p_idempotency_key text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_wallet public.player_wallets%rowtype;
  v_prior private.wallet_transfer_requests%rowtype;
  v_amount numeric(14,2);
  v_hash text;
  v_main_delta numeric(14,2);
  v_vault_delta numeric(14,2);
  v_type text;
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if p_direction not in ('deposit','withdrawal') then
    raise exception 'INVALID_DIRECTION' using errcode = '22023';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount <> round(p_amount,2) then
    raise exception 'INVALID_AMOUNT' using errcode = '22023';
  end if;
  if p_idempotency_key is null or p_idempotency_key !~ '^[A-Za-z0-9_-]{16,80}$' then
    raise exception 'INVALID_IDEMPOTENCY_KEY' using errcode = '22023';
  end if;
  v_amount := p_amount::numeric(14,2);
  v_hash := md5(p_direction || ':' || v_amount::text);

  select * into v_wallet
  from public.player_wallets
  where user_id = v_user
  for update;

  if not found then
    raise exception 'WALLET_NOT_FOUND' using errcode = 'P0002';
  end if;

  select * into v_prior
  from private.wallet_transfer_requests
  where user_id = v_user and idempotency_key = p_idempotency_key;

  if found then
    if v_prior.request_hash <> v_hash then
      raise exception 'IDEMPOTENCY_KEY_REUSED' using errcode = '23505';
    end if;
    return jsonb_build_object(
      'ok', true, 'replayed', true,
      'balance', v_prior.main_balance_after,
      'vault_balance', v_prior.vault_balance_after
    );
  end if;

  if p_direction = 'deposit' then
    if v_wallet.balance < v_amount then
      raise exception 'INSUFFICIENT_BALANCE' using errcode = 'P0001';
    end if;
    v_main_delta := -v_amount;
    v_vault_delta := v_amount;
    v_type := 'vault_deposit';
  else
    if v_wallet.vault_balance < v_amount then
      raise exception 'INSUFFICIENT_VAULT_BALANCE' using errcode = 'P0001';
    end if;
    v_main_delta := v_amount;
    v_vault_delta := -v_amount;
    v_type := 'vault_withdrawal';
  end if;

  update public.player_wallets
  set balance = balance + v_main_delta,
      vault_balance = vault_balance + v_vault_delta,
      updated_at = now()
  where user_id = v_user
  returning * into v_wallet;

  insert into public.wallet_transactions
    (user_id, wallet_type, transaction_type, amount, balance_after, idempotency_key, description)
  values
    (v_user, 'main', v_type, v_main_delta, v_wallet.balance, p_idempotency_key || ':main', 'Vault ' || p_direction),
    (v_user, 'vault', v_type, v_vault_delta, v_wallet.vault_balance, p_idempotency_key || ':vault', 'Vault ' || p_direction);

  insert into private.wallet_transfer_requests
    (user_id, idempotency_key, request_hash, direction, amount, main_balance_after, vault_balance_after)
  values
    (v_user, p_idempotency_key, v_hash, p_direction, v_amount, v_wallet.balance, v_wallet.vault_balance);

  return jsonb_build_object(
    'ok', true, 'replayed', false,
    'balance', v_wallet.balance,
    'vault_balance', v_wallet.vault_balance
  );
end;
$$;

revoke all on function private.apply_vault_transfer(text,numeric,text) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.apply_vault_transfer(text,numeric,text) to authenticated;

create or replace function public.vault_transfer(
  p_direction text,
  p_amount numeric,
  p_idempotency_key text
) returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.apply_vault_transfer(p_direction, p_amount, p_idempotency_key);
$$;

revoke all on function public.vault_transfer(text,numeric,text) from public, anon, authenticated;
grant execute on function public.vault_transfer(text,numeric,text) to authenticated;

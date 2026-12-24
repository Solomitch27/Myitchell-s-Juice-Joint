-- Align Supabase VIP tiers with docs/ECONOMY_VIP_PITBOSS_SPEC.md.
-- The migration intentionally refuses to retire tiers if player rows already reference them.
do $$
begin
  if exists (select 1 from public.player_vip where tier_key in ('diamond','elite')) then
    raise exception 'VIP_TIER_ALIGNMENT_BLOCKED: player rows reference tiers being retired';
  end if;
end;
$$;

delete from public.vip_tiers where tier_key in ('diamond','elite');

insert into public.vip_tiers
  (tier_key,tier_name,tier_order,xp_required,rakeback_rate,benefits)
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

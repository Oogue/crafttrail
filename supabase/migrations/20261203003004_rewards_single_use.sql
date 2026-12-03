-- Single-use rewards: each user can redeem a single-use reward once.
-- All current rewards are single-use (the prototype marks them "Claimed").
alter table public.rewards add column single_use boolean not null default true;
grant insert (single_use) on public.rewards to authenticated;
grant update (single_use) on public.rewards to authenticated;

create or replace function private.redeem_reward(p_reward_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_reward public.rewards;
  v_balance integer;
  v_redemption_id uuid;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select * into v_reward from public.rewards where id = p_reward_id and is_active;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  -- Lock the profile row: serialises this user's redemptions.
  select points_balance into v_balance from public.profiles where id = v_user for update;
  if v_balance is null then
    return jsonb_build_object('status', 'unknown_user');
  end if;
  if v_reward.single_use and exists (
    select 1 from public.redemptions where user_id = v_user and reward_id = v_reward.id
  ) then
    return jsonb_build_object('status', 'already_redeemed', 'points_balance', v_balance);
  end if;
  if v_balance < v_reward.cost_points then
    return jsonb_build_object(
      'status', 'insufficient_points',
      'points_balance', v_balance,
      'points_needed', v_reward.cost_points - v_balance
    );
  end if;

  insert into public.redemptions (user_id, reward_id, cost_points)
  values (v_user, v_reward.id, v_reward.cost_points)
  returning id into v_redemption_id;

  insert into public.points_ledger (user_id, delta, reason, store_id, redemption_id)
  values (v_user, -v_reward.cost_points, 'redemption', v_reward.store_id, v_redemption_id);

  return jsonb_build_object(
    'status', 'redeemed',
    'redemption_id', v_redemption_id,
    'points_balance', v_balance - v_reward.cost_points
  );
end;
$$;

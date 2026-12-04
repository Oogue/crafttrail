-- Functions and triggers.
--
-- `private` holds helpers and trigger functions. It is not in the API's
-- exposed schemas, so none of it can be called over REST.
-- `public` holds only the RPCs clients (or the Edge Function) may call.
-- Every SECURITY DEFINER function pins search_path = '' and qualifies names.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Generic: updated_at
-- ---------------------------------------------------------------------------
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger stores_set_updated_at before update on public.stores
  for each row execute function private.set_updated_at();
create trigger products_set_updated_at before update on public.products
  for each row execute function private.set_updated_at();
create trigger events_set_updated_at before update on public.events
  for each row execute function private.set_updated_at();
create trigger itineraries_set_updated_at before update on public.itineraries
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- New auth user -> profile. Role comes from sign-up metadata
-- ({ role: 'buyer' | 'seller', display_name }). Anything else = buyer.
-- is_admin and points_balance can never be set from sign-up.
-- ---------------------------------------------------------------------------
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    left(
      coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
        nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
        split_part(coalesce(new.email, ''), '@', 1)
      ),
      80
    ),
    case
      when new.raw_user_meta_data ->> 'role' = 'seller' then 'seller'::public.user_role
      else 'buyer'::public.user_role
    end
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Every store gets a QR token the moment it is created.
-- ---------------------------------------------------------------------------
create function private.create_store_qr_token()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.store_qr_tokens (store_id) values (new.id);
  return new;
end;
$$;

create trigger stores_create_qr_token after insert on public.stores
  for each row execute function private.create_store_qr_token();

-- ---------------------------------------------------------------------------
-- Ratings: keep stores/products rating + review_count in sync with reviews.
-- A store's rating includes reviews of its products.
-- ---------------------------------------------------------------------------
create function private.refresh_review_stats(p_store_id uuid, p_product_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.stores s
  set rating = coalesce((select round(avg(r.rating)::numeric, 1) from public.reviews r where r.store_id = s.id), 0),
      review_count = (select count(*) from public.reviews r where r.store_id = s.id)
  where s.id = p_store_id;

  update public.products p
  set rating = coalesce((select round(avg(r.rating)::numeric, 1) from public.reviews r where r.product_id = p.id), 0),
      review_count = (select count(*) from public.reviews r where r.product_id = p.id)
  where p_product_id is not null and p.id = p_product_id;
$$;

create function private.reviews_after_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op in ('INSERT', 'UPDATE') then
    perform private.refresh_review_stats(new.store_id, new.product_id);
  end if;
  if tg_op in ('UPDATE', 'DELETE') then
    perform private.refresh_review_stats(old.store_id, old.product_id);
  end if;
  return null;
end;
$$;

create trigger reviews_refresh_stats after insert or update or delete on public.reviews
  for each row execute function private.reviews_after_change();

-- ---------------------------------------------------------------------------
-- Points: the ledger is the source of truth; the balance follows it.
-- The profiles.points_balance >= 0 check rejects any overdraft.
-- ---------------------------------------------------------------------------
create function private.apply_points_ledger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set points_balance = points_balance + new.delta
  where id = new.user_id;
  return new;
end;
$$;

create trigger points_ledger_apply after insert on public.points_ledger
  for each row execute function private.apply_points_ledger();

-- ---------------------------------------------------------------------------
-- Event RSVPs: enforce capacity and keep events.rsvp_count in sync.
-- The event row is locked so two last-seat RSVPs cannot both succeed.
-- ---------------------------------------------------------------------------
create function private.event_rsvps_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.events;
begin
  select * into v_event from public.events where id = new.event_id for update;
  if not found then
    raise exception 'event not found' using errcode = 'P0002';
  end if;
  if v_event.starts_at < now() then
    raise exception 'event has already started' using errcode = 'P0001';
  end if;
  if v_event.rsvp_count >= v_event.capacity then
    raise exception 'event is full' using errcode = 'P0001';
  end if;
  update public.events set rsvp_count = rsvp_count + 1 where id = new.event_id;
  return new;
end;
$$;

create function private.event_rsvps_after_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.events set rsvp_count = greatest(rsvp_count - 1, 0) where id = old.event_id;
  return null;
end;
$$;

create trigger event_rsvps_reserve_seat before insert on public.event_rsvps
  for each row execute function private.event_rsvps_before_insert();
create trigger event_rsvps_release_seat after delete on public.event_rsvps
  for each row execute function private.event_rsvps_after_delete();

-- ---------------------------------------------------------------------------
-- Messages: bump the conversation so lists sort by latest activity.
-- ---------------------------------------------------------------------------
create function private.messages_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  return new;
end;
$$;

create trigger messages_bump_conversation after insert on public.messages
  for each row execute function private.messages_after_insert();

-- ---------------------------------------------------------------------------
-- RLS helper: is the current user the buyer or the store owner of a
-- conversation? SECURITY DEFINER avoids policy recursion between
-- conversations, stores and messages.
-- ---------------------------------------------------------------------------
create function private.is_conversation_participant(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversations c
    join public.stores s on s.id = c.store_id
    where c.id = p_conversation_id
      and (select auth.uid()) in (c.buyer_id, s.owner_id)
  );
$$;

-- Trigger functions never need EXECUTE grants; helpers only for RLS.
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_conversation_participant(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RPC: claim a passport stamp. Called ONLY by the claim-stamp Edge Function
-- (service role) after it has verified the user's JWT. One transaction:
-- validate token, insert stamp (unique per user/store/day), insert ledger.
-- ---------------------------------------------------------------------------
create function public.claim_stamp_for_user(p_user_id uuid, p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_points constant integer := 140;
  v_store public.stores;
  v_stamp_id uuid;
  v_balance integer;
begin
  if p_user_id is null or p_token is null or char_length(p_token) > 200 then
    return jsonb_build_object('status', 'invalid_token');
  end if;

  select s.* into v_store
  from public.store_qr_tokens t
  join public.stores s on s.id = t.store_id
  where t.token = p_token;
  if not found then
    return jsonb_build_object('status', 'invalid_token');
  end if;

  if not exists (select 1 from public.profiles where id = p_user_id) then
    return jsonb_build_object('status', 'unknown_user');
  end if;

  if v_store.owner_id = p_user_id then
    return jsonb_build_object('status', 'own_store', 'store_id', v_store.id, 'store_name', v_store.name);
  end if;

  insert into public.stamps (user_id, store_id, points_awarded)
  values (p_user_id, v_store.id, v_points)
  on conflict on constraint stamps_one_per_store_per_day do nothing
  returning id into v_stamp_id;

  if v_stamp_id is null then
    return jsonb_build_object('status', 'already_stamped_today', 'store_id', v_store.id, 'store_name', v_store.name);
  end if;

  insert into public.points_ledger (user_id, delta, reason, store_id, stamp_id)
  values (p_user_id, v_points, 'stamp', v_store.id, v_stamp_id);

  select points_balance into v_balance from public.profiles where id = p_user_id;

  return jsonb_build_object(
    'status', 'stamped',
    'stamp_id', v_stamp_id,
    'store_id', v_store.id,
    'store_name', v_store.name,
    'points_awarded', v_points,
    'points_balance', v_balance
  );
end;
$$;

revoke all on function public.claim_stamp_for_user(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_stamp_for_user(uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- RPC: redeem a reward for the signed-in user. Locks the profile row, checks
-- the balance, writes redemption + negative ledger row atomically.
-- ---------------------------------------------------------------------------
create function public.redeem_reward(p_reward_id uuid)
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

  select points_balance into v_balance from public.profiles where id = v_user for update;
  if v_balance is null then
    return jsonb_build_object('status', 'unknown_user');
  end if;
  if v_balance < v_reward.cost_points then
    return jsonb_build_object('status', 'insufficient_points', 'points_balance', v_balance);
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

revoke all on function public.redeem_reward(uuid) from public, anon;
grant execute on function public.redeem_reward(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RPC: seller submits maker details; status becomes 'pending'.
-- Only an admin can move it to 'verified' (approve_store_verification).
-- ---------------------------------------------------------------------------
create function public.submit_store_verification(p_maker_name text, p_made_in text, p_photo_url text)
returns public.verification_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.verification_status;
begin
  if (select auth.uid()) is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if coalesce(trim(p_maker_name), '') = '' or coalesce(trim(p_made_in), '') = ''
     or coalesce(trim(p_photo_url), '') = '' then
    raise exception 'maker name, place and workshop photo are required' using errcode = '22023';
  end if;

  update public.stores
  set verification_status = 'pending',
      verification_maker_name = left(trim(p_maker_name), 120),
      verification_made_in = left(trim(p_made_in), 120),
      verification_photo_url = left(trim(p_photo_url), 500),
      verification_submitted_at = now()
  where owner_id = (select auth.uid())
    and verification_status = 'not_submitted'
  returning verification_status into v_status;

  if v_status is null then
    raise exception 'no store awaiting verification' using errcode = 'P0002';
  end if;
  return v_status;
end;
$$;

revoke all on function public.submit_store_verification(text, text, text) from public, anon;
grant execute on function public.submit_store_verification(text, text, text) to authenticated;

-- RPC: admin approves a pending store. Non-admins get an error.
create function public.approve_store_verification(p_store_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles where id = (select auth.uid()) and is_admin) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  update public.stores set verification_status = 'verified'
  where id = p_store_id and verification_status = 'pending';
  if not found then
    raise exception 'store is not pending verification' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.approve_store_verification(uuid) from public, anon;
grant execute on function public.approve_store_verification(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- RPC: public display info for other users (review authors, chat partners).
-- Profiles RLS only exposes your own row, so this returns just the
-- non-sensitive columns for the requested ids.
-- ---------------------------------------------------------------------------
create function public.get_public_profiles(p_ids uuid[])
returns table (id uuid, display_name text, avatar_url text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name, p.avatar_url
  from public.profiles p
  where p.id = any (p_ids[1:200]);
$$;

revoke all on function public.get_public_profiles(uuid[]) from public;
grant execute on function public.get_public_profiles(uuid[]) to anon, authenticated;

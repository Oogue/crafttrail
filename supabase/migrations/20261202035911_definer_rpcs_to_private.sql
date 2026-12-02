-- Security advisor fix (lints 0028 / 0029): no SECURITY DEFINER function is
-- callable through the exposed `public` API schema by anon or signed-in users.
--
-- Pattern: privileged logic lives in `private` (not exposed over REST);
-- `public` keeps a thin SECURITY INVOKER wrapper that clients call.
-- Behaviour and signatures are unchanged for the app.
--
-- approve_store_verification is taken off the API (moved to `private`, no
-- grants). Verification is approved by an operator in the dashboard SQL
-- editor:
--   update public.stores set verification_status = 'verified'
--   where id = '<store id>' and verification_status = 'pending';
-- (Moved rather than dropped: destructive statements need explicit approval.)

-- ---------------------------------------------------------------------------
-- redeem_reward
-- ---------------------------------------------------------------------------
alter function public.redeem_reward(uuid) set schema private;

create function public.redeem_reward(p_reward_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.redeem_reward(p_reward_id);
$$;

revoke all on function private.redeem_reward(uuid) from public, anon;
grant execute on function private.redeem_reward(uuid) to authenticated;
revoke all on function public.redeem_reward(uuid) from public, anon;
grant execute on function public.redeem_reward(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- submit_store_verification
-- ---------------------------------------------------------------------------
alter function public.submit_store_verification(text, text, text) set schema private;

create function public.submit_store_verification(p_maker_name text, p_made_in text, p_photo_url text)
returns public.verification_status
language sql
security invoker
set search_path = ''
as $$
  select private.submit_store_verification(p_maker_name, p_made_in, p_photo_url);
$$;

revoke all on function private.submit_store_verification(text, text, text) from public, anon;
grant execute on function private.submit_store_verification(text, text, text) to authenticated;
revoke all on function public.submit_store_verification(text, text, text) from public, anon;
grant execute on function public.submit_store_verification(text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- get_public_profiles: signed-in users only (the app requires sign-in).
-- ---------------------------------------------------------------------------
alter function public.get_public_profiles(uuid[]) set schema private;

create function public.get_public_profiles(p_ids uuid[])
returns table (id uuid, display_name text, avatar_url text)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.get_public_profiles(p_ids);
$$;

revoke all on function private.get_public_profiles(uuid[]) from public, anon;
grant execute on function private.get_public_profiles(uuid[]) to authenticated;
revoke all on function public.get_public_profiles(uuid[]) from public, anon;
grant execute on function public.get_public_profiles(uuid[]) to authenticated;

-- ---------------------------------------------------------------------------
-- approve_store_verification: off the API (approval is an operator SQL action).
-- ---------------------------------------------------------------------------
alter function public.approve_store_verification(uuid) set schema private;
revoke all on function private.approve_store_verification(uuid) from public, anon, authenticated;

-- Manual stamp codes: an 8-character code per store (shown under the QR in
-- Batch 4D) for buyers whose camera is unavailable. 32-letter alphabet
-- without look-alikes (no 0/O, 1/I): 32^8 ~ 1.1e12 combinations.
create function private.random_store_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', (get_byte(r.b, i) % 32) + 1, 1), '' order by i)
  from (select extensions.gen_random_bytes(8) as b) r, generate_series(0, 7) as i;
$$;
revoke all on function private.random_store_code() from public, anon, authenticated;

alter table public.store_qr_tokens add column manual_code text;
update public.store_qr_tokens set manual_code = private.random_store_code() where manual_code is null;
alter table public.store_qr_tokens
  alter column manual_code set not null,
  alter column manual_code set default private.random_store_code(),
  add constraint store_qr_tokens_manual_code_key unique (manual_code);

-- Accept either the QR token or the manual code (dashes/spaces/case ignored).
-- Also return the store's maker story for the passport card.
create or replace function public.claim_stamp_for_user(p_user_id uuid, p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_points constant integer := 140;
  v_code text := upper(regexp_replace(coalesce(p_token, ''), '[^A-Za-z0-9]', '', 'g'));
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
  where t.token = p_token or (char_length(v_code) = 8 and t.manual_code = v_code);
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
    'maker_story_title', v_store.maker_story_title,
    'maker_story', v_store.maker_story,
    'image_url', v_store.image_url,
    'points_awarded', v_points,
    'points_balance', v_balance
  );
end;
$$;

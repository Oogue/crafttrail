-- Reset the demo buyer Mara Santos to her seeded state (e.g. before
-- recording a demo again). Run in the Supabase dashboard SQL editor, or:
--   supabase db query --remote=<ref> --yes -f scripts/reset-demo-mara.sql
--
-- Removes everything Mara added after the seed (stamps and their points,
-- redemptions, messages she sent, favorites, RSVPs), marks the seeded store
-- messages unread again, and recalculates her points (1,250).
-- Stops without changing anything if she has posted reviews or made
-- reservations since the seed: those also change ratings and stock and need a
-- closer look.
begin;

do $$
declare
  v_mara constant uuid := 'a1000000-0000-4000-8000-000000000001';
  v_seeded constant timestamptz := '2026-12-02 04:00:00+00'; -- seed ran 03:56 UTC
  v_n int;
begin
  if not exists (select 1 from public.profiles where id = v_mara and display_name = 'Mara Santos') then
    raise exception 'Mara Santos (%) not found', v_mara;
  end if;
  if exists (select 1 from public.reviews where user_id = v_mara and created_at > v_seeded) then
    raise exception 'Mara posted reviews after the seed; remove them by hand first';
  end if;
  if exists (select 1 from public.reservations where user_id = v_mara and created_at > v_seeded) then
    raise exception 'Mara made reservations after the seed; remove them by hand first';
  end if;

  -- Points first (the ledger references stamps and redemptions).
  delete from public.points_ledger where user_id = v_mara and created_at > v_seeded;
  get diagnostics v_n = row_count; raise notice 'points ledger rows removed: %', v_n;
  delete from public.stamps where user_id = v_mara and created_at > v_seeded;
  get diagnostics v_n = row_count; raise notice 'stamps removed: %', v_n;
  delete from public.redemptions where user_id = v_mara and created_at > v_seeded;
  get diagnostics v_n = row_count; raise notice 'redemptions removed: %', v_n;

  -- Messages in Mara's chats sent after the seed (by her or by the store).
  delete from public.messages m
  using public.conversations c
  where c.id = m.conversation_id and c.buyer_id = v_mara and m.created_at > v_seeded;
  get diagnostics v_n = row_count; raise notice 'messages removed: %', v_n;
  -- Conversations Mara started after the seed.
  delete from public.conversations where buyer_id = v_mara and created_at > v_seeded;
  -- The seed left these two store messages unread.
  update public.messages m set read_at = null
  from public.conversations c
  where c.id = m.conversation_id and c.buyer_id = v_mara and m.created_at <= v_seeded
    and m.body in ('Yes, we can reserve it until Saturday. Each piece is woven by Aling Nena in Ilocos.',
                   'Your workshop booking is confirmed.');
  update public.conversations c
  set last_message_at = (select max(m.created_at) from public.messages m where m.conversation_id = c.id)
  where c.buyer_id = v_mara;

  delete from public.favorites where user_id = v_mara and created_at > v_seeded;
  -- RSVPs: the delete trigger gives the seat back.
  delete from public.event_rsvps where user_id = v_mara and created_at > v_seeded;

  -- The ledger trigger only runs on insert, so recalculate the balance.
  update public.profiles
  set points_balance = (select coalesce(sum(delta), 0) from public.points_ledger where user_id = v_mara)
  where id = v_mara;
end $$;

select
  (select points_balance from public.profiles where id = 'a1000000-0000-4000-8000-000000000001') as points,
  (select count(*) from public.stamps where user_id = 'a1000000-0000-4000-8000-000000000001') as stamps,
  (select count(*) from public.redemptions where user_id = 'a1000000-0000-4000-8000-000000000001') as redemptions,
  (select count(*) from public.messages m join public.conversations c on c.id = m.conversation_id
    where c.buyer_id = 'a1000000-0000-4000-8000-000000000001') as messages,
  (select count(*) from public.messages m join public.conversations c on c.id = m.conversation_id
    where c.buyer_id = 'a1000000-0000-4000-8000-000000000001' and m.read_at is null) as unread_from_stores;
commit;

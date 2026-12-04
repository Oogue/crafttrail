-- Privileges (which columns a role may touch) + RLS policies (which rows).
--
-- Supabase grants ALL on new public tables to anon and authenticated by
-- default. We revoke that and grant back only what the app needs, so even a
-- policy mistake cannot let a client write server-owned columns such as
-- points_balance, is_admin, rating or verification_status.

revoke all on all tables in schema public from anon, authenticated;

-- ===========================================================================
-- profiles: you see and edit only your own row (name, interests, avatar).
-- ===========================================================================
grant select on public.profiles to authenticated;
grant update (display_name, interests, avatar_url) on public.profiles to authenticated;

create policy "profiles: read own" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ===========================================================================
-- stores: public catalogue. Sellers create one store and edit only their own.
-- ===========================================================================
grant select on public.stores to anon, authenticated;
grant insert (owner_id, name, description, category, specialty, province, city, location,
              image_url, maker_story_title, maker_story, tags)
  on public.stores to authenticated;
grant update (name, description, category, specialty, province, city, location,
              image_url, maker_story_title, maker_story, tags)
  on public.stores to authenticated;

create policy "stores: anyone can read" on public.stores
  for select to anon, authenticated
  using (true);

create policy "stores: sellers create their own" on public.stores
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'seller'
    )
  );

create policy "stores: owner updates" on public.stores
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- ===========================================================================
-- products: public catalogue. Only the owning store's seller writes.
-- ===========================================================================
grant select on public.products to anon, authenticated;
grant insert (store_id, name, price, stock, material, origin, story, lead_time, image_url, category)
  on public.products to authenticated;
grant update (name, price, stock, material, origin, story, lead_time, image_url, category)
  on public.products to authenticated;
grant delete on public.products to authenticated;

create policy "products: anyone can read" on public.products
  for select to anon, authenticated
  using (true);

create policy "products: store owner inserts" on public.products
  for insert to authenticated
  with check (store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid())));

create policy "products: store owner updates" on public.products
  for update to authenticated
  using (store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid())))
  with check (store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid())));

create policy "products: store owner deletes" on public.products
  for delete to authenticated
  using (store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid())));

-- ===========================================================================
-- reviews: public. Signed-in users write/edit/delete only their own.
-- user_id is not insertable: it always defaults to auth.uid().
-- ===========================================================================
grant select on public.reviews to anon, authenticated;
grant insert (store_id, product_id, rating, body, photo_url) on public.reviews to authenticated;
grant update (rating, body, photo_url) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;

create policy "reviews: anyone can read" on public.reviews
  for select to anon, authenticated
  using (true);

create policy "reviews: author inserts" on public.reviews
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "reviews: author updates" on public.reviews
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "reviews: author deletes" on public.reviews
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ===========================================================================
-- favorites: private to the user.
-- ===========================================================================
grant select, delete on public.favorites to authenticated;
grant insert (product_id) on public.favorites to authenticated;

create policy "favorites: read own" on public.favorites
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "favorites: add own" on public.favorites
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "favorites: remove own" on public.favorites
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ===========================================================================
-- stamps: read-only. Visitors see their own; store owners see their store's.
-- Written only by claim_stamp_for_user (service role via Edge Function).
-- ===========================================================================
grant select on public.stamps to authenticated;

create policy "stamps: visitor or store owner reads" on public.stamps
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid()))
  );

-- ===========================================================================
-- points_ledger: read-only, own rows. No client writes of any kind.
-- ===========================================================================
grant select on public.points_ledger to authenticated;

create policy "points_ledger: read own" on public.points_ledger
  for select to authenticated
  using (user_id = (select auth.uid()));

-- ===========================================================================
-- store_qr_tokens: only the store owner may read (to print the QR).
-- Buyers must never see tokens, or they could stamp without visiting.
-- ===========================================================================
grant select on public.store_qr_tokens to authenticated;

create policy "store_qr_tokens: owner reads" on public.store_qr_tokens
  for select to authenticated
  using (store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid())));

-- ===========================================================================
-- rewards: anyone reads active rewards (owners also see their inactive ones).
-- Store owners manage their own store's rewards; platform rewards are SQL-only.
-- ===========================================================================
grant select on public.rewards to anon, authenticated;
grant insert (store_id, title, cost_points, note, is_active) on public.rewards to authenticated;
grant update (title, cost_points, note, is_active) on public.rewards to authenticated;
grant delete on public.rewards to authenticated;

create policy "rewards: read active (owners read all of theirs)" on public.rewards
  for select to anon, authenticated
  using (
    is_active
    or store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid()))
  );

create policy "rewards: store owner inserts" on public.rewards
  for insert to authenticated
  with check (store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid())));

create policy "rewards: store owner updates" on public.rewards
  for update to authenticated
  using (store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid())))
  with check (store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid())));

create policy "rewards: store owner deletes" on public.rewards
  for delete to authenticated
  using (store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid())));

-- ===========================================================================
-- redemptions: read-only. Redeemer sees theirs; store owners see redemptions
-- of their store's rewards. Written only by redeem_reward().
-- ===========================================================================
grant select on public.redemptions to authenticated;

create policy "redemptions: redeemer or reward's store owner reads" on public.redemptions
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or reward_id in (
      select r.id from public.rewards r
      join public.stores s on s.id = r.store_id
      where s.owner_id = (select auth.uid())
    )
  );

-- ===========================================================================
-- conversations: only the buyer and the store owner see a conversation.
-- A buyer starts one with a store (not their own).
-- ===========================================================================
grant select on public.conversations to authenticated;
grant insert (store_id) on public.conversations to authenticated;

create policy "conversations: participants read" on public.conversations
  for select to authenticated
  using (
    buyer_id = (select auth.uid())
    or store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid()))
  );

create policy "conversations: buyer starts" on public.conversations
  for insert to authenticated
  with check (
    buyer_id = (select auth.uid())
    and store_id not in (select s.id from public.stores s where s.owner_id = (select auth.uid()))
  );

-- ===========================================================================
-- messages: only the two participants read or send. The recipient may mark
-- a message read (read_at is the only updatable column).
-- ===========================================================================
grant select on public.messages to authenticated;
grant insert (conversation_id, body) on public.messages to authenticated;
grant update (read_at) on public.messages to authenticated;

create policy "messages: participants read" on public.messages
  for select to authenticated
  using ((select private.is_conversation_participant(conversation_id)));

create policy "messages: participants send as themselves" on public.messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and (select private.is_conversation_participant(conversation_id))
  );

create policy "messages: recipient marks read" on public.messages
  for update to authenticated
  using (
    sender_id <> (select auth.uid())
    and (select private.is_conversation_participant(conversation_id))
  )
  with check (
    sender_id <> (select auth.uid())
    and (select private.is_conversation_participant(conversation_id))
  );

-- ===========================================================================
-- events: public. Store owners manage their store's events. Community events
-- (store_id null) are SQL-only. rsvp_count is trigger-maintained.
-- ===========================================================================
grant select on public.events to anon, authenticated;
grant insert (store_id, title, type, starts_at, location, capacity, image_url) on public.events to authenticated;
grant update (title, type, starts_at, location, capacity, image_url) on public.events to authenticated;
grant delete on public.events to authenticated;

create policy "events: anyone can read" on public.events
  for select to anon, authenticated
  using (true);

create policy "events: store owner inserts" on public.events
  for insert to authenticated
  with check (store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid())));

create policy "events: store owner updates" on public.events
  for update to authenticated
  using (store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid())))
  with check (store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid())));

create policy "events: store owner deletes" on public.events
  for delete to authenticated
  using (store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid())));

-- ===========================================================================
-- event_rsvps: users manage their own; store owners see RSVPs to their events.
-- ===========================================================================
grant select, delete on public.event_rsvps to authenticated;
grant insert (event_id) on public.event_rsvps to authenticated;

create policy "event_rsvps: attendee or host reads" on public.event_rsvps
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or event_id in (
      select e.id from public.events e
      join public.stores s on s.id = e.store_id
      where s.owner_id = (select auth.uid())
    )
  );

create policy "event_rsvps: attendee joins" on public.event_rsvps
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "event_rsvps: attendee leaves" on public.event_rsvps
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ===========================================================================
-- itineraries + stops: private to the user.
-- ===========================================================================
grant select, delete on public.itineraries to authenticated;
grant insert (title, trip_date, start_time) on public.itineraries to authenticated;
grant update (title, trip_date, start_time) on public.itineraries to authenticated;

create policy "itineraries: read own" on public.itineraries
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "itineraries: create own" on public.itineraries
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "itineraries: update own" on public.itineraries
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "itineraries: delete own" on public.itineraries
  for delete to authenticated
  using (user_id = (select auth.uid()));

grant select, delete on public.itinerary_stops to authenticated;
grant insert (itinerary_id, store_id, position) on public.itinerary_stops to authenticated;
grant update (position) on public.itinerary_stops to authenticated;

create policy "itinerary_stops: read own" on public.itinerary_stops
  for select to authenticated
  using (itinerary_id in (select i.id from public.itineraries i where i.user_id = (select auth.uid())));

create policy "itinerary_stops: add to own" on public.itinerary_stops
  for insert to authenticated
  with check (itinerary_id in (select i.id from public.itineraries i where i.user_id = (select auth.uid())));

create policy "itinerary_stops: reorder own" on public.itinerary_stops
  for update to authenticated
  using (itinerary_id in (select i.id from public.itineraries i where i.user_id = (select auth.uid())))
  with check (itinerary_id in (select i.id from public.itineraries i where i.user_id = (select auth.uid())));

create policy "itinerary_stops: remove from own" on public.itinerary_stops
  for delete to authenticated
  using (itinerary_id in (select i.id from public.itineraries i where i.user_id = (select auth.uid())));

-- ===========================================================================
-- reservations: buyer creates and reads own; store owner reads reservations
-- for their products.
-- ===========================================================================
grant select on public.reservations to authenticated;
grant insert (product_id, quantity) on public.reservations to authenticated;

create policy "reservations: buyer or store owner reads" on public.reservations
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or product_id in (
      select p.id from public.products p
      join public.stores s on s.id = p.store_id
      where s.owner_id = (select auth.uid())
    )
  );

create policy "reservations: buyer creates own" on public.reservations
  for insert to authenticated
  with check (user_id = (select auth.uid()));

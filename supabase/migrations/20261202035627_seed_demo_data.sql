-- Demo data taken from the Figma prototype.
--
-- Accounts are created with a RANDOM password nobody knows. Real demo
-- passwords are set out-of-band after migrating (never stored in Git).
-- Images are the prototype's Unsplash URLs until stores upload their own.
-- Event dates are relative to when this migration runs so they stay upcoming.

-- ---------------------------------------------------------------------------
-- Accounts (profiles are created by the on_auth_user_created trigger)
-- ---------------------------------------------------------------------------
with demo_users (id, email, display_name, role) as (
  values
    ('a1000000-0000-4000-8000-000000000001'::uuid, 'mara.santos@example.com',  'Mara Santos',  'buyer'),
    ('a1000000-0000-4000-8000-000000000002'::uuid, 'charo.valdez@example.com', 'Charo Valdez', 'seller'),
    ('a1000000-0000-4000-8000-000000000003'::uuid, 'bea.ramos@example.com',    'Bea Ramos',    'seller'),
    ('a1000000-0000-4000-8000-000000000004'::uuid, 'lorna.cruz@example.com',   'Lorna Cruz',   'seller'),
    ('a1000000-0000-4000-8000-000000000005'::uuid, 'miguel.aquino@example.com','Miguel Aquino','seller'),
    ('a1000000-0000-4000-8000-000000000006'::uuid, 'qa.buyer@example.com',     'QA Buyer',     'buyer')
),
inserted as (
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token
  )
  select
    '00000000-0000-0000-0000-000000000000', d.id, 'authenticated', 'authenticated', d.email,
    extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('display_name', d.display_name, 'role', d.role),
    now(), now(), '', '', '', '', '', '', '', ''
  from demo_users d
  returning id, email
)
insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select i.id::text, i.id,
       jsonb_build_object('sub', i.id::text, 'email', i.email, 'email_verified', true),
       'email', now(), now(), now()
from inserted i;

update public.profiles
set interests = array['Textiles', 'Homeware']
where id = 'a1000000-0000-4000-8000-000000000001';

-- ---------------------------------------------------------------------------
-- Stores (QR tokens are created by trigger)
-- ---------------------------------------------------------------------------
insert into public.stores (
  id, owner_id, name, description, category, specialty, province, city, location,
  verification_status, image_url, maker_story_title, maker_story, tags
) values
  ('b1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000002',
   'Habi at Kultura', 'Sharing Ilocano weaving traditions with a new generation.',
   'Textiles', 'Handwoven textiles', 'Metro Manila', 'Makati',
   'SRID=4326;POINT(121.0180 14.5546)'::extensions.geography,  -- Legazpi Village, Makati
   'verified',
   'https://images.unsplash.com/photo-1658046351245-ff632705b7cf?auto=format&fit=crop&w=900&q=82',
   'Aling Nena’s Inabel',
   'Woven in Ilocos on a traditional wooden loom, carrying a craft taught through four generations.',
   array['Textiles', 'Heritage', 'Woman-led', 'Small batches']),
  ('b1000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000003',
   'Likha Clay Studio', 'Everyday stoneware and burnay-inspired pieces shaped by hand.',
   'Pottery', 'Handmade pottery', 'Metro Manila', 'Makati',
   'SRID=4326;POINT(121.0300 14.5649)'::extensions.geography,  -- Poblacion, Makati
   'verified',
   'https://images.unsplash.com/photo-1711024068760-36c4128d7402?auto=format&fit=crop&w=900&q=82',
   'Clay from Vigan',
   'Bea throws every piece on a kick wheel and fires it with a natural ash glaze.',
   array['Pottery', 'Homeware', 'Workshops']),
  ('b1000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000004',
   'Tahanan Crafts', 'Baskets and homeware woven by family workshops in Samar.',
   'Homeware', 'Baskets & homeware', 'Metro Manila', 'Pasig',
   'SRID=4326;POINT(121.0583 14.5717)'::extensions.geography,  -- Kapitolyo, Pasig
   'verified',
   'https://images.unsplash.com/photo-1601330862030-1e08c703ac04?auto=format&fit=crop&w=900&q=82',
   'Woven in Basey',
   'Rattan and nito gathered responsibly and woven by three generations of one family.',
   array['Homeware', 'Natural fibers', 'Baskets']),
  ('b1000000-0000-4000-8000-000000000004', 'a1000000-0000-4000-8000-000000000005',
   'Amihan Studio', 'Sculptural pieces in bamboo, buri and natural dye.',
   'Homeware', 'Woven wall art', 'Metro Manila', 'Quezon City',
   'SRID=4326;POINT(121.0611 14.6458)'::extensions.geography,  -- Teachers Village, Quezon City
   'pending',
   'https://images.unsplash.com/photo-1743485754062-b6ad79fd3278?auto=format&fit=crop&w=900&q=82',
   'A new salakot',
   'Miguel reworks the traditional salakot into wall pieces finished with hand-dyed clay.',
   array['Natural fibers', 'Homeware', 'Woodcraft']);

-- ---------------------------------------------------------------------------
-- Products (from the prototype)
-- ---------------------------------------------------------------------------
insert into public.products (id, store_id, name, price, stock, material, origin, story, lead_time, image_url, category) values
  ('c1000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000001',
   'Inabel Table Runner', 1280, 2, '100% locally grown cotton', 'Bangar, La Union',
   'Woven on a traditional wooden loom by Aling Nena and her daughters, this runner carries the binakul pattern—an optical weave believed to ward off wandering spirits.',
   'Ready for pickup in 2 days',
   'https://images.unsplash.com/photo-1658046351245-ff632705b7cf?auto=format&fit=crop&w=900&q=82', 'Textiles'),
  ('c1000000-0000-4000-8000-000000000002', 'b1000000-0000-4000-8000-000000000002',
   'Burnay Breakfast Set', 890, 5, 'High-fired local clay', 'Vigan, Ilocos Sur',
   'A warm, everyday set shaped by hand from Vigan clay. Its natural ash glaze makes every cup and plate subtly different.',
   'Ready for pickup tomorrow',
   'https://images.unsplash.com/photo-1711024068760-36c4128d7402?auto=format&fit=crop&w=900&q=82', 'Pottery'),
  ('c1000000-0000-4000-8000-000000000003', 'b1000000-0000-4000-8000-000000000003',
   'Rattan Market Basket', 1450, 2, 'Wild rattan and nito vine', 'Basey, Samar',
   'A sturdy market companion woven by a small family workshop using rattan gathered responsibly from nearby forests.',
   'Made to order in 5–7 days',
   'https://images.unsplash.com/photo-1601330862030-1e08c703ac04?auto=format&fit=crop&w=900&q=82', 'Homeware'),
  ('c1000000-0000-4000-8000-000000000004', 'b1000000-0000-4000-8000-000000000004',
   'Salakot Wall Piece', 980, 4, 'Bamboo, buri, and natural dye', 'San Fernando, Pampanga',
   'A sculptural take on the traditional salakot, woven in natural fibers and finished with a hand-dyed clay border.',
   'Ready for pickup in 3 days',
   'https://images.unsplash.com/photo-1743485754062-b6ad79fd3278?auto=format&fit=crop&w=900&q=82', 'Homeware');

-- ---------------------------------------------------------------------------
-- Events (upcoming relative to the seed date, Manila time)
-- ---------------------------------------------------------------------------
insert into public.events (id, store_id, title, type, starts_at, location, capacity, image_url) values
  ('d1000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000001',
   'T’nalak: A Living Weave', 'Live demonstration',
   (date_trunc('day', timezone('Asia/Manila', now())) + interval '12 days 14 hours') at time zone 'Asia/Manila',
   'Habi at Kultura, Makati', 8,
   'https://images.unsplash.com/photo-1658046351245-ff632705b7cf?auto=format&fit=crop&w=900&q=82'),
  ('d1000000-0000-4000-8000-000000000002', 'b1000000-0000-4000-8000-000000000002',
   'Shape Your Own Burnay', 'Hands-on workshop',
   (date_trunc('day', timezone('Asia/Manila', now())) + interval '19 days 14 hours') at time zone 'Asia/Manila',
   'Likha Clay Studio, Poblacion', 12,
   'https://images.unsplash.com/photo-1649960861744-6558ba6f752d?auto=format&fit=crop&w=900&q=82'),
  ('d1000000-0000-4000-8000-000000000003', null,
   'Local Makers Weekend', 'Craft fair',
   (date_trunc('day', timezone('Asia/Manila', now())) + interval '26 days 10 hours') at time zone 'Asia/Manila',
   'Ayala Triangle Gardens, Makati', 40,
   'https://images.unsplash.com/photo-1684853918829-b36d6b1e32e7?auto=format&fit=crop&w=900&q=82');

-- ---------------------------------------------------------------------------
-- Rewards: three platform-wide (from the prototype) + two Habi at Kultura
-- ---------------------------------------------------------------------------
insert into public.rewards (id, store_id, title, cost_points, note) values
  ('e1000000-0000-4000-8000-000000000001', null, '₱100 off any craft', 500, 'At participating stores'),
  ('e1000000-0000-4000-8000-000000000002', null, 'Free workshop seat', 800, 'Selected community classes'),
  ('e1000000-0000-4000-8000-000000000003', null, 'Artisan gift wrap', 1200, 'Handmade paper and twine'),
  ('e1000000-0000-4000-8000-000000000004', 'b1000000-0000-4000-8000-000000000001', 'Free weaving demo seat', 400, 'At Habi at Kultura'),
  ('e1000000-0000-4000-8000-000000000005', 'b1000000-0000-4000-8000-000000000001', '10% off Inabel pieces', 600, 'At Habi at Kultura');

-- ---------------------------------------------------------------------------
-- History so the passport and seller dashboard are not empty.
-- Mara ends at 1,250 points like the prototype:
--   opening 1,090 + 4 stamps × 140 − 400 redemption = 1,250
-- No stamps are dated "today", so live scans work on day one.
-- ---------------------------------------------------------------------------
insert into public.points_ledger (user_id, delta, reason, created_at) values
  ('a1000000-0000-4000-8000-000000000001', 1090, 'adjustment', now() - interval '30 days');

with visits (id, user_id, store_id, days_ago) as (
  values
    ('f1000000-0000-4000-8000-000000000001'::uuid, 'a1000000-0000-4000-8000-000000000001'::uuid, 'b1000000-0000-4000-8000-000000000001'::uuid, 2),
    ('f1000000-0000-4000-8000-000000000002'::uuid, 'a1000000-0000-4000-8000-000000000001'::uuid, 'b1000000-0000-4000-8000-000000000002'::uuid, 9),
    ('f1000000-0000-4000-8000-000000000003'::uuid, 'a1000000-0000-4000-8000-000000000001'::uuid, 'b1000000-0000-4000-8000-000000000003'::uuid, 6),
    ('f1000000-0000-4000-8000-000000000004'::uuid, 'a1000000-0000-4000-8000-000000000001'::uuid, 'b1000000-0000-4000-8000-000000000004'::uuid, 20),
    ('f1000000-0000-4000-8000-000000000005'::uuid, 'a1000000-0000-4000-8000-000000000003'::uuid, 'b1000000-0000-4000-8000-000000000001'::uuid, 1),
    ('f1000000-0000-4000-8000-000000000006'::uuid, 'a1000000-0000-4000-8000-000000000004'::uuid, 'b1000000-0000-4000-8000-000000000001'::uuid, 4),
    ('f1000000-0000-4000-8000-000000000007'::uuid, 'a1000000-0000-4000-8000-000000000005'::uuid, 'b1000000-0000-4000-8000-000000000001'::uuid, 9)
),
new_stamps as (
  insert into public.stamps (id, user_id, store_id, points_awarded, stamp_date, created_at)
  select v.id, v.user_id, v.store_id, 140,
         (timezone('Asia/Manila', now() - make_interval(days => v.days_ago)))::date,
         now() - make_interval(days => v.days_ago)
  from visits v
  returning id, user_id, store_id, created_at
)
insert into public.points_ledger (user_id, delta, reason, store_id, stamp_id, created_at)
select s.user_id, 140, 'stamp', s.store_id, s.id, s.created_at from new_stamps s;

-- Mara redeemed a Habi reward this week.
with r as (
  insert into public.redemptions (id, user_id, reward_id, cost_points, created_at)
  values ('f2000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001',
          'e1000000-0000-4000-8000-000000000004', 400, now() - interval '2 days')
  returning id, user_id, cost_points, created_at
)
insert into public.points_ledger (user_id, delta, reason, store_id, redemption_id, created_at)
select r.user_id, -r.cost_points, 'redemption', 'b1000000-0000-4000-8000-000000000001', r.id, r.created_at from r;

-- ---------------------------------------------------------------------------
-- Reviews (ratings are computed by trigger)
-- ---------------------------------------------------------------------------
insert into public.reviews (user_id, store_id, product_id, rating, body, created_at) values
  ('a1000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-000000000001',
   5, 'Beautiful weave. Aling Nena explained the binakul pattern while we watched.', now() - interval '2 days'),
  ('a1000000-0000-4000-8000-000000000003', 'b1000000-0000-4000-8000-000000000001', null,
   5, 'Warm welcome and the loom demo was the highlight of my Saturday.', now() - interval '1 day'),
  ('a1000000-0000-4000-8000-000000000004', 'b1000000-0000-4000-8000-000000000001', null,
   5, 'Every piece has a story card. Easy to find from the Legazpi market.', now() - interval '4 days'),
  ('a1000000-0000-4000-8000-000000000005', 'b1000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-000000000001',
   4, 'Lovely runner, a little pricier than expected but worth it.', now() - interval '9 days'),
  ('a1000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000002', 'c1000000-0000-4000-8000-000000000002',
   5, 'The ash glaze looks even better in person. Bea packed it carefully.', now() - interval '9 days'),
  ('a1000000-0000-4000-8000-000000000005', 'b1000000-0000-4000-8000-000000000002', null,
   4, 'Small studio, lots to see. Booked the workshop for next month.', now() - interval '12 days'),
  ('a1000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000003', null,
   5, 'Sturdy baskets and the family behind them are so kind.', now() - interval '6 days');

-- ---------------------------------------------------------------------------
-- Conversations (from the prototype chat)
-- ---------------------------------------------------------------------------
insert into public.conversations (id, buyer_id, store_id) values
  ('f3000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000001'),
  ('f3000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000002');

insert into public.messages (conversation_id, sender_id, body, created_at, read_at) values
  ('f3000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000002',
   'Kumusta! How can we help with your craft search?', now() - interval '50 minutes', now() - interval '45 minutes'),
  ('f3000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001',
   'Hi! Is the blue Inabel table runner still available?', now() - interval '40 minutes', now() - interval '35 minutes'),
  ('f3000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000002',
   'Yes, we can reserve it until Saturday. Each piece is woven by Aling Nena in Ilocos.', now() - interval '30 minutes', null),
  ('f3000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000003',
   'Your workshop booking is confirmed.', now() - interval '1 day', null);

-- ---------------------------------------------------------------------------
-- Mara's plan and RSVP
-- ---------------------------------------------------------------------------
insert into public.itineraries (id, user_id, title, trip_date, start_time) values
  ('f4000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'Saturday craft trail',
   -- next Saturday in Manila
   (timezone('Asia/Manila', now()))::date + ((6 - extract(isodow from timezone('Asia/Manila', now()))::int + 7) % 7),
   '10:00');

insert into public.itinerary_stops (itinerary_id, store_id, position) values
  ('f4000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000001', 0),
  ('f4000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000002', 1);

insert into public.event_rsvps (event_id, user_id) values
  ('d1000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001');

-- Seed: one event within the coming week so Notifications has a real entry
-- (relative to when this runs, Manila time).
insert into public.events (id, store_id, title, type, starts_at, location, capacity, image_url)
values (
  'd1000000-0000-4000-8000-000000000004',
  'b1000000-0000-4000-8000-000000000001',
  'Inabel Open Studio',
  'Live demonstration',
  (date_trunc('day', timezone('Asia/Manila', now())) + interval '4 days 15 hours') at time zone 'Asia/Manila',
  'Habi at Kultura, Makati',
  10,
  'https://images.unsplash.com/photo-1658046351245-ff632705b7cf?auto=format&fit=crop&w=900&q=82'
)
on conflict (id) do nothing;

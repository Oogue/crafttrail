-- Messaging, events, itineraries and reservations.

-- One conversation per buyer per store. Participants: buyer_id and the
-- store's owner.
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  store_id uuid not null references public.stores (id) on delete cascade,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (buyer_id, store_id)
);
alter table public.conversations enable row level security;
create index conversations_store_id_idx on public.conversations (store_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  -- Set by the recipient when they open the chat.
  read_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.messages enable row level security;
create index messages_conversation_id_created_at_idx on public.messages (conversation_id, created_at);
create index messages_sender_id_idx on public.messages (sender_id);

-- Realtime: clients subscribe to new messages (RLS still applies).
alter publication supabase_realtime add table public.messages;

-- store_id null = community event not run by a single store.
create table public.events (
  id uuid primary key default gen_random_uuid(),
  store_id uuid references public.stores (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  type text not null check (type in ('Live demonstration', 'Hands-on workshop', 'Craft fair')),
  starts_at timestamptz not null,
  location text not null check (char_length(location) between 1 and 160),
  capacity integer not null check (capacity > 0),
  -- Maintained by the event_rsvps triggers.
  rsvp_count integer not null default 0 check (rsvp_count >= 0),
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (rsvp_count <= capacity)
);
alter table public.events enable row level security;
create index events_starts_at_idx on public.events (starts_at);
create index events_store_id_idx on public.events (store_id);

create table public.event_rsvps (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
alter table public.event_rsvps enable row level security;
create index event_rsvps_user_id_idx on public.event_rsvps (user_id);

create table public.itineraries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null default 'Saturday craft trail' check (char_length(title) between 1 and 80),
  trip_date date,
  start_time time not null default '10:00',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.itineraries enable row level security;
create index itineraries_user_id_idx on public.itineraries (user_id);

create table public.itinerary_stops (
  id uuid primary key default gen_random_uuid(),
  itinerary_id uuid not null references public.itineraries (id) on delete cascade,
  store_id uuid not null references public.stores (id) on delete cascade,
  position integer not null check (position >= 0),
  created_at timestamptz not null default now(),
  unique (itinerary_id, store_id)
);
alter table public.itinerary_stops enable row level security;
create index itinerary_stops_store_id_idx on public.itinerary_stops (store_id);

-- "Reserve this piece". Does not change stock (Reserve feature is frozen).
create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  quantity integer not null check (quantity between 1 and 99),
  status text not null default 'reserved' check (status in ('reserved', 'cancelled', 'picked_up')),
  created_at timestamptz not null default now()
);
alter table public.reservations enable row level security;
create index reservations_user_id_idx on public.reservations (user_id);
create index reservations_product_id_idx on public.reservations (product_id);

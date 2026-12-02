-- Core catalogue: profiles, stores, products, reviews, favorites.
-- RLS is enabled in the same statement batch that creates each table so a
-- table is never exposed without it. Policies live in a later migration.

create type public.user_role as enum ('buyer', 'seller');
create type public.verification_status as enum ('not_submitted', 'pending', 'verified');

-- One row per auth user, created by the on_auth_user_created trigger.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  role public.user_role not null default 'buyer',
  -- Maintained only by the points_ledger trigger.
  points_balance integer not null default 0 check (points_balance >= 0),
  interests text[] not null default '{}',
  avatar_url text,
  -- Set by hand (SQL / dashboard). Used to approve store verification.
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  -- A seller owns exactly one store.
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  -- Filter key used by chips and search (e.g. Textiles, Pottery, Homeware).
  category text not null check (char_length(category) between 1 and 40),
  -- Display label shown on store cards (e.g. "Handwoven textiles").
  specialty text not null default '' check (char_length(specialty) <= 80),
  province text not null default '',
  city text not null default '',
  location extensions.geography(point, 4326) not null,
  -- rating / review_count are maintained by the reviews trigger.
  rating numeric(2, 1) not null default 0,
  review_count integer not null default 0,
  verification_status public.verification_status not null default 'not_submitted',
  verification_maker_name text,
  verification_made_in text,
  verification_photo_url text,
  verification_submitted_at timestamptz,
  image_url text,
  -- "Meet the maker" card shown after a passport stamp.
  maker_story_title text,
  maker_story text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.stores enable row level security;
create index stores_location_idx on public.stores using gist (location);
create index stores_category_idx on public.stores (category);
create index stores_tags_idx on public.stores using gin (tags);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  -- Whole pesos.
  price integer not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  material text not null default '',
  origin text not null default '',
  story text not null default '' check (char_length(story) <= 2000),
  lead_time text not null default '',
  image_url text,
  category text not null check (char_length(category) between 1 and 40),
  rating numeric(2, 1) not null default 0,
  review_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Lets reviews reference (product_id, store_id) so a product review always
  -- points at the product's own store.
  unique (id, store_id)
);
alter table public.products enable row level security;
create index products_store_id_idx on public.products (store_id);
create index products_category_price_idx on public.products (category, price);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  store_id uuid not null references public.stores (id) on delete cascade,
  -- Null for a store review, set for a product review.
  product_id uuid,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 10 and 300),
  photo_url text,
  created_at timestamptz not null default now(),
  foreign key (product_id, store_id) references public.products (id, store_id) on delete cascade
);
alter table public.reviews enable row level security;
create index reviews_user_id_idx on public.reviews (user_id);
create index reviews_store_id_created_at_idx on public.reviews (store_id, created_at desc);
create index reviews_product_id_store_id_idx on public.reviews (product_id, store_id);

create table public.favorites (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
alter table public.favorites enable row level security;
create index favorites_product_id_idx on public.favorites (product_id);

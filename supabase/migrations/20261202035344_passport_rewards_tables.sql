-- Passport stamps, the points ledger, store QR tokens, rewards, redemptions.
-- Clients can only read these. Writes happen in security-definer functions
-- (claim_stamp_for_user, redeem_reward) defined in a later migration.

create table public.stamps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  store_id uuid not null references public.stores (id) on delete cascade,
  points_awarded integer not null check (points_awarded >= 0),
  -- Calendar day in Manila time; the unique constraint below is the
  -- database-level "one stamp per user per store per day" rule.
  stamp_date date not null default (timezone('Asia/Manila', now()))::date,
  created_at timestamptz not null default now(),
  constraint stamps_one_per_store_per_day unique (user_id, store_id, stamp_date)
);
alter table public.stamps enable row level security;
create index stamps_store_id_created_at_idx on public.stamps (store_id, created_at);

-- Secret printed on a store's QR code. Readable only by the store owner.
create table public.store_qr_tokens (
  store_id uuid primary key references public.stores (id) on delete cascade,
  token text not null unique
    default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);
alter table public.store_qr_tokens enable row level security;

-- store_id null = platform-wide reward; set = a store's own reward.
create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  store_id uuid references public.stores (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  cost_points integer not null check (cost_points > 0),
  note text not null default '' check (char_length(note) <= 200),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.rewards enable row level security;
create index rewards_store_id_idx on public.rewards (store_id);

create table public.redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  reward_id uuid not null references public.rewards (id) on delete restrict,
  -- Snapshot of the price at redemption time.
  cost_points integer not null check (cost_points > 0),
  created_at timestamptz not null default now()
);
alter table public.redemptions enable row level security;
create index redemptions_user_id_idx on public.redemptions (user_id);
create index redemptions_reward_id_created_at_idx on public.redemptions (reward_id, created_at);

-- Append-only. profiles.points_balance is the running sum, kept by trigger.
create table public.points_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  delta integer not null check (delta <> 0),
  reason text not null check (reason in ('stamp', 'redemption', 'adjustment')),
  store_id uuid references public.stores (id) on delete set null,
  stamp_id uuid unique references public.stamps (id) on delete set null,
  redemption_id uuid unique references public.redemptions (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.points_ledger enable row level security;
create index points_ledger_user_id_created_at_idx on public.points_ledger (user_id, created_at desc);
create index points_ledger_store_id_idx on public.points_ledger (store_id);

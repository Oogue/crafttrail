-- "Gifts" in Explore is a real flag on products (set by sellers in the
-- product form, Batch 4D).
alter table public.products
  add column is_gift boolean not null default false;

create index products_is_gift_idx on public.products (is_gift) where is_gift;

-- Sellers may set it on their own products (RLS policies already limit rows).
grant insert (is_gift) on public.products to authenticated;
grant update (is_gift) on public.products to authenticated;

-- Seed: pieces that make good gifts.
update public.products set is_gift = true
where id in (
  'c1000000-0000-4000-8000-000000000001', -- Inabel Table Runner
  'c1000000-0000-4000-8000-000000000002', -- Burnay Breakfast Set
  'c1000000-0000-4000-8000-000000000004'  -- Salakot Wall Piece
);

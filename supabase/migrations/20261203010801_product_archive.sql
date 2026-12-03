-- Products are never hard-deleted: "remove" archives them. Archived products
-- are hidden from buyers (owners still see them); reviews and favorites stay.
alter table public.products add column archived_at timestamptz;

alter policy "products: anyone can read" on public.products
  using (
    archived_at is null
    or store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid()))
  );

revoke delete on public.products from authenticated;
grant update (archived_at) on public.products to authenticated;

-- Search ignores archived products (price filter, text match, cheapest piece).
create or replace function public.search_stores(
  p_lat double precision default null,
  p_lng double precision default null,
  p_query text default null,
  p_category text default null,
  p_max_km double precision default null,
  p_max_price integer default null,
  p_verified_only boolean default false
)
returns table (
  id uuid,
  name text,
  category text,
  specialty text,
  city text,
  province text,
  description text,
  image_url text,
  rating numeric,
  review_count integer,
  verification_status public.verification_status,
  tags text[],
  lat double precision,
  lng double precision,
  distance_km double precision,
  min_price integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  with origin as (
    select case
      when p_lat is null or p_lng is null then null
      else extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography
    end as g
  ),
  q as (
    select nullif(regexp_replace(btrim(coalesce(p_query, '')), '([%_\\])', '\\\1', 'g'), '') as text
  )
  select
    s.id, s.name, s.category, s.specialty, s.city, s.province, s.description,
    s.image_url, s.rating, s.review_count, s.verification_status, s.tags,
    extensions.st_y(s.location::extensions.geometry) as lat,
    extensions.st_x(s.location::extensions.geometry) as lng,
    case when o.g is null then null
         else round((extensions.st_distance(s.location, o.g) / 1000)::numeric, 1)::double precision
    end as distance_km,
    (select min(p.price) from public.products p
      where p.store_id = s.id and p.archived_at is null) as min_price
  from public.stores s
  cross join origin o
  cross join q
  where (p_category is null or s.category = p_category)
    and (not coalesce(p_verified_only, false) or s.verification_status = 'verified')
    and (p_max_km is null or o.g is null
         or extensions.st_dwithin(s.location, o.g, p_max_km * 1000))
    and (p_max_price is null or exists (
          select 1 from public.products p
          where p.store_id = s.id and p.archived_at is null and p.price <= p_max_price))
    and (q.text is null
         or s.name ilike '%' || q.text || '%'
         or s.specialty ilike '%' || q.text || '%'
         or s.category ilike '%' || q.text || '%'
         or s.city ilike '%' || q.text || '%'
         or exists (select 1 from unnest(s.tags) t where t ilike '%' || q.text || '%')
         or exists (select 1 from public.products p
                    where p.store_id = s.id and p.archived_at is null
                      and p.name ilike '%' || q.text || '%'))
  order by distance_km nulls last, s.name;
$$;

-- Archived products cannot be reserved.
create or replace function private.reservations_check_stock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product public.products;
begin
  select * into v_product from public.products where id = new.product_id;
  if not found or v_product.archived_at is not null then
    raise exception 'product not available' using errcode = 'P0002';
  end if;
  if new.quantity > v_product.stock then
    raise exception 'only % left', v_product.stock using errcode = '23514';
  end if;
  return new;
end;
$$;

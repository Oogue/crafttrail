-- Server-side store search for the Map and Search screens, plus Realtime on
-- products so stock changes reach open product pages.

-- search_stores: every filter is optional (null = not applied).
--   p_lat/p_lng   user position, for distance and the radius filter
--   p_query       text in store name, specialty, category, city, tags, or the
--                 name of any of its products
--   p_category    stores.category (e.g. Textiles)
--   p_max_km      only stores within this many km of the user
--   p_max_price   only stores with at least one product priced <= this
--   p_verified_only
-- SECURITY INVOKER: it only reads public tables, so RLS applies as usual.
create function public.search_stores(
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
    -- Escape LIKE wildcards in user input.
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
    (select min(p.price) from public.products p where p.store_id = s.id) as min_price
  from public.stores s
  cross join origin o
  cross join q
  where (p_category is null or s.category = p_category)
    and (not coalesce(p_verified_only, false) or s.verification_status = 'verified')
    and (p_max_km is null or o.g is null
         or extensions.st_dwithin(s.location, o.g, p_max_km * 1000))
    and (p_max_price is null or exists (
          select 1 from public.products p where p.store_id = s.id and p.price <= p_max_price))
    and (q.text is null
         or s.name ilike '%' || q.text || '%'
         or s.specialty ilike '%' || q.text || '%'
         or s.category ilike '%' || q.text || '%'
         or s.city ilike '%' || q.text || '%'
         or exists (select 1 from unnest(s.tags) t where t ilike '%' || q.text || '%')
         or exists (select 1 from public.products p
                    where p.store_id = s.id and p.name ilike '%' || q.text || '%'))
  order by distance_km nulls last, s.name;
$$;

revoke all on function public.search_stores(double precision, double precision, text, text, double precision, integer, boolean) from public, anon;
grant execute on function public.search_stores(double precision, double precision, text, text, double precision, integer, boolean) to authenticated;

-- Realtime: product pages subscribe to their row (public read; RLS applies).
alter publication supabase_realtime add table public.products;

-- Seller dashboard numbers for the signed-in seller's own store (no store
-- parameter: a seller can only ever see their own). Week = last 7 days.
--   scans           stamps at the store this week
--   visitors        distinct users who stamped this week
--   scans_prev_week stamps in the 7 days before (for the % change)
--   daily_scans     stamps per Manila day, oldest first (7 values)
--   points_redeemed points spent on this store's own rewards this week
--   new_reviews     reviews of the store (or its products) this week
--   unread_messages buyer messages to the store with no read time
--   low_stock_*     the active product with the lowest stock, if <= 3
create function public.seller_dashboard_stats()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with store as (
    select id from public.stores where owner_id = (select auth.uid())
  ),
  days as (
    select (timezone('Asia/Manila', now())::date - g) as day
    from generate_series(6, 0, -1) g
  ),
  low as (
    select p.id, p.name, p.stock from public.products p
    where p.store_id = (select id from store) and p.archived_at is null and p.stock <= 3
    order by p.stock, p.name
    limit 1
  )
  select case when (select id from store) is null then null else jsonb_build_object(
    'scans', (select count(*) from public.stamps s
              where s.store_id = (select id from store) and s.created_at >= now() - interval '7 days'),
    'visitors', (select count(distinct s.user_id) from public.stamps s
                 where s.store_id = (select id from store) and s.created_at >= now() - interval '7 days'),
    'scans_prev_week', (select count(*) from public.stamps s
                        where s.store_id = (select id from store)
                          and s.created_at >= now() - interval '14 days'
                          and s.created_at < now() - interval '7 days'),
    'daily_scans', (select jsonb_agg(jsonb_build_object(
                       'day', d.day,
                       'scans', (select count(*) from public.stamps s
                                 where s.store_id = (select id from store)
                                   and timezone('Asia/Manila', s.created_at)::date = d.day))
                     order by d.day) from days d),
    'points_redeemed', (select coalesce(sum(r.cost_points), 0) from public.redemptions r
                        join public.rewards w on w.id = r.reward_id
                        where w.store_id = (select id from store)
                          and r.created_at >= now() - interval '7 days'),
    'new_reviews', (select count(*) from public.reviews v
                    where v.store_id = (select id from store) and v.created_at >= now() - interval '7 days'),
    'unread_messages', (select count(*) from public.messages m
                        join public.conversations c on c.id = m.conversation_id
                        where c.store_id = (select id from store)
                          and m.sender_id <> (select auth.uid()) and m.read_at is null),
    'low_stock_product_id', (select id from low),
    'low_stock_name', (select name from low),
    'low_stock', (select stock from low)
  ) end;
$$;
revoke all on function public.seller_dashboard_stats() from public, anon;
grant execute on function public.seller_dashboard_stats() to authenticated;

-- Live dashboard: new stamps at the store (sellers can read those; RLS).
alter publication supabase_realtime add table public.stamps;

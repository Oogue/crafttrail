-- One source for passport numbers shown on Passport, Profile and Rewards.
-- "Stamps" = distinct stores stamped (the collection), out of all stores.
-- Levels: 0 New Explorer, 1-3 Trail Starter, 4-7 Habì Explorer,
--         8+ Craft Trailblazer.
create function public.passport_summary()
returns table (
  points_balance integer,
  stores_stamped integer,
  stores_total integer,
  visits integer,
  new_stores_this_month integer,
  level text
)
language sql
stable
security invoker
set search_path = ''
as $$
  with me as (
    select p.id, p.points_balance from public.profiles p where p.id = (select auth.uid())
  ),
  mine as (
    select s.store_id, min(s.created_at) as first_at, count(*) as n
    from public.stamps s join me on s.user_id = me.id
    group by s.store_id
  ),
  counts as (
    select
      (select count(*) from mine)::integer as stamped,
      (select coalesce(sum(n), 0) from mine)::integer as visits,
      (select count(*) from mine
        where first_at >= (date_trunc('month', timezone('Asia/Manila', now())) at time zone 'Asia/Manila')
      )::integer as new_this_month
  )
  select
    me.points_balance,
    c.stamped,
    (select count(*) from public.stores)::integer,
    c.visits,
    c.new_this_month,
    case
      when c.stamped >= 8 then 'Craft Trailblazer'
      when c.stamped >= 4 then 'Habì Explorer'
      when c.stamped >= 1 then 'Trail Starter'
      else 'New Explorer'
    end
  from me cross join counts c;
$$;

revoke all on function public.passport_summary() from public, anon;
grant execute on function public.passport_summary() to authenticated;

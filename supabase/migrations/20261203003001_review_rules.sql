-- Review rules (Batch 4B):
-- * one review per user per store, and one per user per product
-- * only visitors may review: a passport stamp at that store is required
-- * verified_visit marks reviews from stampers (server-set)
-- * a review photo must live in the reviewer's own storage folder

create unique index reviews_one_per_user_store
  on public.reviews (user_id, store_id) where product_id is null;
create unique index reviews_one_per_user_product
  on public.reviews (user_id, product_id) where product_id is not null;

alter table public.reviews
  add column verified_visit boolean not null default false;

-- Seed fix: Miguel reviewed Likha Clay Studio without a stamp there. Record
-- his visit (a day before that review) so every seeded review is a visit.
with s as (
  insert into public.stamps (user_id, store_id, points_awarded, stamp_date, created_at)
  values ('a1000000-0000-4000-8000-000000000005', 'b1000000-0000-4000-8000-000000000002', 140,
          (timezone('Asia/Manila', now() - interval '13 days'))::date, now() - interval '13 days')
  on conflict on constraint stamps_one_per_store_per_day do nothing
  returning id, user_id, store_id, created_at
)
insert into public.points_ledger (user_id, delta, reason, store_id, stamp_id, created_at)
select user_id, 140, 'stamp', store_id, id, created_at from s;

update public.reviews r
set verified_visit = exists (
  select 1 from public.stamps st where st.user_id = r.user_id and st.store_id = r.store_id
);

create function private.reviews_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.verified_visit := exists (
    select 1 from public.stamps st
    where st.user_id = new.user_id and st.store_id = new.store_id
  );
  if new.photo_url is not null
     and new.photo_url not like '%/storage/v1/object/public/review-photos/' || new.user_id::text || '/%' then
    raise exception 'review photo must be uploaded by the reviewer' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function private.reviews_before_write() from public, anon, authenticated;

create trigger reviews_before_write before insert or update on public.reviews
  for each row execute function private.reviews_before_write();

-- Only visitors may write a review.
alter policy "reviews: author inserts" on public.reviews
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.stamps st
      where st.user_id = (select auth.uid()) and st.store_id = reviews.store_id
    )
  );

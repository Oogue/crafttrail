-- Verification submissions: what a seller sends for review. Only the store's
-- owner can read them; they are written only by submit_store_verification.
-- Approve/reject with scripts/approve-store.sql (SQL editor, no admin UI).
create table public.store_verifications (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  submitted_by uuid not null references public.profiles (id) on delete cascade,
  maker_name text not null check (char_length(maker_name) between 1 and 120),
  made_in text not null check (char_length(made_in) between 1 and 120),
  -- Path inside the private verification-photos bucket.
  workshop_photo_path text not null check (char_length(workshop_photo_path) <= 300),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
alter table public.store_verifications enable row level security;
create index store_verifications_store_id_created_at_idx on public.store_verifications (store_id, created_at desc);
create index store_verifications_submitted_by_idx on public.store_verifications (submitted_by);

revoke all on public.store_verifications from anon, authenticated;
grant select on public.store_verifications to authenticated;

create policy "store_verifications: store owner reads" on public.store_verifications
  for select to authenticated
  using (store_id in (select s.id from public.stores s where s.owner_id = (select auth.uid())));

-- Private bucket for workshop photos: owner folder only, never public.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('verification-photos', 'verification-photos', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "verification-photos: owners read own folder" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'verification-photos'
    and (storage.foldername(name))[1] in (
      select s.id::text from public.stores s where s.owner_id = (select auth.uid())
    )
  );

create policy "verification-photos: owners upload to own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'verification-photos'
    and (storage.foldername(name))[1] in (
      select s.id::text from public.stores s where s.owner_id = (select auth.uid())
    )
  );

-- Submit: record the answers and set the store to pending. Allowed when the
-- store is not yet verified and has no pending submission.
create or replace function private.submit_store_verification(p_maker_name text, p_made_in text, p_photo_url text)
returns public.verification_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_store public.stores;
begin
  if (select auth.uid()) is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if coalesce(trim(p_maker_name), '') = '' or coalesce(trim(p_made_in), '') = ''
     or coalesce(trim(p_photo_url), '') = '' then
    raise exception 'maker name, place and workshop photo are required' using errcode = '22023';
  end if;

  select * into v_store from public.stores where owner_id = (select auth.uid()) for update;
  if not found then
    raise exception 'no store' using errcode = 'P0002';
  end if;
  if v_store.verification_status <> 'not_submitted' then
    raise exception 'store is already % ', v_store.verification_status using errcode = 'P0001';
  end if;
  -- The photo must be in this store's folder.
  if p_photo_url not like v_store.id::text || '/%' then
    raise exception 'workshop photo must be uploaded for this store' using errcode = '42501';
  end if;

  insert into public.store_verifications (store_id, submitted_by, maker_name, made_in, workshop_photo_path)
  values (v_store.id, (select auth.uid()), left(trim(p_maker_name), 120), left(trim(p_made_in), 120), p_photo_url);

  update public.stores set verification_status = 'pending', verification_submitted_at = now()
  where id = v_store.id;
  return 'pending';
end;
$$;

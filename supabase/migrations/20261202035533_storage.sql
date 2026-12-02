-- Storage bucket for store and product images.
--
-- Public bucket: images are served by public URL (no read policy needed, and
-- none is granted to anon, so the bucket cannot be listed).
-- Writes: only into a folder named after a store the user owns:
--   store-media/<store_id>/<file>

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'store-media',
  'store-media',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do nothing;

-- Owners can see their own folder (needed by the Storage API for
-- update/overwrite and for listing their uploads).
create policy "store-media: owners read own folder" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'store-media'
    and (storage.foldername(name))[1] in (
      select s.id::text from public.stores s where s.owner_id = (select auth.uid())
    )
  );

create policy "store-media: owners upload to own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'store-media'
    and (storage.foldername(name))[1] in (
      select s.id::text from public.stores s where s.owner_id = (select auth.uid())
    )
  );

create policy "store-media: owners update own folder" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'store-media'
    and (storage.foldername(name))[1] in (
      select s.id::text from public.stores s where s.owner_id = (select auth.uid())
    )
  )
  with check (
    bucket_id = 'store-media'
    and (storage.foldername(name))[1] in (
      select s.id::text from public.stores s where s.owner_id = (select auth.uid())
    )
  );

create policy "store-media: owners delete own folder" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'store-media'
    and (storage.foldername(name))[1] in (
      select s.id::text from public.stores s where s.owner_id = (select auth.uid())
    )
  );

-- The verification details now live in public.store_verifications
-- (20261203010803). These stores columns have had no readers or writers
-- since then; confirmed no function, view, policy, grant or data uses them.
alter table public.stores
  drop column verification_maker_name,
  drop column verification_made_in,
  drop column verification_photo_url;

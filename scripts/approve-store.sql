-- Approve or reject a store's maker verification.
-- Run in the Supabase dashboard: SQL Editor > New query > paste > edit the
-- three settings below > Run. There is no in-app admin screen.
--
-- approve: the store becomes "Verified" and its pending submission "approved".
-- reject:  the store goes back to "Not submitted" (the seller can submit
--          again) and the submission is marked "rejected" with your note,
--          which the seller sees on their dashboard.
do $$
declare
  v_store_name text := 'Amihan Studio';  -- exact store name
  v_decision   text := 'approve';        -- 'approve' or 'reject'
  v_note       text := null;             -- reason shown to the seller (reject)
  v_store public.stores;
  v_matches integer;
begin
  select count(*) into v_matches from public.stores where name = v_store_name;
  if v_matches = 0 then
    raise exception 'No store named "%"', v_store_name;
  elsif v_matches > 1 then
    raise exception 'More than one store is named "%"; use the store id instead', v_store_name;
  end if;

  select * into v_store from public.stores where name = v_store_name for update;
  if v_store.verification_status <> 'pending' then
    raise exception '"%" is %, not pending', v_store_name, v_store.verification_status;
  end if;

  if v_decision = 'approve' then
    update public.stores set verification_status = 'verified' where id = v_store.id;
    update public.store_verifications
      set status = 'approved', reviewed_at = now(), review_note = v_note
      where store_id = v_store.id and status = 'pending';
  elsif v_decision = 'reject' then
    update public.stores set verification_status = 'not_submitted' where id = v_store.id;
    update public.store_verifications
      set status = 'rejected', reviewed_at = now(),
          review_note = coalesce(v_note, 'Please check your details and submit again.')
      where store_id = v_store.id and status = 'pending';
  else
    raise exception 'v_decision must be ''approve'' or ''reject''';
  end if;

  raise notice '"%" is now %', v_store_name,
    (select verification_status from public.stores where id = v_store.id);
end
$$;

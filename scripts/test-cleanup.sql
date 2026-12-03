-- Test data cleanup. Run by scripts/lib/testRun.mjs at the end of every test
-- run (npm run test:rls, npm run e2e), with the user's standing approval.
--
-- Deletes ONLY accounts created by test runs: qa.run-<RUN_ID>-*@example.com.
-- ON DELETE CASCADE then removes their profiles, stores (with products,
-- events, rewards, QR tokens), reviews, favorites, stamps, ledger rows,
-- redemptions, conversations/messages, plans, RSVPs and reservations.
-- Storage files are NOT covered by SQL; tests delete their uploads through
-- the Storage API, and testRun.mjs removes the run's private verification
-- photos with `supabase storage rm` before this runs.
--
-- {{RUN_ID}} is digits only (validated before substitution).

-- 1. This run.
delete from auth.users
where email like 'qa.run-{{RUN_ID}}-%@example.com';

-- 2. Leftovers from runs that crashed before cleaning up (older than 2 hours).
delete from auth.users
where email like 'qa.run-%@example.com'
  and created_at < now() - interval '2 hours';

# Craft Trail

Mobile-first web app for discovering Filipino craft makers: a map of stores, a
QR "passport" that earns points, product browsing, events, messaging and a
seller side for store owners. It started as a Figma Make prototype and is being
turned into a working app in phases (see `PLAN.md`).

## Stack

- React 19 + TypeScript (strict), Vite 8
- Tailwind CSS 4 via `@tailwindcss/vite`. Most styling is hand-written classes
  in `src/index.css`. Theme tokens live in its `@theme` block.
- lucide-react icons
- react-router v8 (declarative `<BrowserRouter>`, imports from `react-router`)
- Supabase project **craft-trail**, ref `irxhhuhuxqgnmqknsyuv` (ap-southeast-1):
  Postgres 17 + PostGIS, Auth, Storage, Realtime, Edge Functions.
  `@supabase/supabase-js` v2. Generated types in `src/types/database.ts`.
- TanStack Query, MapLibre GL (tiles from `VITE_MAP_STYLE_URL`, default
  OpenStreetMap), html5-qrcode, qrcode, vite-plugin-pwa
- Package manager: **npm** (`package-lock.json`). Do not add other lockfiles.

## Commands

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
npm run build      # typecheck + vite build -> dist/
npm run preview    # serve dist/
npm run format     # oxfmt (hand-written sources only, see note below)
npm run test:rls   # RLS / privilege proof against the live project
npm run e2e        # browser checks (builds, serves, screenshots, cleans up)
npm run e2e -- discovery   # one suite (auth, discovery, ...)
npm run gen:types  # regenerate src/types/database.ts from the live schema
npm run test:pwa   # service worker: offline shell, no Supabase caching, updates
npm run icons      # re-render PWA icons from the CT brand mark
```

Screens are lazy-loaded (`src/lib/lazyScreen.ts`); add new screens to
`App.tsx` the same way. MapLibre and the QR scanner load only on the screens
that use them. The service worker (`vite.config.ts`, `PwaUpdater`) precaches
the app shell only and must never get runtime caching for Supabase.

`VITE_SITE_URL` (in `.env.local`, and on the host) is the public app address
that store QR codes link to (`<VITE_SITE_URL>/passport?code=<store code>`).
Set it to the deploy URL in production.

`test:rls` and `e2e` read `.env.local` and `.env.test.local` (both
gitignored). Tests create their own `qa.run-<id>-*@example.com` accounts and
delete them on exit through `scripts/test-cleanup.sql` (Supabase CLI, standing
approval from the user). Never leave test data visible to real users; delete
uploaded test files through the Storage API. Screenshots go to
`$E2E_OUT` or `<tmp>/craft-trail-e2e/`, never into the repo. `npm run e2e`
builds into `dist-e2e/` with `VITE_E2E=1` (exposes a passport scan hook);
never deploy that folder.

**oxfmt 0.2 bug:** it deletes the `;` between members of single-line type
literals (`{ a: string; b: number }` becomes invalid). That caused the
original export's syntax error. Never run it on `src/types/database.ts`, and
write object types on multiple lines (one member per line), never
`{ a: string; b: number }` on one line. It also drops needed parentheses in
`(A & B)[]`; use a named type alias instead. Typecheck catches both.

Every phase ends with `typecheck` and `build` passing, plus a commit.

## Folder layout

```
src/
  main.tsx          React entry, imports index.css
  App.tsx           route table (BrowserRouter + Routes)
  index.css         ALL global styles and design tokens. Do not restyle.
  screens/          one file per screen (buyer), screens/seller/* (seller)
  components/       shared UI: Button, IconButton, Chip, ScreenHeader,
                    SectionTitle, StoreCard, BottomNav, SellerBottomNav,
                    AppShell (phone frame layout, picks nav by route)
  types/            shared TypeScript types (incl. generated DB types)
  data/             reference data (craft categories, places)
  lib/              paths.ts (all routes), supabase/query clients, helpers
  hooks/            useGoBack, later data hooks (TanStack Query)
  state/            AppStateProvider (toast messages only)
supabase/
  config.toml       CLI config (project_id, function settings)
  migrations/       SQL migrations, applied in order; the ONLY way schema
                    changes happen (the last one seeds demo data)
  functions/        Edge Functions (Deno): claim-stamp
scripts/
  rls-test.mjs      RLS proof (npm run test:rls)
```

## Auth

- Email + password only (no OAuth yet). Settings live in
  `supabase/config.toml` and are pushed with
  `supabase config diff --remote=irxhhuhuxqgnmqknsyuv` (review) then
  `supabase config push --remote=irxhhuhuxqgnmqknsyuv`. Keep the diff limited
  to what you mean to change.
- Role is chosen at sign-up (`options.data.role`); the `on_auth_user_created`
  trigger accepts only `seller`, everything else becomes `buyer`. Never read
  the role from `user_metadata` in the app; read `profiles.role`.
- `src/auth/AuthProvider` holds the session; `useProfile` / `useMyStore`
  (TanStack Query) load the profile and the seller's store.
- Route guards (`src/components/RouteGuards.tsx`): `RequireAuth` (signed-out
  users go to `/login`, then back to where they were), `RequireSeller`
  (`/seller/*`), `RequireStore` (sellers without a store go to onboarding).
- Sign out with `useSignOut` (marks the navigation so no return page is kept).

## Database conventions

- New migration = new file `supabase/migrations/<UTC timestamp>_<name>.sql`.
  Apply with `supabase db push --remote=irxhhuhuxqgnmqknsyuv --dry-run`
  (check it lists only the new files), then without `--dry-run`. This keeps
  the recorded history equal to the file names. (The Supabase MCP
  `apply_migration` also works but assigns its own version.)
- Deploy the Edge Function with
  `supabase functions deploy claim-stamp --remote=irxhhuhuxqgnmqknsyuv --use-api`
  (keeps `verify_jwt = true` from config.toml). Its CORS allow-list is the
  `ALLOWED_ORIGINS` function secret plus localhost.
- Every table: `enable row level security` in the same migration that
  creates it. Supabase gives anon/authenticated ALL privileges on new public
  tables by default, so each new table must `revoke all ... from anon,
  authenticated` and grant back only the needed columns.
- Server-owned columns (points_balance, is_admin, role, rating,
  review_count, verification_status, rsvp_count) are never granted to
  clients. They change only in triggers or functions.
- Privileged logic lives in the `private` schema (not exposed over the API).
  `public` RPCs are thin SECURITY INVOKER wrappers. All SECURITY DEFINER
  functions use `set search_path = ''`.
- Points change only via `claim_stamp_for_user` (service role, called by the
  claim-stamp Edge Function) and `redeem_reward`. Both write the
  `points_ledger`, and a trigger keeps `profiles.points_balance` in sync.
- `private.approve_store_verification` is dead code. Dropping it was declined
  by the confirmation prompt twice (Phase 2 and 3); leave it until a human
  approves the drop.
- Approve or reject a store's verification: open `scripts/approve-store.sql`,
  set the store name, `approve`/`reject` and an optional note, and run it in
  the Supabase dashboard SQL editor. It refuses stores that are not pending,
  do not exist, or share a name. Sellers' answers are in
  `store_verifications`; workshop photos are in the private
  `verification-photos` bucket (view them in the dashboard Storage page).
- Products are never deleted from the app: "Remove" sets `archived_at`
  (hidden from buyers; reviews, favorites and reservations kept). Events are
  cancelled with `cancelled_at`, never deleted.
- After every schema change: run the security + performance advisors and
  `npm run test:rls`.

## Conventions

- **Keep the design exactly.** Do not change `index.css`, colors, fonts,
  layout or component markup or classes, except to wire real data and behavior
  into them. New UI (login, onboarding, settings, review list) must reuse
  existing classes and components. No new visual language.
- Path alias `@/` maps to `src/`.
- Navigate with `useNavigate()` and the `paths` table in `src/lib/paths.ts`.
  Never hardcode route strings in screens.
- Components are function components with typed props. No default exports
  except screens if a router lazy-loads them.
- Data access goes through hooks in `src/hooks` using TanStack Query. Screens
  never call `supabase` directly.
- Every screen that fetches data shows loading, empty and error states with
  `StatusCard` (`src/components/StatusCard.tsx`, built on `.quiet-card`) and
  `loadErrorDetail` for plain-language error text. No new styles.
- Format with `src/lib/format.ts` (`peso`, `km`, `ratingText`).
- Money is stored as integer pesos (`price` numeric) and formatted with
  `₱` + `toLocaleString()` in the UI.
- Buyer routes live at `/...`, seller routes at `/seller/...`. The seller
  bottom nav renders only on seller routes, the buyer nav only on buyer routes.
- No dead buttons. Every control either does something real or is removed
  (agreed decisions are in `PLAN.md`).

## Guardrails (non-negotiable)

1. **Git:** work on a feature branch (currently `feat/working-app`). Never
   commit to `main`. Commit at the end of each phase and wait for review.
2. **Supabase project:** use only the project the user approved for Craft
   Trail. The user has other unrelated Supabase projects. Never read or modify
   them. Confirm the project ref before any MCP or CLI call that writes.
3. **Secrets:** the browser gets only `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_PUBLISHABLE_KEY`. Service-role and secret keys exist only
   in Edge Function secrets and are never in client code or Git. `.env` is
   gitignored. `.env.example` lists the variables without values.
4. **Migrations:** every schema change is a file in `supabase/migrations`.
   Ask before any destructive operation (drop, truncate, reset, deleting
   data).
5. **RLS:** every table has RLS enabled with explicit policies. After every
   schema change, run the Supabase security and performance advisors and fix
   what they report.
6. **Points integrity:** `points_ledger` is read-only for clients. Points
   change only through server functions (`claim-stamp`, redeem RPC).
7. **Scope:** build only what `PLAN.md` lists. Out of scope (do not build):
   dark mode, translations, tutorial, min/max price inputs, walk/drive time
   display, landing page changes, profile page redesign, changing the Reserve
   feature, Premium or payments, push notifications, AI recommendations, and
   the Suggest a Feature screen (leave it untouched).

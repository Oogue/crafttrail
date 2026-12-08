# Craft Trail

A mobile-first web app for discovering Filipino craft makers. Buyers find
stores on a map, browse handmade pieces, collect points with a QR "passport",
redeem rewards, RSVP to workshops, message makers, review purchases and plan a
day-long craft trail. Store owners get a seller side: products, events, a
printable store QR, verification, messages and a weekly dashboard.

It started as a Figma Make prototype and was turned into a working app on
Supabase. It installs as a PWA.

## Architecture

```
 Browser (React 19 + Vite PWA)                          Supabase project
┌───────────────────────────────┐   HTTPS + JWT   ┌──────────────────────────────────┐
│ Screens (lazy-loaded routes)  │────────────────▶│ PostgREST  /rest/v1  (RLS on     │
│ TanStack Query hooks          │                 │            every table)          │
│ supabase-js (publishable key) │────────────────▶│ Auth       /auth/v1  (email+pwd) │
│ MapLibre GL (OSM tiles)       │                 │ Storage    store-media, review-  │
│ html5-qrcode / qrcode         │                 │            photos, verification- │
│ Service worker: app shell     │                 │            photos (private)      │
│ only, never caches Supabase   │◀── websocket ───│ Realtime   products, messages,   │
└───────────────────────────────┘                 │            events, stamps        │
        │ POST {token} + JWT                       │ Postgres 17 + PostGIS            │
        └─────────────────────────────────────────▶│ Edge Function claim-stamp        │
                                                   │ (service role, server-side only) │
 Hosting: Vercel (static dist/)                    └──────────────────────────────────┘
```

- The browser only ever gets the project URL and the **publishable** key.
  Every table has row level security. Privileged logic lives in a `private`
  schema behind thin `public` RPCs.
- Points change only through the `claim-stamp` Edge Function (QR scan) and the
  `redeem_reward` RPC; both write `points_ledger`, and a trigger keeps the
  balance in sync.
- Stack: React 19, TypeScript, Vite 8, Tailwind CSS 4, react-router 8,
  TanStack Query 5, supabase-js 2, MapLibre GL 6, vite-plugin-pwa.

## Setup from scratch

Requirements: Node 22+, npm, the [Supabase CLI](https://supabase.com/docs/guides/cli)
(v3), and Google Chrome (only for the browser tests and icon script).

```bash
git clone <this repo> && cd crafttrail
npm ci
cp .env.example .env.local      # then fill in the values (see below)
npm run dev                     # http://localhost:5173
```

### Recreate the Supabase project from the migrations

1. Create a project in the Supabase dashboard (the original runs in
   `ap-southeast-1`, Singapore). Free plan is enough.
2. Point the repo at it. The project ref `irxhhuhuxqgnmqknsyuv` appears in
   `package.json` (`gen:types`), `CLAUDE.md` and the commands below; replace it
   with your ref.
3. Apply the schema, auth settings and the Edge Function:

   ```bash
   supabase login
   supabase db push --remote=<ref> --dry-run   # lists every migration
   supabase db push --remote=<ref>
   supabase config diff --remote=<ref>         # review auth settings
   supabase config push --remote=<ref>
   supabase functions deploy claim-stamp --remote=<ref> --use-api
   ```

   The migrations create everything: PostGIS, tables, RLS policies, RPCs,
   triggers, storage buckets and policies, the Realtime publication, and the
   demo data (last migration).
4. The demo accounts are created with random passwords nobody knows. Set your
   own in the dashboard SQL editor (never commit them):

   ```sql
   update auth.users
   set encrypted_password = extensions.crypt('<a new password>', extensions.gen_salt('bf'))
   where email = '<demo account email from the seed migration>';
   ```

5. Copy **Project URL** and the **publishable** key (Project Settings → API
   Keys) into `.env.local`.
6. Once the app has a public URL, restrict the Edge Function's CORS to it:
   `supabase secrets set ALLOWED_ORIGINS=https://<your-domain> --remote=<ref>`.

Regenerate the TypeScript types after schema changes with `npm run gen:types`.

## Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | `.env.local`, host | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `.env.local`, host | Publishable (browser) key. Never put a secret or service-role key here. |
| `VITE_SITE_URL` | `.env.local`, host | Public app address; store QR codes link to `<VITE_SITE_URL>/passport?code=…`. No trailing slash. |
| `VITE_MAP_STYLE_URL` | optional | MapLibre style JSON URL from a tile provider. Empty = OpenStreetMap tiles. |
| `ALLOWED_ORIGINS` | Edge Function secret | Comma-separated origins allowed to call `claim-stamp` (localhost is always allowed). |
| `TEST_<ROLE>_EMAIL`, `TEST_<ROLE>_PASSWORD` | `.env.test.local` | Demo accounts used by the tests (`MARA`, `CHARO`, `BEA`, `LORNA`, `MIGUEL`, `QA`). |

`.env.local` and `.env.test.local` are gitignored; only `.env.example` is
committed.

### Map tiles

By default the map uses OpenStreetMap's public raster tiles, with attribution.
That is fine for development and light use, but OSM's tile policy asks heavier
users to use a provider. To switch, create a style at a provider (for example
MapTiler or Stadia Maps), restrict its key to your domain, and set:

```
VITE_MAP_STYLE_URL=https://api.maptiler.com/maps/streets-v2/style.json?key=<public key>
```

The provider's style carries its own attribution. Rebuild and redeploy.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on http://localhost:5173 |
| `npm run build` | Typecheck, then production build into `dist/` (with service worker) |
| `npm run preview` | Serve `dist/` on http://localhost:4173 |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run format` | oxfmt on hand-written sources (see the oxfmt note in `CLAUDE.md`) |
| `npm run gen:types` | Regenerate `src/types/database.ts` from the live schema |
| `npm run icons` | Re-render the PWA icons from the "CT" brand mark |
| `npm run test:rls` | Row level security proof against the live project |
| `npm run e2e` | Browser tests (all suites) |
| `npm run test:pwa` | Service worker and update test |

## Tests

All tests run against the live Supabase project and need `.env.local` and
`.env.test.local`. They create their own `qa.run-<id>-*@example.com` accounts
and remove them, with everything they made, when they finish. Screenshots go
to `$E2E_OUT` or `<os tmp>/craft-trail-e2e/`, never into the repo. Chrome is
found at the default macOS path or `CHROME_PATH`.

```bash
npm run test:rls                 # ~80 checks: who can read/write what
npm run e2e                      # all suites: auth, discovery, loyalty, social, seller
npm run e2e -- seller            # one suite
npm run e2e -- auth loyalty      # several
npm run test:pwa                 # offline shell, no Supabase caching, updates
```

`npm run e2e` builds into `dist-e2e/` with a scan hook for the passport tests;
never deploy that folder. `test:pwa` builds twice into `dist-pwa/` and checks
that an open tab moves to the second build.

## Approving a seller's verification

There is no in-app admin. Sellers submit maker details and a workshop photo,
which sets their store to "pending".

1. Review the submission in the dashboard: table `store_verifications` and the
   private `verification-photos` bucket (Storage page).
2. Open `scripts/approve-store.sql`, set the store name, `approve` or
   `reject`, and an optional note for the seller.
3. Run it in the dashboard SQL editor. It refuses stores that don't exist,
   share a name, or aren't pending.

## Demo roles

The last migration seeds demo data (stores, products, events, reviews) and
these accounts. Passwords are not in the repo; set them as described above.

| Name | Role | Store |
| --- | --- | --- |
| Mara Santos | Buyer (with points and history) | |
| QA Buyer | Buyer (used by the tests) | |
| Charo Valdez | Seller | Habi at Kultura (verified) |
| Bea Ramos | Seller | Likha Clay Studio (verified) |
| Lorna Cruz | Seller | Tahanan Crafts (verified) |
| Miguel Aquino | Seller | Amihan Studio (verification pending) |

### Resetting the demo buyer

Before recording a demo again, `scripts/reset-demo-mara.sql` returns Mara
Santos to her seeded state:
- removes her new stamps, points, redemptions, messages, favorites and RSVPs
- marks the seeded store messages unread again
- recalculates her points to 1,250

Run it in the dashboard SQL editor, or with
`supabase db query --remote=<ref> --yes -f scripts/reset-demo-mara.sql`.

## Deploying (Vercel)

`vercel.json` sets the build, a rewrite so deep links work on refresh, cache
headers (the service worker and `index.html` are never cached, hashed assets
are cached for a year) and basic security headers. Set
`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_SITE_URL` in
the Vercel project, then add the deployed URL to Supabase Auth's Site URL and
Redirect URLs and to the `ALLOWED_ORIGINS` secret.

A new deploy reaches users without a stale cache: the new service worker takes
over in the background and the app reloads into it on the next screen change.

## Known limitations and next iteration

- Dark mode
- Translations (Filipino and other languages)
- Tutorial / first-run guide
- Min/max price input fields (Search has an "Up to ₱X" slider)
- Walk/drive time display (distances only)
- Landing page
- Profile page redesign
- Reserve feature rework (pickup, payment and cancellation flow)
- Seller-created rewards, and verifying redemptions at the counter
- Store QR rotation (a printed QR stays valid until a new one is issued manually)
- Message attachments
- Premium tier and payments
- Push notifications
- Google sign-in
- A real tile provider instead of OpenStreetMap's public tiles
- Email confirmation plus a custom SMTP sender before public launch (sign-up
  currently skips confirmation; Supabase's built-in mailer is rate-limited)
- In-app account deletion (deletion requests go by email for now)
- A Content-Security-Policy header
- Leaked-password protection (needs Supabase Pro)

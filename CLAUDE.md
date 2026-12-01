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
- Planned (added in later phases): Supabase (Postgres + PostGIS,
  Auth, Storage, Realtime, Edge Functions), TanStack Query, MapLibre GL with
  OpenStreetMap tiles, html5-qrcode, a QR generator, vite-plugin-pwa
- Package manager: **npm** (`package-lock.json`). Do not add other lockfiles.

## Commands

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
npm run build      # typecheck + vite build -> dist/
npm run preview    # serve dist/
npm run format     # oxfmt
```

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
  data/             temporary mock data; shrinks to nothing during Phase 4
  lib/              paths.ts (all routes), later supabase/query clients
  hooks/            useGoBack, later data hooks (TanStack Query)
  state/            temporary client state (AppStateProvider) that Phase 4
                    replaces with real queries
supabase/
  migrations/       SQL migrations; the ONLY way schema changes happen
  functions/        Edge Functions (Deno), e.g. claim-stamp
  seed.sql          demo data
```

(`supabase/` arrives in Phase 2.)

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

# Craft Trail: build plan

Goal: turn the Figma Make prototype into a working app with real data, auth and
persistence. The current design stays as it is. See `CLAUDE.md` for guardrails.

## Phases

| Phase | Scope | Status |
|---|---|---|
| 0 | Baseline: build fixes, CLAUDE.md, PLAN.md | done |
| 1 | Split App.tsx into screens/components/types/data, add react-router | done |
| 2 | Supabase schema + RLS, storage bucket, `claim-stamp` function, seed | done |
| 3 | Auth (email/password), role choice, seller onboarding, settings | done |
| 4 | Replace mock data screen by screen: 4A discovery done; 4B reviews/passport/rewards done; 4C social/planning done; 4D seller done (awaiting review) | in progress |
| 5 | RLS test checklist, lint/advisors, PWA, README, deploy | |

## Decisions (agreed 2026-12-01)

- **Notifications screen:** keep it. Entries are built from real data:
  upcoming events, verified stores near the user, and rewards the user can
  afford. No push notifications. The location toggle controls whether
  "nearby store" entries are included. Built near the end of Phase 4.
- **"Start this trail"** (Itinerary): opens Google Maps directions with the
  itinerary stops as a multi-stop route (origin = user location, waypoints =
  stops in order).
- **Explore banner "Explore trail":** opens Search prefilled with the
  matching category.
- **Share** (product detail): Web Share API, falling back to copying the link
  to the clipboard (toast confirms).
- **Settings icon** (buyer and seller profile): opens a small settings screen
  with display-name edit and sign out. No dead buttons.
- **Roles:** sign-up asks "I'm a buyer / I own a store". Sellers then create
  their store in a short onboarding step (name, category, description,
  location). Only sellers see "Switch to seller view". `/seller/*` routes are
  guarded by role. Hardcoded "Mara", "Charo Valdez" and "Discover local craft
  as Mara" are replaced by the profile's display name.
- **"Complete demo review" button:** removed. Verification stays `pending`
  until approved in the Supabase dashboard (`profiles.is_admin` flag or plain
  SQL). Demo store Habi at Kultura is seeded as `verified`.
- **Search price filter:** means "stores with at least one product in that
  price range". Explore can also filter products directly (category chips +
  price).
- **Reviews:** add a review list (existing card styles) for a store and for a
  product. The product detail rating line opens that product's reviews.
- **Seller dashboard metrics** (week = last 7 days, rolling):
  - Passport scans = stamps at the store this week
  - Store visits = distinct users who scanned this week
  - "+N%" = this week's scans vs. the previous 7 days (hidden if no prior data)
  - Foot traffic chart = scans per day, last 7 days
  - Points redeemed = sum of points from redemptions at this store this week
    (see open question 3)
  - New reviews = reviews of this store this week
  - Unread messages = messages to the seller with `read_at IS NULL`
  - Low-stock alert = the store's product with the lowest stock, if ≤ 3

## Routes (Phase 1)

Buyer (buyer bottom nav):

| Route | Screen | Nav tab |
|---|---|---|
| `/` | Map | Map |
| `/passport` | Passport | Passport |
| `/explore` | Products | Explore |
| `/explore/:productId` | Product detail | Explore |
| `/search` | Search & filter | n/a |
| `/plan` | Itinerary | Plan |
| `/profile` | More / profile | More |
| `/for-you` | Profiler | More |
| `/messages`, `/messages/:conversationId` | Messages / chat | More |
| `/reviews` (`?store=` / `?product=`) | Reviews | More |
| `/events` | Events | More |
| `/suggestions` | Suggest a feature (unchanged) | More |
| `/notifications` | Notifications | n/a |
| `/rewards` | Rewards | n/a (back goes to history) |
| `/settings` | Settings (Phase 4) | More |

Seller (seller bottom nav, role-guarded from Phase 3):

| Route | Screen |
|---|---|
| `/seller` | Dashboard |
| `/seller/products` | Products CRUD |
| `/seller/events` | Events CRUD |
| `/seller/messages`, `/seller/messages/:conversationId` | Customer messages |
| `/seller/profile` | Seller profile |
| `/seller/qr` | Store QR |
| `/seller/onboarding` | Create store (Phase 3) |
| `/seller/settings` | Settings (Phase 4) |

Auth: `/login` (sign in / sign up, Phase 3).

Selected product, chat, review target and rewards back-target move from React
state into the URL, so refresh and the back button work.

## Screens and the data each needs

**Map** (`/`): stores (id, name, category, city, location lat/lng, rating,
verification, image) with distance from the user (browser geolocation,
fallback Makati 14.5547, 121.0244). Category chips filter pins. Directions
opens `https://www.google.com/maps/dir/?api=1&destination=lat,lng`. The
locate button recenters the map. Card tap goes to Explore filtered to that
store.

**Passport** (`/passport`): profile.points_balance, the user's stamps joined
to stores (name, image, story), total store count for "N of M". Scan opens the
camera (html5-qrcode), decodes the token and calls `claim-stamp`, which returns
store, points awarded or an error (`invalid_token`, `already_stamped_today`).
Maker story card shows the store just stamped.

**Explore** (`/explore`): products joined to store name, the user's favorites.
Category chips + price filter. Heart toggles a `favorites` row.

**Product detail** (`/explore/:productId`): product (name, price, stock,
material, origin, story, lead_time, image), store (name, city, verification),
review count + average for the product, favorite state. "Only N left" uses
live stock (refetched on focus and invalidated on change, so seller edits
appear). Reserve inserts a `reservations` row (button unchanged). "Ask the
maker" opens or creates a conversation with the store. Share uses Web Share or
copy link.

**Search** (`/search`): server-side RPC `search_stores(q, category, max_km,
max_price, verified_only, lat, lng)` that returns stores with distance.
Text matches store name, category, tags and product names. Price means
min(product.price) ≤ max_price.

**Reviews** (`/reviews?store=|product=`): target store or product header,
review list (author display name, rating, body, date), submit form (rating +
body ≥ 10 chars). Store and product rating averages recompute (trigger on
`reviews`). The photo button is removed or wired to Storage (see open
question 4).

**Rewards** (`/rewards`): rewards catalog, the user's redemptions,
points_balance. Redeem calls RPC `redeem_reward(reward_id)` (security
definer, checks balance, writes a redemption plus a negative ledger row
atomically). The "Earn more" card shows distinct stores stamped this month vs.
a goal of 2.

**Messages** (`/messages`, `/seller/messages`): conversations (buyer ↔ store)
with last message, unread count and other party name and image. Chat shows
messages and sends via insert. Realtime subscription on `messages`. Opening a
chat sets `read_at` on received messages.

**Events** (`/events`): upcoming events with store name, spots left =
capacity − RSVPs. Chips filter by type. "Save my spot" inserts or deletes
`event_rsvps`.

**Itinerary** (`/plan`): the user's itinerary and its ordered stops joined to
stores, with distance from the user. Add stop (recommended store not already
included), remove stop. "Start this trail" opens a Google Maps multi-stop
route. Impact note = number of stops. Header subtitle shows the stop count
only (no time estimates, which are out of scope).

**For you** (`/for-you`): interest picks are saved to
`profiles.interests`. Recommendations rank stores by overlap between
`stores.tags` and interests (SQL, no AI). "% match" = overlap / picks, replacing the hardcoded 96%. Card label reads "Craft Trail picks". "Add to
my trail" adds the top store to the itinerary.

**Profile / More** (`/profile`): display name, points, stamp count, role (shows
seller switch only for sellers). Settings icon goes to `/settings`.

**Notifications** (`/notifications`): derived list, built near the end of
Phase 4 (see Decisions).

**Suggestions** (`/suggestions`): unchanged (out of scope).

**Seller dashboard** (`/seller`): the seller's store, the metrics defined
above (one RPC `seller_dashboard_stats(store_id)`), low-stock product,
verification status plus the submit form (sets `verification_status =
'pending'`, stores maker name, location and workshop photo).

**Seller products** (`/seller/products`): CRUD on the store's products,
including image upload to Storage (`store-media/{store_id}/...`).

**Seller events** (`/seller/events`): CRUD on the store's events.

**Store QR** (`/seller/qr`): the store's `store_qr_tokens.token` rendered as a
real QR code, plus a PNG download.

**Seller profile** (`/seller/profile`): owner display name, store name,
verification, link to QR, switch to buyer, settings.

**Login** (`/login`, Phase 3): email + password sign in / sign up, role choice
at sign-up, Google OAuth if quick. Built from existing classes.

## Database (Phase 2, built)

Project `craft-trail` (ref `irxhhuhuxqgnmqknsyuv`). 17 tables in `public`, all
with RLS: profiles, stores (PostGIS `geography(Point)`), products, reviews,
favorites, stamps, points_ledger, store_qr_tokens, rewards (nullable
store_id), redemptions, conversations, messages (Realtime), events,
event_rsvps, itineraries, itinerary_stops, reservations. Storage bucket
`store-media` (public read by URL, owner-only writes under `<store_id>/`).
Edge Function `claim-stamp` (verify_jwt on). RPCs: `redeem_reward`,
`submit_store_verification`, `get_public_profiles`.

Schema additions beyond the brief, needed by the existing UI:
- `stores.specialty` (card label such as "Handwoven textiles"), with
  `category` as the filter key; `stores.maker_story_title/maker_story` for
  the passport "Meet the maker" card; `rating/review_count` on stores and
  products (trigger-maintained); `events.rsvp_count` (spots left).
- `profiles.is_admin` exists but is unused; verification is approved with
  SQL (see CLAUDE.md).

Seed: 4 stores (Habi at Kultura and Likha in Makati, Tahanan in Pasig, Amihan
in Quezon City, all with real coordinates), the 4 prototype products, 3
upcoming events, 3 platform rewards + 2 Habi rewards, reviews, a chat, a plan
and points history so screens are not empty. Accounts: Mara Santos (buyer),
Charo Valdez (seller, Habi), Bea Ramos / Lorna Cruz / Miguel Aquino (sellers
of the other stores), QA Buyer (for tests). All `@example.com`; passwords only
in the gitignored `.env.test.local`.

**Images:** seed rows use the prototype's Unsplash URLs. Replace them with
real photos once stores upload their own (Storage bucket `store-media`).

**Before real users (required)**
- Turn email confirmation back ON (`[auth.email] enable_confirmations = true`
  in `supabase/config.toml`, then `supabase config push`) and configure a
  custom SMTP sender. Confirmation is OFF during development only because the
  built-in sender allows just a few emails per hour.

**Phase 3 notes**
- Accounts added by tests: QA Seller with "QA Test Store" (Makati; visible to
  buyers), plus throwaway `qa.role-*` / `qa.onboarding-*` accounts from each
  test run (no stores, not visible). Delete with SQL when convenient.
- Left for Phase 4 (mock content): the seller dashboard verification card
  still uses mock state (the seller profile already shows the real status),
  chat partner names, the passport "+140 points · Habi at Kultura" line,
  notifications, and the seller product/event lists.
- "Thanks, Mara." on Suggest a Feature is unchanged (screen is frozen).
- Bundle is now ~560 kB (supabase-js); consider route-level code splitting
  in Phase 5.

**Before public launch (required)**
- Map tiles: the free OpenStreetMap tile server (tile.openstreetmap.org) is
  fine for development but its usage policy does not allow production apps
  with real traffic. Switch `OSM_STYLE` in `src/screens/MapScreen.tsx` to a
  tile provider (for example MapTiler's free tier) and keep the attribution.

**Batch 4A decisions**
- Explore "Gifts" chip = pieces at ₱1,000 or less (there is no gift
  category). "For you" shows everything until the For You ranking (4C).
- Search price slider = "stores with at least one piece up to ₱X"; picking a
  result opens Explore for that store with the same price limit. The label
  keeps the prototype's "₱200 — ₱X" format.
- Product detail shows "1 / 1" images (one image per product today) and
  "earn 140 trail points" (the real stamp value; the prototype said 130).
- "Handmade by" opens Explore filtered to that store (no store page).

**Batch 4B decisions**
- Passport numbers come from one function, `passport_summary()`: points,
  stamps = distinct stores stamped, "x of N" = out of all stores, level:
  0 New Explorer, 1-3 Trail Starter, 4-7 Habì Explorer, 8+ Craft
  Trailblazer. Passport, Profile and Rewards all read it.
- Stamp award stays 140 points (`claim_stamp_for_user`).
- Stores have an 8-character manual code (for buyers without a camera).
  The seller QR (4D) will encode `<app>/passport?code=<token>`, so a phone's
  own camera app opens the passport and claims directly.
- Reviews: one per user per store and per product; only after a stamp at
  that store (RLS); "Verified visit" is set by the database. One photo per
  review in `review-photos/<user_id>/`, images only, 5 MB.
- All rewards are single-use for now (`rewards.single_use`). The Rewards
  progress bar points at the next reward you can't afford yet. The "Earn
  more" card counts new stores stamped this month and no longer promises a
  300-point bonus (no such bonus exists).

**Batch 4C decisions**
- Rewards have one `repeatable` flag (replaced `single_use`). "₱100 off any
  craft" is repeatable (limited by points; shows "Redeem again" and how many
  times); the others are single-use.
- Messages: one conversation per buyer and store, opened from "Ask the
  maker"; Realtime delivery; unread counts clear when read; 1000-character
  limit; no editing or deleting. The chat subtitle no longer promises a reply
  time ("Usually replies within 1 hour" was not measured).
- Events: Manila time from UTC; past events hidden; Workshops = "Hands-on
  workshop", Fairs = "Craft fair". RSVP/cancel only through rsvp_event /
  cancel_rsvp, which lock the event row (two people cannot both take the last
  spot); spots left update live.
- Itinerary: saved date (default next Saturday) and start time; stop times =
  start + 60 min per visit + travel estimated from straight-line distance
  (5 min + 4 min/km). The route pill shows the distance between stops (no
  travel-time display, out of scope). "Estimated local spend" = sum of each
  stop's average product price.
- For You: match % = share of the user's picks covered by the store's tags;
  ties broken by shopping style (story-first prefers verified stores,
  design-first prefers higher rating), then distance. Picks and style are
  saved on the profile.
- Notifications: events in the next 7 days, verified stores within 2 km
  (only while "Location alerts" is on; saved on the profile), and a reward
  the user can now afford. No push notifications.
- Share: Web Share API, else copy link. Explore banner opens Search with
  Textiles selected.

**Batch 4D decisions**
- Products: create/edit/"remove"; remove = archive (never a hard delete; the
  client has no delete grant). Validation: name, price > 0, whole-number
  stock >= 0, materials, story, and a photo for new products. Photos are
  resized in the browser to at most 1600 px (JPEG), must then be <= 5 MB,
  and go to `store-media/<store_id>/products/`.
- Events: create/edit/cancel (cancel keeps the row; people who RSVP'd see
  "Cancelled"). Times are entered in Manila time and stored in UTC.
  Capacity can't drop below current RSVPs (database check).
- Store QR encodes `<VITE_SITE_URL>/passport?code=<8-character code>`; the
  code is shown under it; Download PNG includes the store name and code.
  No token/code rotation yet (next iteration: a "Make a new code" action
  that invalidates printed QRs).
- Verification: answers go to `store_verifications`, photo to the private
  `verification-photos` bucket; the store becomes pending. An operator
  approves/rejects with `scripts/approve-store.sql`. A rejection note is
  shown to the seller, who can submit again.
- Store details (name, description, category, cover, map pin) on the seller
  Profile tab; onboarding uses the same map pin picker instead of a city
  list. The city label is the nearest listed city to the pin (no paid
  geocoding).
- Stores without a cover photo show a neutral placeholder image.
- Dashboard numbers come from `seller_dashboard_stats()` (own store only)
  and update live on new stamps, messages and product changes.
- Search starts with no price filter ("Any price"); moving the slider
  applies "Up to ₱X". Otherwise stores with no products yet never appear.
- The old `stores.verification_maker_name/made_in/photo_url` columns were
  dropped (approved) in 20261203020001; details live in store_verifications.

**Under review by the team**
- Reserve: saves a reservation (quantity cannot exceed current stock) and
  does not change stock. Pickup, expiry and stock holds are not designed yet.

**Next iteration (not in this build)**
- Message attachments: the chat "+" button is hidden until attachments exist.
- A way for sellers to verify/honour a buyer's redemption at the counter
  (e.g. show a redemption code the seller marks as used).

**Try by hand on a real phone (camera can't run in automated tests)**
- Passport → Open camera → allow → point at a store QR: stamp is added.
- Same, but deny the camera: the message appears and code entry opens.
- Scan a store QR with the phone's own camera app: it opens the passport
  and adds the stamp.
- On iOS Safari and Android Chrome, check the rear camera is used.

**Known follow-ups**
- Leaked-password protection (security advisor WARN) needs the Pro plan. On
  Free, set a minimum password length and required characters in Auth
  settings instead.
- `private.approve_store_verification` is dead code (moved off the API
  rather than dropped); drop it once a destructive change is approved.
- oxfmt 0.2 breaks single-line type literals; upgrading to 0.81 would also
  add semicolons repo-wide. Decide before Phase 4.

## Resolved questions (agreed 2026-12-02)

1. **Store page:** no new screen (design is frozen). Store cards open Explore
   filtered to that store (`/explore?store=…`). Store reviews live at
   `/reviews?store=…`.
2. **Amihan Studio:** seeded as a 4th store in the Quezon City area with real
   coordinates, so every product has an owning store.
3. **Points redeemed per store:** `rewards.store_id` is nullable. Seller
   dashboard "Points redeemed" = sum of `cost_points` for redemptions of that
   store's rewards this week. Platform-wide rewards (`store_id IS NULL`) are
   excluded from store stats. Seed a few Habi at Kultura rewards.
4. **Review "Add photos":** wired to Storage, one photo per review, reusing
   the seller image-upload component. Built last in Phase 4.
5. **For You card:** text "Craft Trail AI" becomes "Craft Trail picks". The
   fake "96% match" becomes a real percentage from interest/tag overlap.

## Out of scope

Dark mode, translations, tutorial guide, min/max price input fields, walk/drive
time display, landing page changes, profile page redesign, changing the
Reserve feature, Premium or payments, push notifications, AI recommendations,
the Suggest a Feature screen.

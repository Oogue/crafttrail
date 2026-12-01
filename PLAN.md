# Craft Trail: build plan

Goal: turn the Figma Make prototype into a working app with real data, auth and
persistence. The current design stays as it is. See `CLAUDE.md` for guardrails.

## Phases

| Phase | Scope | Status |
|---|---|---|
| 0 | Baseline: build fixes, CLAUDE.md, PLAN.md | done, awaiting review |
| 1 | Split App.tsx into screens/components/types/data, add react-router | |
| 2 | Supabase schema + RLS, storage bucket, `claim-stamp` function, seed | |
| 3 | Auth (email/password, Google if quick), role choice, seller onboarding | |
| 4 | Replace mock data screen by screen (order below) | |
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
`stores.tags` and interests (SQL, no AI). "% match" = overlap / picks. "Add to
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

## Database (Phase 2) summary

profiles, stores (PostGIS `geography(Point)`), products, reviews, favorites,
stamps, points_ledger, store_qr_tokens, rewards, redemptions, conversations,
messages (Realtime), events, event_rsvps, itineraries, itinerary_stops,
reservations. Storage bucket `store-media` with owner-only writes. Edge
Function `claim-stamp`. Seed: 3 stores around Makati, the 4 products, 3
events, 3 rewards, demo buyer Mara Santos and demo seller Charo Valdez (owner
of Habi at Kultura).

## Open questions (to settle before the phase that needs them)

1. **Store detail page:** the prototype has no store page. Store cards go to
   Explore. Proposal: store card goes to Explore filtered to that store, and
   the store review list lives on `/reviews?store=…`. No new store screen.
2. **Product "Amihan Studio"** has no store in the prototype data. Proposal:
   seed it as a 4th store (Makati area) so every product has an owner.
3. **"Points redeemed" per store:** rewards are platform-wide, not tied to a
   store. Proposal: count points from stamps earned at this store this week,
   or add an optional `store_id` to redemptions. Pick one in Phase 4.
4. **Review "Add photos" button:** wire it to Storage, or remove it.
   Proposal: wire it (one image per review) since the bucket exists anyway.
5. **"Craft Trail AI" label** on the For You card: the feature has no AI.
   Proposal: keep the visual and change only the text to "Craft Trail picks".

## Out of scope

Dark mode, translations, tutorial guide, min/max price input fields, walk/drive
time display, landing page changes, profile page redesign, changing the
Reserve feature, Premium or payments, push notifications, AI recommendations,
the Suggest a Feature screen.

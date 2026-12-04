type ReviewTarget = {
  storeId?: string
  productId?: string
}

/** Every route in the app. Use these instead of string literals. */
export const paths = {
  map: "/",
  passport: "/passport",
  explore: "/explore",
  product: (productId: string) => `/explore/${productId}`,
  /** Explore filtered to a store / price / category (all optional). */
  exploreWith: (
    filters: Record<string, string | number | null | undefined>,
  ) => {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(filters)) {
      if (value != null && value !== "") params.set(key, String(value))
    }
    const query = params.toString()
    return query ? `/explore?${query}` : "/explore"
  },
  /** Reviews for a store or one product. */
  reviewsFor: (target: ReviewTarget) =>
    target.productId
      ? `/reviews?product=${target.productId}`
      : `/reviews?store=${target.storeId}`,
  search: "/search",
  forYou: "/for-you",
  plan: "/plan",
  notifications: "/notifications",
  rewards: "/rewards",
  messages: "/messages",
  conversation: (conversationId: string) => `/messages/${conversationId}`,
  reviews: "/reviews",
  events: "/events",
  suggestions: "/suggestions",
  profile: "/profile",
  settings: "/settings",
  login: "/login",
  privacy: "/privacy",
  seller: {
    dashboard: "/seller",
    products: "/seller/products",
    events: "/seller/events",
    messages: "/seller/messages",
    conversation: (conversationId: string) =>
      `/seller/messages/${conversationId}`,
    profile: "/seller/profile",
    qr: "/seller/qr",
    store: "/seller/store",
    settings: "/seller/settings",
    onboarding: "/seller/onboarding",
  },
} as const

/** Screens shown without a bottom nav (full-height). */
export const isBarePath = (pathname: string) =>
  pathname === paths.login ||
  pathname === paths.privacy ||
  pathname === paths.seller.onboarding

export const isSellerPath = (pathname: string) =>
  pathname === "/seller" || pathname.startsWith("/seller/")

/** True when `pathname` is `base` or nested under it. */
export const isWithin = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(`${base}/`)

/** Where a user lands after signing in. */
export const homeFor = (role: string | undefined) =>
  role === "seller" ? paths.seller.dashboard : paths.map

/**
 * After sign-in: go back to the page the user was sent away from, unless
 * that was just the default landing page, in which case use their role's home.
 */
export const afterSignIn = (
  from: string | undefined,
  role: string | undefined,
) => (from && from !== paths.map ? from : homeFor(role))

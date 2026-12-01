/** Every route in the app. Use these instead of string literals. */
export const paths = {
  map: "/",
  passport: "/passport",
  explore: "/explore",
  product: (productId: string) => `/explore/${productId}`,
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
  seller: {
    dashboard: "/seller",
    products: "/seller/products",
    events: "/seller/events",
    messages: "/seller/messages",
    conversation: (conversationId: string) =>
      `/seller/messages/${conversationId}`,
    profile: "/seller/profile",
    qr: "/seller/qr",
  },
} as const

export const isSellerPath = (pathname: string) =>
  pathname === "/seller" || pathname.startsWith("/seller/")

/** True when `pathname` is `base` or nested under it. */
export const isWithin = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(`${base}/`)

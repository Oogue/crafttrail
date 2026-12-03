/** ₱1,280 */
export const peso = (amount: number) => `₱${amount.toLocaleString("en-PH")}`

/** 0.7 km / 12 km */
export const km = (distance: number | null | undefined) =>
  distance == null
    ? ""
    : `${distance < 10 ? distance.toFixed(1) : Math.round(distance)} km`

/** 4.8 */
export const ratingText = (rating: number | null | undefined) =>
  rating ? Number(rating).toFixed(1) : "New"

export const googleMapsDirections = (lat: number, lng: number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`

const MANILA = "Asia/Manila"
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: MANILA })

/** "10:42 AM" today, "Yesterday", else "Nov 30" (Manila time). */
export function chatTime(iso: string) {
  const d = new Date(iso)
  const today = new Date()
  const yesterday = new Date(today.getTime() - 86_400_000)
  if (dayKey(d) === dayKey(today))
    return d.toLocaleTimeString("en-PH", {
      timeZone: MANILA,
      hour: "numeric",
      minute: "2-digit",
    })
  if (dayKey(d) === dayKey(yesterday)) return "Yesterday"
  return d.toLocaleDateString("en-PH", {
    timeZone: MANILA,
    month: "short",
    day: "numeric",
  })
}

/** Day separator in a chat: "Today", "Yesterday", "Sat, Nov 30". */
export function chatDay(iso: string) {
  const d = new Date(iso)
  const today = new Date()
  const yesterday = new Date(today.getTime() - 86_400_000)
  if (dayKey(d) === dayKey(today)) return "Today"
  if (dayKey(d) === dayKey(yesterday)) return "Yesterday"
  return d.toLocaleDateString("en-PH", {
    timeZone: MANILA,
    weekday: "short",
    month: "short",
    day: "numeric",
  })
}

export const sameManilaDay = (a: string, b: string) =>
  dayKey(new Date(a)) === dayKey(new Date(b))

/** Round avatar with initials, as an image (for people without a photo). */
export function initialsAvatar(name: string) {
  const letters =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "?"
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" rx="48" fill="#b95e3f"/><text x="48" y="60" font-family="Georgia,serif" font-size="38" font-weight="700" fill="#fff" text-anchor="middle">${letters.replace(/[<&>]/g, "")}</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/** "JUN 14" badge (Manila). */
export const eventBadge = (iso: string) =>
  new Date(iso)
    .toLocaleDateString("en-US", {
      timeZone: MANILA,
      month: "short",
      day: "numeric",
    })
    .toUpperCase()

/** "Sat, Dec 14 · 2:00 PM" (Manila). */
export const eventWhen = (iso: string) => {
  const d = new Date(iso)
  const day = d.toLocaleDateString("en-PH", {
    timeZone: MANILA,
    weekday: "short",
    month: "short",
    day: "numeric",
  })
  const time = d.toLocaleTimeString("en-PH", {
    timeZone: MANILA,
    hour: "numeric",
    minute: "2-digit",
  })
  return `${day} · ${time}`
}

/** Multi-stop Google Maps route from the user through every stop. */
export function googleMapsRoute(origin: LatLng | null, stops: LatLng[]) {
  const point = (p: LatLng) => `${p.lat},${p.lng}`
  const params = new URLSearchParams({ api: "1", travelmode: "driving" })
  if (origin) params.set("origin", point(origin))
  params.set("destination", point(stops[stops.length - 1]!))
  if (stops.length > 1)
    params.set("waypoints", stops.slice(0, -1).map(point).join("|"))
  return `https://www.google.com/maps/dir/?${params.toString()}`
}

type LatLng = {
  lat: number
  lng: number
}

/** Straight-line distance in km. */
export function distanceKm(a: LatLng, b: LatLng) {
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(h))
}

/** "10:00" + minutes → "11:35 AM". */
export function clockAfter(start: string, minutes: number) {
  const [h, m] = start.split(":").map(Number)
  const total = (h ?? 0) * 60 + (m ?? 0) + minutes
  const d = new Date(2000, 0, 1, Math.floor(total / 60) % 24, total % 60)
  return d.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" })
}

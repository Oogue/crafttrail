/**
 * Reference data (not mock): craft categories and city centres used by
 * seller onboarding when the browser cannot share a location.
 */
export const craftCategories = [
  "Textiles",
  "Pottery",
  "Homeware",
  "Jewelry",
  "Woodcraft",
  "Natural fibers",
] as const

export type Place = {
  city: string
  province: string
  lat: number
  lng: number
}

export const places: Place[] = [
  { city: "Makati", province: "Metro Manila", lat: 14.5547, lng: 121.0244 },
  { city: "Taguig", province: "Metro Manila", lat: 14.5509, lng: 121.0503 },
  { city: "Pasig", province: "Metro Manila", lat: 14.5764, lng: 121.0851 },
  {
    city: "Mandaluyong",
    province: "Metro Manila",
    lat: 14.5794,
    lng: 121.0359,
  },
  { city: "Manila", province: "Metro Manila", lat: 14.5995, lng: 120.9842 },
  { city: "Quezon City", province: "Metro Manila", lat: 14.676, lng: 121.0437 },
  { city: "San Juan", province: "Metro Manila", lat: 14.6019, lng: 121.0355 },
  { city: "Pasay", province: "Metro Manila", lat: 14.5378, lng: 121.0014 },
  { city: "Parañaque", province: "Metro Manila", lat: 14.4793, lng: 121.0198 },
  { city: "Marikina", province: "Metro Manila", lat: 14.6507, lng: 121.1029 },
  { city: "Antipolo", province: "Rizal", lat: 14.5862, lng: 121.1761 },
  { city: "San Fernando", province: "Pampanga", lat: 15.0286, lng: 120.6898 },
  { city: "Baguio", province: "Benguet", lat: 16.4023, lng: 120.596 },
  { city: "Vigan", province: "Ilocos Sur", lat: 17.5747, lng: 120.3869 },
  { city: "Cebu City", province: "Cebu", lat: 10.3157, lng: 123.8854 },
  { city: "Iloilo City", province: "Iloilo", lat: 10.7202, lng: 122.5621 },
  { city: "Davao City", province: "Davao del Sur", lat: 7.1907, lng: 125.4553 },
]

/** The listed city closest to a point (used to label a dropped pin). */
export function nearestPlace(lat: number, lng: number): Place {
  let best = places[0]!
  let bestD = Infinity
  for (const p of places) {
    const d =
      (p.lat - lat) ** 2 +
      ((p.lng - lng) * Math.cos((lat * Math.PI) / 180)) ** 2
    if (d < bestD) {
      bestD = d
      best = p
    }
  }
  return best
}

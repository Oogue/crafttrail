import { useQuery } from "@tanstack/react-query"

/** Makati CBD: used when the browser can't or won't share a location. */
export const MAKATI = { lat: 14.5547, lng: 121.0244 }

export type UserLocation = {
  lat: number
  lng: number
  /** "gps" = real position; "fallback" = Makati (denied/unavailable). */
  source: "gps" | "fallback"
}

function locate(): Promise<UserLocation> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator))
      return resolve({ ...MAKATI, source: "fallback" })
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          source: "gps",
        }),
      () => resolve({ ...MAKATI, source: "fallback" }),
      { enableHighAccuracy: false, timeout: 8_000, maximumAge: 60_000 },
    )
  })
}

/** The user's position, asked once per session; refetch() asks again. */
export function useUserLocation() {
  return useQuery({
    queryKey: ["user-location"],
    queryFn: locate,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  })
}

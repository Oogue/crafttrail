import { useQuery } from "@tanstack/react-query"
import { useUserLocation } from "@/hooks/useUserLocation"
import { km, ratingText } from "@/lib/format"
import { supabase } from "@/lib/supabase"
import type { StoreData } from "@/types"
import type { Database } from "@/types/database"

export type StoreResult = Database["public"]["Functions"]["search_stores"]["Returns"][number]

export type StoreFilters = {
  query?: string
  category?: string | null
  maxKm?: number | null
  maxPrice?: number | null
  verifiedOnly?: boolean
}

/** Server-side store search (RPC search_stores), with distance from the user. */
export function useSearchStores(filters: StoreFilters = {}) {
  const location = useUserLocation()
  const here = location.data
  return useQuery({
    queryKey: ["stores", "search", filters, here?.lat, here?.lng],
    enabled: Boolean(here),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("search_stores", {
        p_lat: here!.lat,
        p_lng: here!.lng,
        p_query: filters.query?.trim() || undefined,
        p_category: filters.category ?? undefined,
        p_max_km: filters.maxKm ?? undefined,
        p_max_price: filters.maxPrice ?? undefined,
        p_verified_only: filters.verifiedOnly ?? false,
      })
      if (error) throw error
      return data
    },
  })
}

/** Name and city of one store (for screen headers). */
export function useStoreSummary(storeId: string | null | undefined) {
  return useQuery({
    queryKey: ["store-summary", storeId],
    enabled: Boolean(storeId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("id, name, city, image_url, verification_status")
        .eq("id", storeId!)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

/** Shape a search result for the existing StoreCard component. */
export const toStoreCard = (store: StoreResult): StoreData => ({
  name: store.name,
  place: store.city,
  category: store.specialty || store.category,
  distance: km(store.distance_km),
  rating: ratingText(store.rating),
  image: store.image_url ?? "",
  accent: "",
  verified: store.verification_status === "verified",
})

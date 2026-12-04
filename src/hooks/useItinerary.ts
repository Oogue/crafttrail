import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/auth/authContext"
import { supabase } from "@/lib/supabase"

const key = (userId: string | undefined) => ["itinerary", userId]

/** Next Saturday in Manila as YYYY-MM-DD (today if it is Saturday). */
export function nextSaturday(from = new Date()) {
  const manila = new Date(
    from.toLocaleString("en-US", { timeZone: "Asia/Manila" }),
  )
  const add = (6 - manila.getDay() + 7) % 7
  manila.setDate(manila.getDate() + add)
  return manila.toLocaleDateString("en-CA")
}

/** The signed-in user's trail (latest) with its ordered stops. */
export function useItinerary() {
  const { user } = useAuth()
  return useQuery({
    queryKey: key(user?.id),
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("itineraries")
        .select(
          "id, title, trip_date, start_time, itinerary_stops(id, store_id, position)",
        )
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      if (!data) return null
      return {
        ...data,
        stops: [...data.itinerary_stops].sort(
          (a, b) => a.position - b.position,
        ),
      }
    },
  })
}

type PriceSum = {
  total: number
  count: number
}

/** Average product price per store (for the estimated spend). */
export function useAveragePrices() {
  return useQuery({
    queryKey: ["average-prices"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("store_id, price")
      if (error) throw error
      const sums = new Map<string, PriceSum>()
      for (const p of data) {
        const s = sums.get(p.store_id) ?? { total: 0, count: 0 }
        s.total += p.price
        s.count += 1
        sums.set(p.store_id, s)
      }
      return new Map(
        [...sums].map(([id, s]) => [id, Math.round(s.total / s.count)]),
      )
    },
  })
}

async function ensureItinerary(userId: string) {
  const { data: existing, error } = await supabase
    .from("itineraries")
    .select("id, itinerary_stops(position)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  if (existing) return existing
  const { data, error: insertError } = await supabase
    .from("itineraries")
    .insert({ trip_date: nextSaturday(), start_time: "10:00" })
    .select("id, itinerary_stops(position)")
    .single()
  if (insertError) throw insertError
  return data
}

/** Add a store as the last stop (creates the trail if needed). */
export function useAddStop() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (storeId: string) => {
      const trail = await ensureItinerary(user!.id)
      const next =
        Math.max(-1, ...trail.itinerary_stops.map((s) => s.position)) + 1
      const { error } = await supabase
        .from("itinerary_stops")
        .insert({ itinerary_id: trail.id, store_id: storeId, position: next })
      // Already on the trail is fine.
      if (error && error.code !== "23505") throw error
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key(user?.id) }),
  })
}

export function useRemoveStop() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ stopId, remaining }: StopRemoval) => {
      const { error } = await supabase
        .from("itinerary_stops")
        .delete()
        .eq("id", stopId)
      if (error) throw error
      // Keep positions 0..n-1 in order.
      await Promise.all(
        remaining.map((id, position) =>
          supabase.from("itinerary_stops").update({ position }).eq("id", id),
        ),
      )
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key(user?.id) }),
  })
}

type StopRemoval = {
  stopId: string
  /** Ids of the stops that stay, in their new order. */
  remaining: string[]
}

export function useUpdateTrip() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (changes: TripChanges) => {
      const trail = await ensureItinerary(user!.id)
      const { error } = await supabase
        .from("itineraries")
        .update(changes)
        .eq("id", trail.id)
      if (error) throw error
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key(user?.id) }),
  })
}

type TripChanges = {
  trip_date?: string
  start_time?: string
}

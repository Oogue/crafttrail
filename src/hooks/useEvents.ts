import { useEffect } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/auth/authContext"
import { supabase } from "@/lib/supabase"

/** Upcoming events (past ones hidden), soonest first; spots update live. */
export function useUpcomingEvents() {
  const queryClient = useQueryClient()
  useEffect(() => {
    const channel = supabase
      .channel("events-list")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "events" },
        () => queryClient.invalidateQueries({ queryKey: ["events"] }),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [queryClient])

  return useQuery({
    queryKey: ["events", "upcoming"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select(
          "id, title, type, starts_at, location, capacity, rsvp_count, image_url, store_id, cancelled_at, stores(name)",
        )
        .gte("starts_at", new Date().toISOString())
        .order("starts_at")
      if (error) throw error
      return data
    },
  })
}

/** Event ids the signed-in user is going to. */
export function useMyRsvps() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ["events", "my-rsvps", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("event_rsvps")
        .select("event_id")
        .eq("user_id", user!.id)
      if (error) throw error
      return new Set(data.map((row) => row.event_id))
    },
  })
}

export type RsvpResult = {
  status: "going" | "already_going" | "full" | "started" | "not_found" | "cancelled" | "not_going" | "event_cancelled"
  spots_left?: number
}

/** RSVP or cancel through the locking database functions. */
export function useRsvp() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ eventId, going }: RsvpChange): Promise<RsvpResult> => {
      const { data, error } = going
        ? await supabase.rpc("cancel_rsvp", { p_event_id: eventId })
        : await supabase.rpc("rsvp_event", { p_event_id: eventId })
      if (error) throw error
      return data as RsvpResult
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["events"] }),
  })
}

type RsvpChange = {
  eventId: string
  /** Currently going: true cancels, false joins. */
  going: boolean
}

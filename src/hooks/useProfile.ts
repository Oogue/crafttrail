import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/auth/authContext"
import { supabase } from "@/lib/supabase"

export const profileKey = (userId: string | undefined) => ["profile", userId]

/** The signed-in user's own profile row (RLS: you can only read your own). */
export function useProfile() {
  const { user } = useAuth()
  return useQuery({
    queryKey: profileKey(user?.id),
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select(
          "id, display_name, role, points_balance, interests, avatar_url, shopping_style, location_alerts",
        )
        .eq("id", user!.id)
        .single()
      if (error) throw error
      return data
    },
  })
}

export function useUpdateDisplayName() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (displayName: string) => {
      const { error } = await supabase
        .from("profiles")
        .update({ display_name: displayName })
        .eq("id", user!.id)
      if (error) throw error
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: profileKey(user?.id) }),
  })
}

type Preferences = {
  interests?: string[]
  shopping_style?: "story" | "design"
  location_alerts?: boolean
}

/** Save For You picks, shopping style or the location-alerts toggle. */
export function useUpdatePreferences() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (changes: Preferences) => {
      const { error } = await supabase
        .from("profiles")
        .update(changes)
        .eq("id", user!.id)
      if (error) throw error
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: profileKey(user?.id) }),
  })
}

/** "Juan dela Cruz" -> "Juan"; falls back to an empty string. */
export const firstName = (name: string | undefined) =>
  (name ?? "").trim().split(/\s+/)[0] ?? ""

/** "Juan dela Cruz" -> "JD", "Juan" -> "J". */
export const initials = (name: string | undefined) =>
  (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("")

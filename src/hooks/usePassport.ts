import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { FunctionsHttpError } from "@supabase/supabase-js"
import { useAuth } from "@/auth/authContext"
import { supabase } from "@/lib/supabase"

export const passportKey = (userId: string | undefined) => ["passport", userId]

/**
 * Points, stamps, "x of N" and level from one database function, so the
 * Passport, Profile and Rewards screens can never disagree.
 */
export function usePassportSummary() {
  const { user } = useAuth()
  return useQuery({
    queryKey: passportKey(user?.id),
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("passport_summary").single()
      if (error) throw error
      return data
    },
  })
}

/** Every store, with whether (and when) the user first stamped it. */
export function usePassportStamps() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ["passport-stamps", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const [stores, stamps] = await Promise.all([
        supabase.from("stores").select("id, name").order("name"),
        supabase
          .from("stamps")
          .select("store_id, created_at")
          .eq("user_id", user!.id),
      ])
      if (stores.error) throw stores.error
      if (stamps.error) throw stamps.error
      const first = new Map<string, string>()
      for (const s of stamps.data) {
        const prev = first.get(s.store_id)
        if (!prev || s.created_at < prev) first.set(s.store_id, s.created_at)
      }
      return stores.data
        .map((store) => ({ ...store, stampedAt: first.get(store.id) ?? null }))
        .sort((a, b) =>
          a.stampedAt && b.stampedAt
            ? a.stampedAt.localeCompare(b.stampedAt)
            : a.stampedAt
              ? -1
              : b.stampedAt
                ? 1
                : a.name.localeCompare(b.name),
        )
    },
  })
}

export type ClaimResult = {
  status: "stamped" | "invalid_token" | "already_stamped_today" | "own_store" | "unauthorized" | "error"
  store_id?: string
  store_name?: string
  maker_story_title?: string | null
  maker_story?: string | null
  image_url?: string | null
  points_awarded?: number
  points_balance?: number
}

/** Pull the QR token (64 hex) or manual code out of whatever was scanned/typed. */
export function extractStampCode(raw: string): string {
  const text = raw.trim()
  const token = text.match(/[0-9a-f]{64}/)
  if (token) return token[0]
  const code = text.replace(/[\s-]/g, "").toUpperCase()
  return code
}

/** Claim a stamp through the claim-stamp Edge Function. */
export function useClaimStamp() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (raw: string): Promise<ClaimResult> => {
      const { data, error } = await supabase.functions.invoke("claim-stamp", {
        body: { token: extractStampCode(raw) },
      })
      if (!error) return data as ClaimResult
      // 4xx answers carry a JSON status we want to show (invalid, already…).
      if (error instanceof FunctionsHttpError) {
        try {
          return (await error.context.json()) as ClaimResult
        } catch {
          return { status: "error" }
        }
      }
      throw error
    },
    onSuccess: (result) => {
      if (result.status !== "stamped") return
      queryClient.invalidateQueries({ queryKey: passportKey(user?.id) })
      queryClient.invalidateQueries({ queryKey: ["passport-stamps", user?.id] })
      queryClient.invalidateQueries({ queryKey: ["profile", user?.id] })
      queryClient.invalidateQueries({ queryKey: ["can-review"] })
    },
  })
}

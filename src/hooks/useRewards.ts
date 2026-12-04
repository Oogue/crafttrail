import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/auth/authContext"
import { passportKey } from "@/hooks/usePassport"
import { supabase } from "@/lib/supabase"

/** Active rewards (platform-wide and stores'), cheapest first. */
export function useRewards() {
  return useQuery({
    queryKey: ["rewards"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rewards")
        .select("id, title, note, cost_points, repeatable, store_id")
        .eq("is_active", true)
        .order("cost_points")
      if (error) throw error
      return data
    },
  })
}

/** How many times the signed-in user redeemed each reward (by id). */
export function useMyRedemptions() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ["redemptions", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("redemptions")
        .select("reward_id")
        .eq("user_id", user!.id)
      if (error) throw error
      const counts = new Map<string, number>()
      for (const row of data)
        counts.set(row.reward_id, (counts.get(row.reward_id) ?? 0) + 1)
      return counts
    },
  })
}

export type RedeemResult = {
  status: "redeemed" | "insufficient_points" | "already_redeemed" | "not_found" | "unknown_user"
  points_balance?: number
  points_needed?: number
}

/** Redeem through the redeem_reward function (checks balance server-side). */
export function useRedeemReward() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (rewardId: string): Promise<RedeemResult> => {
      const { data, error } = await supabase.rpc("redeem_reward", {
        p_reward_id: rewardId,
      })
      if (error) throw error
      return data as RedeemResult
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["redemptions", user?.id] })
      queryClient.invalidateQueries({ queryKey: passportKey(user?.id) })
      queryClient.invalidateQueries({ queryKey: ["profile", user?.id] })
    },
  })
}

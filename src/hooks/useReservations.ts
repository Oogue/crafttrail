import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/auth/authContext"
import { supabase } from "@/lib/supabase"

const key = (userId: string | undefined, productId: string | undefined) => [
  "reservation",
  userId,
  productId,
]

/** The signed-in user's open reservation for a product, if any. */
export function useMyReservation(productId: string | undefined) {
  const { user } = useAuth()
  return useQuery({
    queryKey: key(user?.id, productId),
    enabled: Boolean(user && productId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reservations")
        .select("id, quantity, created_at")
        .eq("user_id", user!.id)
        .eq("product_id", productId!)
        .eq("status", "reserved")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

type Reserve = {
  productId: string
  quantity: number
}

/**
 * Save a reservation. The database refuses more than the current stock;
 * reserving does not change stock (Reserve is under review, see PLAN.md).
 */
export function useReserve() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ productId, quantity }: Reserve) => {
      const { error } = await supabase
        .from("reservations")
        .insert({ product_id: productId, quantity })
      if (error) throw error
    },
    onSuccess: (_data, { productId }) =>
      queryClient.invalidateQueries({ queryKey: key(user?.id, productId) }),
  })
}

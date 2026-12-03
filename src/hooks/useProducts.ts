import { useEffect } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/auth/authContext"
import { supabase } from "@/lib/supabase"

export type ProductFilters = {
  category?: string | null
  maxPrice?: number | null
  storeId?: string | null
  giftsOnly?: boolean
}

const listColumns =
  "id, name, price, stock, image_url, category, store_id, stores!inner(id, name, city, verification_status)"

/** Explore grid, filtered on the server. */
export function useProducts(filters: ProductFilters = {}) {
  return useQuery({
    queryKey: ["products", filters],
    queryFn: async () => {
      let query = supabase.from("products").select(listColumns).order("name")
      if (filters.category) query = query.eq("category", filters.category)
      if (filters.maxPrice != null) query = query.lte("price", filters.maxPrice)
      if (filters.storeId) query = query.eq("store_id", filters.storeId)
      if (filters.giftsOnly) query = query.eq("is_gift", true)
      const { data, error } = await query
      if (error) throw error
      return data
    },
  })
}

export const productKey = (id: string | undefined) => ["product", id]

/**
 * One product with its store. Subscribes to Realtime updates for this row,
 * so a seller's stock change shows up on an open product page right away.
 */
export function useProduct(productId: string | undefined) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!productId) return
    const channel = supabase
      .channel(`product-${productId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "products",
          filter: `id=eq.${productId}`,
        },
        () =>
          queryClient.invalidateQueries({ queryKey: productKey(productId) }),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [productId, queryClient])

  return useQuery({
    queryKey: productKey(productId),
    enabled: Boolean(productId),
    staleTime: 0,
    // Safety net if the Realtime socket drops: refresh while the page is open.
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(
          "id, name, price, stock, material, origin, story, lead_time, image_url, category, rating, review_count, store_id, stores!inner(id, name, city, image_url, verification_status)",
        )
        .eq("id", productId!)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

const favoritesKey = (userId: string | undefined) => ["favorites", userId]

/** Product ids the signed-in user has saved. */
export function useFavoriteIds() {
  const { user } = useAuth()
  return useQuery({
    queryKey: favoritesKey(user?.id),
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("favorites")
        .select("product_id")
      if (error) throw error
      return new Set(data.map((row) => row.product_id))
    },
  })
}

type ToggleFavorite = {
  productId: string
  saved: boolean
}

/** Save / unsave a product, updating the heart immediately. */
export function useToggleFavorite() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const key = favoritesKey(user?.id)
  return useMutation({
    mutationFn: async ({ productId, saved }: ToggleFavorite) => {
      const { error } = saved
        ? await supabase.from("favorites").delete().eq("product_id", productId)
        : await supabase.from("favorites").insert({ product_id: productId })
      if (error) throw error
    },
    onMutate: async ({ productId, saved }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<Set<string>>(key)
      const next = new Set(previous)
      if (saved) next.delete(productId)
      else next.add(productId)
      queryClient.setQueryData(key, next)
      return { previous }
    },
    onError: (_err, _vars, context) =>
      queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}

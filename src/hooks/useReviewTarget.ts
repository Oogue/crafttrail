import { useQuery } from "@tanstack/react-query"
import { supabase } from "@/lib/supabase"

export type ReviewTarget = {
  kind: "product" | "store"
  storeId: string
  productId: string | null
  title: string
  subtitle: string
  image: string
}

/** What is being reviewed: one product (?product=) or a store (?store=). */
export function useReviewTarget(
  productId: string | null,
  storeId: string | null,
) {
  return useQuery({
    queryKey: ["review-target", productId, storeId],
    enabled: Boolean(productId || storeId),
    queryFn: async (): Promise<ReviewTarget | null> => {
      if (productId) {
        const { data, error } = await supabase
          .from("products")
          .select("id, name, image_url, stores!inner(id, name, city)")
          .eq("id", productId)
          .maybeSingle()
        if (error) throw error
        if (!data) return null
        return {
          kind: "product",
          storeId: data.stores.id,
          productId: data.id,
          title: data.name,
          subtitle: `${data.stores.name} · ${data.stores.city}`,
          image: data.image_url ?? "",
        }
      }
      const { data, error } = await supabase
        .from("stores")
        .select("id, name, city, image_url")
        .eq("id", storeId!)
        .maybeSingle()
      if (error) throw error
      if (!data) return null
      return {
        kind: "store",
        storeId: data.id,
        productId: null,
        title: data.name,
        subtitle: data.city,
        image: data.image_url ?? "",
      }
    },
  })
}

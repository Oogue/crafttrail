import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/auth/authContext"
import { supabase } from "@/lib/supabase"

export type ReviewScope = {
  storeId: string
  /** null = the whole store (store reviews and reviews of its products). */
  productId: string | null
}

const reviewsKey = (scope: ReviewScope | null) => [
  "reviews",
  scope?.storeId,
  scope?.productId,
]

/** Reviews for a store or a product, newest first, with author names. */
export function useReviews(scope: ReviewScope | null) {
  return useQuery({
    queryKey: reviewsKey(scope),
    enabled: Boolean(scope),
    queryFn: async () => {
      let query = supabase
        .from("reviews")
        .select(
          "id, user_id, store_id, product_id, rating, body, photo_url, verified_visit, created_at, products(name)",
        )
        .eq("store_id", scope!.storeId)
        .order("created_at", { ascending: false })
      if (scope!.productId) query = query.eq("product_id", scope!.productId)
      const { data, error } = await query
      if (error) throw error
      const ids = [...new Set(data.map((r) => r.user_id))]
      const names = new Map<string, string>()
      if (ids.length) {
        const { data: people, error: peopleError } = await supabase.rpc(
          "get_public_profiles",
          { p_ids: ids },
        )
        if (peopleError) throw peopleError
        for (const person of people) names.set(person.id, person.display_name)
      }
      return data.map((r) => ({
        ...r,
        author: names.get(r.user_id) || "Craft Trail visitor",
      }))
    },
  })
}

/** Has the signed-in user stamped this store? (Required to review.) */
export function useCanReview(storeId: string | undefined) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ["can-review", user?.id, storeId],
    enabled: Boolean(user && storeId),
    queryFn: async () => {
      const { count, error } = await supabase
        .from("stamps")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user!.id)
        .eq("store_id", storeId!)
      if (error) throw error
      return (count ?? 0) > 0
    },
  })
}

/** The signed-in user's most recently stamped store (default review target). */
export function useLastStampedStore() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ["last-stamped-store", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stamps")
        .select("store_id")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      return data?.store_id ?? null
    },
  })
}

const PHOTO_BUCKET = "review-photos"

/** Storage path (inside the user's folder) for a public review photo URL. */
const photoPath = (url: string | null | undefined) =>
  url?.split(`/object/public/${PHOTO_BUCKET}/`)[1] ?? null

export type ReviewInput = {
  scope: ReviewScope
  existingId: string | null
  existingPhotoUrl: string | null
  rating: number
  body: string
  /** New photo to upload, null = keep existing, "remove" = delete it. */
  photo: File | null | "remove"
}

/** Create or update the user's one review for a store/product. */
export function useSaveReview() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: ReviewInput) => {
      let photoUrl = input.photo === "remove" ? null : input.existingPhotoUrl
      let uploaded: string | null = null
      if (input.photo instanceof File) {
        const ext = input.photo.type.split("/")[1] ?? "jpg"
        uploaded = `${user!.id}/${crypto.randomUUID()}.${ext}`
        const { error } = await supabase.storage
          .from(PHOTO_BUCKET)
          .upload(uploaded, input.photo, { contentType: input.photo.type })
        if (error) throw error
        photoUrl = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(uploaded)
          .data.publicUrl
      }
      const fields = {
        rating: input.rating,
        body: input.body.trim(),
        photo_url: photoUrl,
      }
      const { error } = input.existingId
        ? await supabase
            .from("reviews")
            .update(fields)
            .eq("id", input.existingId)
        : await supabase.from("reviews").insert({
            ...fields,
            store_id: input.scope.storeId,
            product_id: input.scope.productId,
          })
      if (error) {
        if (uploaded)
          await supabase.storage.from(PHOTO_BUCKET).remove([uploaded])
        throw error
      }
      // The old photo is no longer used.
      const old = photoPath(input.existingPhotoUrl)
      if (old && photoUrl !== input.existingPhotoUrl) {
        await supabase.storage.from(PHOTO_BUCKET).remove([old])
      }
    },
    onSuccess: () => invalidateAfterReview(queryClient),
  })
}

export function useDeleteReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, photoUrl }: ReviewDeletion) => {
      const { error } = await supabase.from("reviews").delete().eq("id", id)
      if (error) throw error
      const path = photoPath(photoUrl)
      if (path) await supabase.storage.from(PHOTO_BUCKET).remove([path])
    },
    onSuccess: () => invalidateAfterReview(queryClient),
  })
}

type ReviewDeletion = {
  id: string
  photoUrl: string | null
}

// Ratings are recalculated in the database; refresh everything that shows them.
function invalidateAfterReview(queryClient: ReturnType<typeof useQueryClient>) {
  for (const key of [
    "reviews",
    "product",
    "products",
    "stores",
    "review-target",
  ]) {
    queryClient.invalidateQueries({ queryKey: [key] })
  }
}

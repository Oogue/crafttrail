import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/auth/authContext"
import { supabase } from "@/lib/supabase"

export const myStoreKey = (userId: string | undefined) => ["my-store", userId]

/** The signed-in seller's store, or null if they have not created one. */
export function useMyStore() {
  const { user } = useAuth()
  return useQuery({
    queryKey: myStoreKey(user?.id),
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select(
          "id, name, description, category, specialty, city, province, verification_status, verification_submitted_at, image_url, lat, lng",
        )
        .eq("owner_id", user!.id)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

export type NewStore = {
  name: string
  category: string
  city: string
  province: string
  description: string
  lat: number
  lng: number
}

/**
 * Create the seller's one store. The database sets verification_status
 * to 'not_submitted' and creates the QR token; RLS requires role = seller
 * and owner_id = the signed-in user; a unique constraint allows one store.
 */
export function useCreateStore() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (store: NewStore) => {
      const { error } = await supabase.from("stores").insert({
        owner_id: user!.id,
        name: store.name,
        category: store.category,
        specialty: store.category,
        city: store.city,
        province: store.province,
        description: store.description,
        location: `SRID=4326;POINT(${store.lng} ${store.lat})`,
      })
      if (error) throw error
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: myStoreKey(user?.id) }),
  })
}

const verificationLabels = {
  not_submitted: "Not submitted",
  pending: "Pending review",
  verified: "Verified",
} as const

export const verificationLabel = (
  status: keyof typeof verificationLabels | undefined,
) => (status ? verificationLabels[status] : "")

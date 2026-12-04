import { useEffect } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/auth/authContext"
import { myStoreKey, useMyStore } from "@/hooks/useMyStore"
import { supabase } from "@/lib/supabase"

const STORE_MEDIA = "store-media"
const VERIFICATION = "verification-photos"

/** Upload a (resized) image into the store's own folder; returns its public URL. */
async function uploadStoreImage(storeId: string, folder: string, file: File) {
  const path = `${storeId}/${folder}/${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage
    .from(STORE_MEDIA)
    .upload(path, file, { contentType: file.type || "image/jpeg" })
  if (error) throw error
  return supabase.storage.from(STORE_MEDIA).getPublicUrl(path).data.publicUrl
}

/** Storage path for a public store-media URL (to remove replaced images). */
const storeMediaPath = (url: string | null | undefined) =>
  url?.split(`/object/public/${STORE_MEDIA}/`)[1] ?? null

// ---------------------------------------------------------------- Store

export type StoreChanges = {
  name: string
  description: string
  category: string
  city: string
  province: string
  lat: number
  lng: number
  cover: File | null
}

/** Edit the seller's store (name, description, category, pin, cover photo). */
export function useUpdateStore() {
  const { user } = useAuth()
  const store = useMyStore()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (changes: StoreChanges) => {
      const current = store.data!
      let imageUrl = current.image_url
      if (changes.cover)
        imageUrl = await uploadStoreImage(current.id, "cover", changes.cover)
      const { error } = await supabase
        .from("stores")
        .update({
          name: changes.name,
          description: changes.description,
          category: changes.category,
          specialty: changes.category,
          city: changes.city,
          province: changes.province,
          location: `SRID=4326;POINT(${changes.lng} ${changes.lat})`,
          image_url: imageUrl,
        })
        .eq("id", current.id)
      if (error) throw error
      const old = storeMediaPath(current.image_url)
      if (changes.cover && old)
        await supabase.storage.from(STORE_MEDIA).remove([old])
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: myStoreKey(user?.id) })
      queryClient.invalidateQueries({ queryKey: ["stores"] })
    },
  })
}

// ---------------------------------------------------------------- Products

const sellerProductsKey = (storeId: string | undefined) => [
  "seller-products",
  storeId,
]

/** The seller's active (not archived) products. */
export function useSellerProducts() {
  const store = useMyStore()
  const storeId = store.data?.id
  return useQuery({
    queryKey: sellerProductsKey(storeId),
    enabled: Boolean(storeId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(
          "id, name, price, stock, material, origin, story, lead_time, image_url, category, is_gift",
        )
        .eq("store_id", storeId!)
        .is("archived_at", null)
        .order("created_at", { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export type ProductInput = {
  id: string | null
  name: string
  category: string
  price: number
  stock: number
  material: string
  origin: string
  story: string
  leadTime: string
  isGift: boolean
  photo: File | null
  existingImageUrl: string | null
}

export function useSaveProduct() {
  const store = useMyStore()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: ProductInput) => {
      const storeId = store.data!.id
      let imageUrl = input.existingImageUrl
      if (input.photo)
        imageUrl = await uploadStoreImage(storeId, "products", input.photo)
      const fields = {
        name: input.name,
        category: input.category,
        price: input.price,
        stock: input.stock,
        material: input.material,
        origin: input.origin,
        story: input.story,
        lead_time: input.leadTime,
        is_gift: input.isGift,
        image_url: imageUrl,
      }
      const { error } = input.id
        ? await supabase.from("products").update(fields).eq("id", input.id)
        : await supabase
            .from("products")
            .insert({ ...fields, store_id: storeId })
      if (error) throw error
      const old = storeMediaPath(input.existingImageUrl)
      if (input.photo && old)
        await supabase.storage.from(STORE_MEDIA).remove([old])
    },
    onSuccess: () => invalidateProducts(queryClient),
  })
}

/** "Remove": archive (hidden from buyers; reviews and favorites kept). */
export function useArchiveProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (productId: string) => {
      const { error } = await supabase
        .from("products")
        .update({ archived_at: new Date().toISOString() })
        .eq("id", productId)
      if (error) throw error
    },
    onSuccess: () => invalidateProducts(queryClient),
  })
}

function invalidateProducts(queryClient: ReturnType<typeof useQueryClient>) {
  for (const key of [
    "seller-products",
    "products",
    "product",
    "stores",
    "seller-dashboard",
  ]) {
    queryClient.invalidateQueries({ queryKey: [key] })
  }
}

// ---------------------------------------------------------------- Events

/** The seller's events from today on (including cancelled ones). */
export function useSellerEvents() {
  const store = useMyStore()
  const storeId = store.data?.id
  return useQuery({
    queryKey: ["seller-events", storeId],
    enabled: Boolean(storeId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select(
          "id, title, type, starts_at, location, capacity, rsvp_count, cancelled_at",
        )
        .eq("store_id", storeId!)
        .gte("starts_at", new Date(Date.now() - 86_400_000).toISOString())
        .order("starts_at")
      if (error) throw error
      return data
    },
  })
}

/** Manila date + time from a form → UTC timestamp. */
export const manilaToIso = (date: string, time: string) =>
  new Date(`${date}T${time}:00+08:00`).toISOString()

/** UTC timestamp → Manila date and time for a form. */
export function isoToManila(iso: string) {
  const d = new Date(iso)
  return {
    date: d.toLocaleDateString("en-CA", { timeZone: "Asia/Manila" }),
    time: d.toLocaleTimeString("en-GB", {
      timeZone: "Asia/Manila",
      hour: "2-digit",
      minute: "2-digit",
    }),
  }
}

export type EventInput = {
  id: string | null
  title: string
  type: string
  date: string
  time: string
  capacity: number
  location: string
}

export function useSaveEvent() {
  const store = useMyStore()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: EventInput) => {
      const fields = {
        title: input.title,
        type: input.type,
        starts_at: manilaToIso(input.date, input.time),
        capacity: input.capacity,
        location: input.location,
      }
      const { error } = input.id
        ? await supabase.from("events").update(fields).eq("id", input.id)
        : await supabase
            .from("events")
            .insert({
              ...fields,
              store_id: store.data!.id,
              image_url: store.data!.image_url,
            })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["seller-events"] })
      queryClient.invalidateQueries({ queryKey: ["events"] })
    },
  })
}

/** Cancel an event: the row stays, marked cancelled. */
export function useCancelEvent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (eventId: string) => {
      const { error } = await supabase
        .from("events")
        .update({ cancelled_at: new Date().toISOString() })
        .eq("id", eventId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["seller-events"] })
      queryClient.invalidateQueries({ queryKey: ["events"] })
    },
  })
}

// ---------------------------------------------------------------- QR code

/** The store's QR token and 8-character manual code (owner only, RLS). */
export function useStoreCode() {
  const store = useMyStore()
  const storeId = store.data?.id
  return useQuery({
    queryKey: ["store-code", storeId],
    enabled: Boolean(storeId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_qr_tokens")
        .select("manual_code")
        .eq("store_id", storeId!)
        .single()
      if (error) throw error
      return data.manual_code
    },
  })
}

// ---------------------------------------------------------------- Verification

/** The latest verification submission for the seller's store (if any). */
export function useLatestVerification() {
  const store = useMyStore()
  const storeId = store.data?.id
  return useQuery({
    queryKey: ["verification", storeId],
    enabled: Boolean(storeId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("store_verifications")
        .select(
          "id, maker_name, made_in, status, review_note, created_at, reviewed_at",
        )
        .eq("store_id", storeId!)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

export type VerificationInput = {
  makerName: string
  madeIn: string
  photo: File
}

/** Upload the workshop photo (private bucket) and submit for review. */
export function useSubmitVerification() {
  const { user } = useAuth()
  const store = useMyStore()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: VerificationInput) => {
      const storeId = store.data!.id
      const path = `${storeId}/${crypto.randomUUID()}.jpg`
      const up = await supabase.storage
        .from(VERIFICATION)
        .upload(path, input.photo, {
          contentType: input.photo.type || "image/jpeg",
        })
      if (up.error) throw up.error
      const { error } = await supabase.rpc("submit_store_verification", {
        p_maker_name: input.makerName,
        p_made_in: input.madeIn,
        p_photo_url: path,
      })
      if (error) {
        await supabase.storage.from(VERIFICATION).remove([path])
        throw error
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: myStoreKey(user?.id) })
      queryClient.invalidateQueries({ queryKey: ["verification"] })
    },
  })
}

// ---------------------------------------------------------------- Dashboard

type DailyScans = {
  day: string
  scans: number
}

export type DashboardStats = {
  scans: number
  visitors: number
  scans_prev_week: number
  daily_scans: DailyScans[]
  points_redeemed: number
  new_reviews: number
  unread_messages: number
  low_stock_product_id: string | null
  low_stock_name: string | null
  low_stock: number | null
}

/** Dashboard numbers; updates live on new stamps, messages and products. */
export function useSellerDashboard() {
  const store = useMyStore()
  const storeId = store.data?.id
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!storeId) return
    const refresh = () =>
      queryClient.invalidateQueries({ queryKey: ["seller-dashboard"] })
    const channel = supabase
      .channel(`dashboard-${storeId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "stamps",
          filter: `store_id=eq.${storeId}`,
        },
        refresh,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        refresh,
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "products",
          filter: `store_id=eq.${storeId}`,
        },
        refresh,
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [storeId, queryClient])

  return useQuery({
    queryKey: ["seller-dashboard", storeId],
    enabled: Boolean(storeId),
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("seller_dashboard_stats")
      if (error) throw error
      return data as unknown as DashboardStats
    },
  })
}

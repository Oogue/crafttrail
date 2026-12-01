import { createContext, useContext } from "react"
import type { EventData, ProductData, VerificationStatus } from "@/types"

/**
 * Temporary client-side state that used to live in App.tsx.
 * Replaced screen by screen with Supabase queries in Phase 4.
 */
export type AppState = {
  points: number
  setPoints: (points: number) => void
  stamps: number
  hasScanned: boolean
  claimStamp: () => void
  products: ProductData[]
  setProducts: (products: ProductData[]) => void
  events: EventData[]
  setEvents: (events: EventData[]) => void
  verification: VerificationStatus
  setVerification: (status: VerificationStatus) => void
  toastMessage: string
  toast: (message: string) => void
}

export const AppStateContext = createContext<AppState | null>(null)

export function useAppState() {
  const state = useContext(AppStateContext)
  if (!state)
    throw new Error("useAppState must be used inside AppStateProvider")
  return state
}

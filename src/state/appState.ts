import { createContext, useContext } from "react"

/**
 * App-wide UI state. All data comes from Supabase (TanStack Query hooks);
 * only the toast message lives here.
 */
export type AppState = {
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

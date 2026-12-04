import { createContext, useContext } from "react"
import type { Session, User } from "@supabase/supabase-js"

export type AuthState = {
  /** True until the stored session has been read on first load. */
  loading: boolean
  session: Session | null
  user: User | null
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error("useAuth must be used inside AuthProvider")
  return auth
}

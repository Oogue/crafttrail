import { useNavigate } from "react-router"
import { paths } from "@/lib/paths"
import { supabase } from "@/lib/supabase"

/**
 * Sign out deliberately: go to /login first (marked so the login screen does
 * not bounce back while the session ends, and so no "return to" page is
 * remembered), then end the session. AuthProvider clears cached data.
 */
export function useSignOut() {
  const navigate = useNavigate()
  const signOut = async () => {
    navigate(paths.login, { replace: true, state: { signingOut: true } })
    await supabase.auth.signOut()
  }
  return { signOut }
}

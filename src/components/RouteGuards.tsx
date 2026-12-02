import { useEffect } from "react"
import { Navigate, Outlet, useLocation } from "react-router"
import { useAuth } from "@/auth/authContext"
import { LoadingScreen } from "@/components/LoadingScreen"
import { useMyStore } from "@/hooks/useMyStore"
import { useProfile } from "@/hooks/useProfile"
import { paths } from "@/lib/paths"
import { useAppState } from "@/state/appState"

/** Signed-out users go to /login and come back here after signing in. */
export function RequireAuth() {
  const { loading, user } = useAuth()
  const location = useLocation()
  if (loading) return <LoadingScreen />
  if (!user) {
    return (
      <Navigate
        to={paths.login}
        replace
        state={{ from: location.pathname + location.search }}
      />
    )
  }
  return <Outlet />
}

/** /seller/* is for sellers only. Buyers are sent to the map. */
export function RequireSeller() {
  const profile = useProfile()
  if (profile.isPending) return <LoadingScreen />
  if (profile.data?.role !== "seller") return <BuyerBlocked />
  return <Outlet />
}

function BuyerBlocked() {
  const { toast } = useAppState()
  useEffect(() => {
    toast("The seller area is for store owners")
  }, [toast])
  return <Navigate to={paths.map} replace />
}

/** Sellers without a store finish onboarding first. */
export function RequireStore() {
  const store = useMyStore()
  if (store.isPending) return <LoadingScreen />
  if (!store.data) return <Navigate to={paths.seller.onboarding} replace />
  return <Outlet />
}

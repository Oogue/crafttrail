import { Suspense, useEffect } from "react"
import { Outlet, useLocation } from "react-router"
import { Check } from "lucide-react"
import { BottomNav } from "@/components/BottomNav"
import { LoadingScreen } from "@/components/LoadingScreen"
import { SellerBottomNav } from "@/components/SellerBottomNav"
import { isBarePath, isSellerPath } from "@/lib/paths"
import { useAppState } from "@/state/appState"

/** Desktop stage + phone frame. Seller routes get the seller nav. */
export function AppShell() {
  const location = useLocation()
  const { toastMessage } = useAppState()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" })
  }, [location.key])

  return (
    <div className="app-stage">
      <div className="desktop-note">
        <span>CRAFT TRAIL</span>
        <h2>
          Find the hands
          <br />
          behind the craft.
        </h2>
        <p>
          A mobile companion for discovering Filipino makers, meaningful
          objects, and the stories woven into them.
        </p>
        <div className="desktop-pattern" />
      </div>
      <div className="phone-shell">
        <Suspense fallback={<LoadingScreen />}>
          <Outlet />
        </Suspense>
        {isBarePath(location.pathname) ? null : isSellerPath(
            location.pathname,
          ) ? (
          <SellerBottomNav />
        ) : (
          <BottomNav />
        )}
        {toastMessage && (
          <div className="toast" role="status" aria-live="polite">
            <Check size={17} />
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  )
}

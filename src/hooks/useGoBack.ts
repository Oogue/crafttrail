import { useLocation, useNavigate } from "react-router"

/**
 * Go back one history entry, or to `fallback` when the page was opened
 * directly (no in-app history to return to).
 */
export function useGoBack() {
  const navigate = useNavigate()
  const location = useLocation()
  return (fallback: string) => {
    if (location.key !== "default") navigate(-1)
    else navigate(fallback, { replace: true })
  }
}

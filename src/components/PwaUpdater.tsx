import { useEffect, useRef } from "react"
import { useLocation } from "react-router"
import { registerSW } from "virtual:pwa-register"

const HOUR = 60 * 60 * 1000

let registered = false
let updateReady = false

function register() {
  if (registered || !("serviceWorker" in navigator)) return
  registered = true

  // A new deploy's worker takes over by itself (skipWaiting + clientsClaim).
  // Only a page that was already controlled is on an old version then; the
  // very first install also changes the controller but needs no reload.
  if (navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      updateReady = true
    })
  }

  registerSW({
    // Register now (this runs after the first render) instead of waiting
    // for window "load", which slow third-party files can delay.
    immediate: true,
    // Don't reload mid-task; PwaUpdater reloads on the next screen change.
    onNeedReload() {},
    onRegisteredSW(_url, reg) {
      if (!reg) return
      // Look for a new deploy when the app comes back into view and hourly.
      const check = () => {
        if (navigator.onLine) reg.update().catch(() => {})
      }
      setInterval(check, HOUR)
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") check()
      })
    },
  })
}

/**
 * Registers the service worker. When a new version has taken over, the page
 * reloads into it on the next screen change, so nobody loses what they are
 * typing and nobody stays on a stale version.
 */
export function PwaUpdater() {
  const { pathname } = useLocation()
  const lastPath = useRef(pathname)

  useEffect(register, [])

  useEffect(() => {
    if (pathname === lastPath.current) return
    lastPath.current = pathname
    if (updateReady) window.location.reload()
  }, [pathname])

  return null
}

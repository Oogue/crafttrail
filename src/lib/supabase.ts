import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/database"

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !publishableKey) {
  throw new Error(
    "Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env.local.",
  )
}

/** Give up on a hung request so the UI can show an error instead of waiting forever. */
const REQUEST_TIMEOUT_MS = 20_000

function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit = {}) {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout
  return fetch(input, { ...init, signal })
}

/**
 * Browser client. Only the project URL and the publishable key ever reach
 * the browser; RLS decides what each signed-in user can do. The session is
 * persisted in localStorage, so a refresh keeps the user signed in.
 */
export const supabase = createClient<Database>(url, publishableKey, {
  auth: { persistSession: true, autoRefreshToken: true },
  global: { fetch: fetchWithTimeout },
})

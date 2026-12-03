/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string
  /** Public app address for store QR links; falls back to the current origin. */
  readonly VITE_SITE_URL?: string
  /** "1" only in builds made by npm run e2e (exposes a scan hook). */
  readonly VITE_E2E?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string
  /** Public app address for store QR links; falls back to the current origin. */
  readonly VITE_SITE_URL?: string
  /** MapLibre style JSON URL from a tile provider; unset = OpenStreetMap. */
  readonly VITE_MAP_STYLE_URL?: string
  /** "1" only in builds made by npm run e2e (exposes a scan hook). */
  readonly VITE_E2E?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

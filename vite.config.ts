import { fileURLToPath, URL } from "node:url"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { VitePWA } from "vite-plugin-pwa"

// Stamped into index.html so a deploy is identifiable (and the service
// worker sees a changed index.html on every deploy).
const APP_VERSION =
  process.env.APP_VERSION ??
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ??
  new Date().toISOString()

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    {
      name: "app-version",
      transformIndexHtml: () => [
        {
          tag: "meta",
          attrs: { name: "app-version", content: APP_VERSION },
          injectTo: "head",
        },
      ],
    },
    react(),
    tailwindcss(),
    VitePWA({
      // A new version installs and takes over in the background
      // (skipWaiting + clientsClaim); PwaUpdater reloads into it on the next
      // screen change, so no half-typed form is lost.
      registerType: "autoUpdate",
      injectRegister: false,
      includeAssets: ["icons/favicon-64.png", "icons/apple-touch-icon.png"],
      manifest: {
        name: "Craft Trail",
        short_name: "Craft Trail",
        description:
          "Discover Filipino craft makers, collect passport stamps and plan a craft trail.",
        lang: "en",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        theme_color: "#173f35",
        background_color: "#f7f2e8",
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icons/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // Offline app shell only: the app's own HTML, JS, CSS and icons.
        globPatterns: ["**/*.{html,js,css,png,svg,webmanifest}"],
        // Big optional libraries load from the network when first used.
        globIgnores: ["**/maplibre-*.js", "**/qr-scanner-*.js"],
        navigateFallback: "/index.html",
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        // No runtimeCaching: Supabase (API, auth, storage, realtime), map
        // tiles and fonts are never cached by the service worker.
        runtimeCaching: [],
      },
    }),
  ],
  build: {
    // MapLibre (~1 MB) is one library that can't be split further; it is
    // loaded only by the map screens, so allow that chunk size. Both heavy
    // libraries get named chunks so the service worker can skip them.
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "maplibre",
              test: /node_modules[\\/]maplibre-gl[\\/].*\.[cm]?js$/,
            },
            {
              name: "qr-scanner",
              test: /node_modules[\\/]html5-qrcode[\\/].*\.[cm]?js$/,
            },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
})

// PWA check (npm run test:pwa). Builds the app twice and checks that:
// - the service worker serves the app shell (also offline),
// - sign-in, sign-out and every Supabase request bypass the service worker,
// - after a second build ("new deploy") an open tab moves to the new version.
// Uses the QA Buyer demo account read-only (sign in + sign out only).
import { spawn, execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { BASE, launch, newPage, outDir, reporter, sleep, env } from "./lib.mjs"

// Run with E2E_BASE_URL=http://localhost:4174 (npm run test:pwa does).
const PORT = new URL(BASE).port
const OUT_DIR = "dist-pwa"
const SUPABASE = new URL(env.VITE_SUPABASE_URL).host

function build(version) {
  execFileSync("npx", ["vite", "build", "--outDir", OUT_DIR], {
    stdio: "ignore",
    env: { ...process.env, APP_VERSION: version },
  })
}

async function serve() {
  // Own process group, so stop() ends vite itself and not only npx.
  const server = spawn("npx", ["vite", "preview", "--outDir", OUT_DIR, "--port", String(PORT), "--strictPort"], {
    stdio: "ignore",
    detached: true,
  })
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(BASE)).ok) return server
    } catch {}
    await sleep(250)
  }
  throw new Error("preview server did not start")
}

function kill(server) {
  try {
    process.kill(-server.pid)
  } catch {}
}

async function stop(server) {
  kill(server)
  for (let i = 0; i < 40; i++) {
    try {
      await fetch(BASE)
    } catch {
      return
    }
    await sleep(250)
  }
}

const t = reporter("pwa")
const dir = outDir("pwa")
fs.rmSync(OUT_DIR, { recursive: true, force: true })
build("pwa-v1")
let server = await serve()
const browser = await launch()

try {
  const p = await newPage(browser)
  const { page } = p
  const version = () => page.$eval('meta[name="app-version"]', (m) => m.content).catch(() => null)
  const responses = []
  page.on("response", (r) => responses.push({ url: r.url(), sw: r.fromServiceWorker(), status: r.status() }))

  // 1. First visit installs the worker; the next load is controlled by it.
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle2" })
  await page.evaluate(() => navigator.serviceWorker.ready)
  responses.length = 0
  await page.reload({ waitUntil: "networkidle2" })
  const controlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller))
  t.check(controlled, "service worker controls the page after install")
  t.check((await version()) === "pwa-v1", "first build is served", await version())
  const manifest = await (await fetch(`${BASE}/manifest.webmanifest`)).json()
  t.check(
    manifest.name === "Craft Trail" && manifest.theme_color === "#173f35" && manifest.icons.length === 3,
    "manifest has name, theme color and icons",
  )
  const shell = responses.filter((r) => r.url.startsWith(BASE) && /\.(js|css)$|\/login$/.test(new URL(r.url).pathname))
  t.check(shell.length > 0 && shell.every((r) => r.sw), "app shell (HTML, JS, CSS) comes from the service worker")

  // 2. Sign in and out: Supabase traffic must never come from the worker.
  responses.length = 0
  await p.signIn(env.TEST_QA_EMAIL, env.TEST_QA_PASSWORD)
  t.check(p.pathname() !== "/login", "signed in with the service worker active", p.pathname())
  await p.goto("/explore")
  await p.waitFor(() => responses.some((r) => r.url.includes("/rest/v1/")), 20_000)
  await p.signOut()
  const supa = responses.filter((r) => new URL(r.url).host === SUPABASE)
  const auth = supa.filter((r) => r.url.includes("/auth/v1/"))
  const rest = supa.filter((r) => r.url.includes("/rest/v1/"))
  t.check(auth.length >= 2, "sign-in and sign-out reached Supabase Auth", `${auth.length} auth responses`)
  t.check(rest.length > 0, "data requests reached Supabase", `${rest.length} REST responses`)
  t.check(supa.every((r) => !r.sw), "no Supabase response came from the service worker", `${supa.length} checked`)
  const cacheKeys = await page.evaluate(async () => {
    const keys = []
    for (const name of await caches.keys()) {
      for (const req of await (await caches.open(name)).keys()) keys.push(req.url)
    }
    return keys
  })
  t.check(
    cacheKeys.length > 0 && cacheKeys.every((u) => u.startsWith(BASE)),
    "caches hold only the app's own files",
    `${cacheKeys.length} cached files`,
  )
  t.check(!cacheKeys.some((u) => /maplibre-|qr-scanner-/.test(u)), "heavy libraries are not precached")

  // 3. Offline: the app shell still opens.
  await page.setOfflineMode(true)
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" }).catch(() => {})
  const offlineShell = await p.waitFor(() => p.count('input[aria-label="Email"], .phone-shell'), 15_000)
  t.check(offlineShell, "app shell opens offline")
  await page.screenshot({ path: path.join(dir, "offline-shell.png") })
  await page.setOfflineMode(false)

  // 4. A new deploy: the open tab picks it up.
  await stop(server)
  build("pwa-v2")
  server = await serve()
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle2" })
  const loadedAs = await version()
  await page.evaluate(() => (window.__sameDocument = true))
  // The new version downloads and takes over in the background.
  const cached = await p.waitFor(
    () =>
      page.evaluate(async () => {
        const res = await caches.match("/index.html", { ignoreSearch: true })
        return Boolean(res && (await res.text()).includes("pwa-v2"))
      }),
    30_000,
  )
  t.check(cached, "new version downloads in the background")
  await sleep(2_000)
  const sameDoc = await page.evaluate(() => window.__sameDocument === true).catch(() => false)
  t.check(sameDoc, "no surprise reload while on a screen", `page loaded as ${loadedAs}`)
  // The next screen change moves the tab to the new version.
  let v2 = (await version()) === "pwa-v2"
  for (let i = 0; i < 5 && !v2; i++) {
    await page
      .evaluate(() => {
        // Signed out, so /explore redirects back to /login: a screen change.
        history.pushState({}, "", "/explore")
        dispatchEvent(new PopStateEvent("popstate"))
      })
      .catch(() => {})
    v2 = await p.waitFor(async () => (await version()) === "pwa-v2", 3_000)
  }
  t.check(v2, "open tab moves to the new version on the next screen change", await version())
  // A fresh tab also gets the new version straight away.
  const p2 = await newPage(browser)
  await p2.page.goto(`${BASE}/login`, { waitUntil: "networkidle2" })
  const fresh = await p2.page.$eval('meta[name="app-version"]', (m) => m.content)
  t.check(fresh === "pwa-v2", "a new visit gets the new version", fresh)
  t.check(p.errors.length === 0, "no page errors", p.errors.join(" | "))
} finally {
  await browser.close()
  kill(server)
  fs.rmSync(OUT_DIR, { recursive: true, force: true })
}
console.log(`screenshots: ${dir}`)
process.exit(t.finish() ? 1 : 0)

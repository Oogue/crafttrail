// Batch 4A: Map, Explore, product detail, Search against real data.
// Reads demo data only. One product's stock is changed by the seller and
// restored; Mara's favourite is toggled and restored.
import { createClient } from "@supabase/supabase-js"
import { DESKTOP, PHONE, env, newPage, outDir, reporter, sleep } from "./lib.mjs"
import { withNetworkRetry } from "../scripts/lib/testRun.mjs"

const ID = {
  habi: "b1000000-0000-4000-8000-000000000001",
  amihan: "b1000000-0000-4000-8000-000000000004",
  inabel: "c1000000-0000-4000-8000-000000000001",
}
// BGC, not the Makati fallback, so real GPS and fallback distances differ.
const BGC = { latitude: 14.5509, longitude: 121.0503 }

const haversineKm = (a, b) => {
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(h))
}

async function setRange(page, label, value) {
  await page.$eval(
    `input[aria-label="${label}"]`,
    (el, v) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, v)
      el.dispatchEvent(new Event("input", { bubbles: true }))
    },
    String(value),
  )
}

export async function run(browser) {
  const dir = outDir("discovery")
  const r = reporter("discovery")
  const api = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false },
  })
  // search_stores is for signed-in users only, so the API client signs in.
  await withNetworkRetry(() =>
    api.auth.signInWithPassword({ email: env.TEST_MARA_EMAIL, password: env.TEST_MARA_PASSWORD }),
  )
  const { data: dbStores } = await withNetworkRetry(() =>
    api.from("stores").select("id, name, category"),
  )

  // ---------------------------------------------------------------- Map (GPS)
  const p = await newPage(browser, { geolocation: BGC })
  const { page } = p
  await page.evaluateOnNewDocument(() => {
    window.__opened = []
    window.open = (url) => {
      window.__opened.push(String(url))
      return null
    }
  })
  let tiles = 0
  page.on("response", (res) => {
    if (res.url().includes("tile.openstreetmap.org") && res.status() === 200) tiles++
  })
  await p.signIn(env.TEST_MARA_EMAIL, env.TEST_MARA_PASSWORD)
  await p.goto("/")
  await page.waitForSelector(".map-pin", { timeout: 30_000 })
  await p.waitFor(() => tiles > 0, 30_000)
  await sleep(1500)
  r.check(tiles > 0, "OpenStreetMap tiles load", `${tiles} tiles`)
  const attribution = await page.$eval(".maplibregl-ctrl-attrib", (el) => ({
    text: el.textContent,
    visible: el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== "hidden",
  }))
  r.check(attribution.visible && attribution.text.includes("OpenStreetMap"), "OSM attribution is visible", attribution.text.trim())
  r.check((await p.count(".map-pin")) === dbStores.length, "one pin per store in the database", `${await p.count(".map-pin")} pins / ${dbStores.length} stores`)

  // Nearest store first, with a real distance from the BGC position
  const first = await p.text(".map-preview h3")
  const distText = await p.text(".map-preview .meta-row span")
  const { data: firstStore } = await withNetworkRetry(() =>
    api.rpc("search_stores", { p_lat: BGC.latitude, p_lng: BGC.longitude }).limit(1).single(),
  )
  r.check(first === firstStore?.name, "preview shows the nearest store", `${first}`)
  const expected = haversineKm({ lat: BGC.latitude, lng: BGC.longitude }, { lat: firstStore.lat, lng: firstStore.lng })
  const shown = parseFloat(distText)
  r.check(Math.abs(shown - expected) <= 0.15, "distance is computed from the user's position", `${distText} (expected ≈ ${expected.toFixed(2)} km)`)
  await p.shot(dir, "01-map-gps")
  await p.shot(dir, "01b-map-gps-phone", PHONE)

  // Category chips filter the pins
  for (const chip of ["Textiles", "Pottery", "Homeware"]) {
    await p.clickText(".chip", chip)
    const want = dbStores.filter((s) => s.category === chip).length
    const got = await p.waitFor(async () => ((await p.count(".map-pin")) === want ? want : 0), 20_000)
    r.check(got === want, `"${chip}" chip shows only ${chip} stores`, `${await p.count(".map-pin")} pins`)
  }
  await p.shot(dir, "02-map-homeware-chip")
  await p.clickText(".chip", "All crafts")
  await p.waitFor(async () => (await p.count(".map-pin")) === dbStores.length)

  // Selecting a pin + Directions
  await page.click('[aria-label="Select Amihan Studio"]')
  r.check((await p.waitText(".map-preview h3", "Amihan")) === "Amihan Studio", "tapping a pin selects that store")
  r.check(!(await page.$(".map-preview .verified")), "unverified store has no \"Verified maker\" line")
  await p.clickText(".map-preview button", "Directions")
  const opened = await page.evaluate(() => window.__opened.at(-1))
  r.check(opened === "https://www.google.com/maps/dir/?api=1&destination=14.6458,121.0611", "Directions opens Google Maps with the store coordinates", opened)
  await p.shot(dir, "03-map-selected-amihan")

  // Card opens Explore for that store
  await page.click('[aria-label="Select Habi at Kultura"]')
  await p.waitText(".map-preview h3", "Habi")
  await page.click(".map-preview .store-card")
  await p.waitPath("/explore")
  r.check(p.search() === `?store=${ID.habi}`, "store card opens Explore for that store", p.search())
  r.check((await p.waitText(".header-copy p", "Habi")) === "Pieces from Habi at Kultura", "Explore says whose pieces these are")
  await p.waitFor(async () => (await p.count(".product-card")) > 0)
  r.check((await p.count(".product-card")) === 1, "only that store's pieces are shown", `${await p.count(".product-card")}`)

  // ---------------------------------------------------------------- Explore
  await p.goto("/explore")
  await p.waitFor(async () => (await p.count(".product-card")) === 4)
  r.check((await p.count(".product-card")) === 4, "Explore lists every product from the database")
  await p.shot(dir, "04-explore")
  const chipCounts = { Pottery: 1, Gifts: 3, Textiles: 1, "For you": 4 }
  for (const [chip, want] of Object.entries(chipCounts)) {
    await p.clickText(".chip", chip)
    await p.waitFor(async () => (await p.count(".product-card")) === want)
    r.check((await p.count(".product-card")) === want, `Explore "${chip}" chip filters products (server-side)`, `${await p.count(".product-card")}`)
  }
  await p.clickText(".chip", "Gifts")
  await p.waitFor(async () => (await p.count(".product-card")) === 3)
  await p.shot(dir, "05-explore-gifts")
  await p.clickText(".chip", "For you")
  await p.waitFor(async () => (await p.count(".product-card")) === 4)

  // Heart -> favorites (persisted), then restore
  const heartSel = '.product-card [aria-label$="Inabel Table Runner"], .product-card [aria-label*="Inabel Table Runner from saved"]'
  const before = await page.$eval(heartSel, (el) => el.classList.contains("active"))
  await page.click(heartSel)
  await sleep(1500)
  await page.reload({ waitUntil: "networkidle2" })
  await p.waitFor(async () => (await p.count(".product-card")) === 4)
  await sleep(800)
  const after = await page.$eval(heartSel, (el) => el.classList.contains("active"))
  r.check(after === !before, "heart saves to favorites and survives a reload", `${before} → ${after}`)
  await page.click(heartSel)
  await sleep(1500)

  // ---------------------------------------------------------------- Product detail
  await p.goto(`/explore/${ID.inabel}`)
  await page.waitForSelector(".detail-price-row span", { timeout: 30_000 })
  const { data: inabel } = await withNetworkRetry(() =>
    api.from("products").select("stock, rating, review_count").eq("id", ID.inabel).single(),
  )
  r.check((await p.text(".detail-price-row span")) === `Only ${inabel.stock} left`, "\"Only N left\" shows the real stock", await p.text(".detail-price-row span"))
  const reviewLine = await p.text(".review-link")
  r.check(reviewLine === `${Number(inabel.rating).toFixed(1)} · ${inabel.review_count} reviews`, "review line shows the real rating and count", reviewLine)
  await p.shot(dir, "06-product-detail")
  await p.shot(dir, "06b-product-detail-phone", PHONE)

  // Live stock: the seller changes it while the buyer is looking
  const seller = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } })
  await withNetworkRetry(() => seller.auth.signInWithPassword({ email: env.TEST_CHARO_EMAIL, password: env.TEST_CHARO_PASSWORD }))
  await sleep(5000) // let the Realtime subscription join on a slow network
  await withNetworkRetry(() => seller.from("products").update({ stock: inabel.stock + 3 }).eq("id", ID.inabel))
  const live = await p.waitText(".detail-price-row span", `Only ${inabel.stock + 3} left`, 35_000)
  r.check(live === `Only ${inabel.stock + 3} left`, "seller's stock change appears on the open product page (Realtime, no reload)", live)
  await p.shot(dir, "07-product-stock-updated-live")
  await withNetworkRetry(() => seller.from("products").update({ stock: inabel.stock }).eq("id", ID.inabel))
  const restored = await p.waitText(".detail-price-row span", `Only ${inabel.stock} left`, 20_000)
  r.check(restored === `Only ${inabel.stock} left`, "stock restored and shown again", restored)

  // Review line -> that product's reviews
  await page.click(".review-link")
  await p.waitPath("/reviews")
  r.check(p.search() === `?product=${ID.inabel}`, "review line opens this product's reviews", p.search())
  r.check((await p.waitText(".review-store h3", "Inabel")) === "Inabel Table Runner", "reviews screen names the product")
  await p.shot(dir, "08-reviews-for-product")

  // Maker row -> store's pieces
  await p.goto(`/explore/${ID.inabel}`)
  await page.waitForSelector(".maker-detail")
  await page.click(".maker-detail")
  await p.waitPath("/explore")
  r.check(p.search() === `?store=${ID.habi}`, "\"Handmade by\" opens the maker's pieces", p.search())

  // ---------------------------------------------------------------- Search (server-side)
  const sp = await newPage(browser, { geolocation: { latitude: 14.5547, longitude: 121.0244 } })
  await sp.signIn(env.TEST_MARA_EMAIL, env.TEST_MARA_PASSWORD)
  await sp.goto("/search")
  const names = async () => sp.texts(".list-stack .store-card h3")
  const settle = async (want) => sp.waitFor(async () => JSON.stringify(await names()) === JSON.stringify(want) ? want : null, 20_000)

  await sp.page.waitForSelector(".list-stack .store-card", { timeout: 30_000 })
  r.check(JSON.stringify(await names()) === JSON.stringify(["Habi at Kultura", "Likha Clay Studio", "Tahanan Crafts"]), "default search: verified stores within 8 km, nearest first", (await names()).join(", "))
  await sp.shot(dir, "09-search-default")

  await sp.type('input[aria-label="Search stores or products"]', "rattan")
  r.check(await settle(["Tahanan Crafts"]), "text search finds a store by its product name", (await names()).join(", "))
  await sp.shot(dir, "10-search-rattan")
  await sp.page.click('[aria-label="Clear search"]')
  await settle(["Habi at Kultura", "Likha Clay Studio", "Tahanan Crafts"])

  await sp.clickText(".chip", "Pottery")
  r.check(await settle(["Likha Clay Studio"]), "category filter", (await names()).join(", "))
  await sp.clickText(".chip", "All")

  await setRange(sp.page, "Maximum distance", 1)
  r.check(await settle(["Habi at Kultura"]), "distance filter (1 km)", (await names()).join(", "))
  await setRange(sp.page, "Maximum distance", 20)

  await setRange(sp.page, "Maximum price", 900)
  r.check(await settle(["Likha Clay Studio"]), "price filter: stores with a piece ≤ ₱900", (await names()).join(", "))
  r.check((await sp.text(".filter-card strong")) === "Up to ₱900", "price label reads \"Up to ₱X\"", await sp.text(".filter-card strong"))
  await sp.shot(dir, "11-search-price-900")
  await setRange(sp.page, "Maximum price", 5000)
  r.check((await sp.text(".filter-card strong")) === "Any price", "slider at the end means \"Any price\" (no price filter)", await sp.text(".filter-card strong"))

  await sp.page.click(".toggle-row input")
  r.check(await settle(["Habi at Kultura", "Likha Clay Studio", "Tahanan Crafts", "Amihan Studio"]), "\"Verified makers only\" off includes the pending store", (await names()).join(", "))

  await sp.clickText(".chip", "Jewelry")
  r.check(Boolean(await sp.waitText('[role="status"] strong', "No places")), "empty state when nothing matches")
  await sp.shot(dir, "12-search-empty")
  await sp.clickText(".chip", "All")
  await settle(["Habi at Kultura", "Likha Clay Studio", "Tahanan Crafts", "Amihan Studio"])

  await setRange(sp.page, "Maximum price", 900)
  await settle(["Likha Clay Studio"])
  await sp.page.click(".list-stack .store-card")
  await sp.waitPath("/explore")
  r.check(sp.search().includes("maxPrice=900"), "result opens Explore with the same price limit", sp.search())
  await sp.waitFor(async () => (await sp.count(".product-card")) === 1)
  r.check((await sp.texts(".product-card h3")).join() === "Burnay Breakfast Set", "Explore shows only that store's pieces in range")

  // ---------------------------------------------------------------- Map with location denied
  const denied = await newPage(browser) // no geolocation permission
  await denied.signIn(env.TEST_MARA_EMAIL, env.TEST_MARA_PASSWORD)
  await denied.goto("/")
  await denied.page.waitForSelector(".map-pin", { timeout: 30_000 })
  await sleep(1200)
  const deniedFirst = await denied.text(".map-preview h3")
  const deniedDist = await denied.text(".map-preview .meta-row span")
  r.check(deniedFirst === "Habi at Kultura" && deniedDist === "0.7 km", "location denied → distances from Makati", `${deniedFirst} ${deniedDist}`)
  await denied.page.click('[aria-label="Center on my location"]')
  r.check(Boolean(await denied.waitText(".toast", "Location is off")), "locate button explains the fallback")
  await denied.shot(dir, "13-map-location-denied")

  r.check(p.errors.length + sp.errors.length + denied.errors.length === 0, "no uncaught page errors", [...p.errors, ...sp.errors, ...denied.errors].join(" | "))
  await Promise.all([p.context.close(), sp.context.close(), denied.context.close()])
  return { failed: r.finish(), dir }
}

// Batch 4D: the seller side, with a live buyer session at the same time.
// Creates a per-run seller (through the real sign-up + onboarding with the
// map pin picker) and a per-run buyer. Their uploads are removed through
// the Storage API at the end; accounts and rows by the suite cleanup.
import { createClient } from "@supabase/supabase-js"
import QRCode from "qrcode"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { DESKTOP, PHONE, env, newPage, outDir, reporter, sleep } from "./lib.mjs"
import { runEmail, runPassword, withNetworkRetry } from "../scripts/lib/testRun.mjs"

const BGC = { latitude: 14.5509, longitude: 121.0503 }
const MAKATI = { latitude: 14.5547, longitude: 121.0244 }
const QR_OPTIONS = { errorCorrectionLevel: "M", margin: 1, width: 480, color: { dark: "#173f35", light: "#ffffff" } }
const plusDays = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Manila" })

async function setValue(page, selector, value) {
  await page.$eval(
    selector,
    (el, v) => {
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
      Object.getOwnPropertyDescriptor(proto, "value").set.call(el, v)
      el.dispatchEvent(new Event("input", { bubbles: true }))
      el.dispatchEvent(new Event("change", { bubbles: true }))
    },
    String(value),
  )
}
/** Fill a .seller-form field by its label text. */
async function field(page, label, value) {
  const handle = await page.evaluateHandle((l) => {
    const lab = [...document.querySelectorAll(".seller-form label")].find((x) => x.querySelector(":scope > span")?.textContent.trim() === l)
    return lab?.querySelector("input, textarea, select")
  }, label)
  const el = handle.asElement()
  if (!el) throw new Error(`no field "${label}"`)
  await el.evaluate((node, v) => {
    const proto = node instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : node instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
    Object.getOwnPropertyDescriptor(proto, "value").set.call(node, v)
    node.dispatchEvent(new Event("input", { bubbles: true }))
    node.dispatchEvent(new Event("change", { bubbles: true }))
  }, String(value))
}
async function attach(page, file, trigger = ".photo-add") {
  const [chooser] = await Promise.all([page.waitForFileChooser(), page.click(trigger)])
  await chooser.accept([file])
}

export async function run(browser) {
  const dir = outDir("seller")
  const r = reporter("seller")
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "craft-trail-seller-"))
  const bigPhoto = path.join(tmp, "big.png")
  await QRCode.toFile(bigPhoto, "large product photo", { width: 3000, margin: 4 })
  const smallPhoto = path.join(tmp, "small.png")
  await QRCode.toFile(smallPhoto, "cover photo", { width: 600 })

  const sellerEmail = runEmail("seller-ui")
  const sellerPassword = runPassword()
  const buyerEmail = runEmail("seller-buyer")
  const buyerPassword = runPassword()
  const buyerApi = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } })
  const b = await withNetworkRetry(() =>
    buyerApi.auth.signUp({ email: buyerEmail, password: buyerPassword, options: { data: { display_name: "Lia Cruz", role: "buyer" } } }),
  )
  if (b.error) throw new Error(b.error.message)

  const seller = await newPage(browser, { geolocation: BGC })
  const buyer = await newPage(browser, { geolocation: MAKATI })

  // ------------------------------------------------------------ Onboarding with the pin picker
  await seller.goto("/login")
  await seller.clickText(".chip", "Create account")
  await seller.page.waitForSelector('input[aria-label="Your name"]')
  await seller.type('input[aria-label="Your name"]', "Rico Tan")
  await seller.type('input[aria-label="Email"]', sellerEmail)
  await seller.type('input[aria-label="Password"]', sellerPassword)
  await seller.page.evaluate(() => [...document.querySelectorAll('input[name="role"]')][1].click())
  await seller.page.click('form button[type="submit"]')
  r.check(await seller.waitPath("/seller/onboarding", 30_000), "new seller lands on onboarding")
  await seller.page.waitForSelector(".route-map canvas", { timeout: 30_000 })
  r.check(!(await seller.page.$(".seller-form select + select")) && (await seller.count(".route-map .map-pin")) === 1, "onboarding uses a map pin picker (no city dropdown)")
  await field(seller.page, "Store name", "Run Weaving Studio")
  await field(seller.page, "Short description", "Temporary store created by the automated seller checks.")
  await seller.page.click(".photo-add")
  const pinText = await seller.waitText(".photo-add small", "Taguig", 20_000)
  r.check(pinText?.includes("Taguig"), "\"Use my current location\" moves the pin and names the nearest city", pinText)
  await seller.shot(dir, "01-onboarding-pin", PHONE)
  await seller.clickText("button", "Create my store")
  r.check(await seller.waitPath("/seller", 30_000), "store created, dashboard opens")

  const sellerApi = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } })
  const signedIn = await withNetworkRetry(() => sellerApi.auth.signInWithPassword({ email: sellerEmail, password: sellerPassword }))
  const sellerId = signedIn.data.user.id
  const { data: store } = await sellerApi.from("stores").select("id, name, lat, lng, image_url").eq("owner_id", sellerId).single()
  r.check(Math.abs(store.lat - BGC.latitude) < 1e-4 && Math.abs(store.lng - BGC.longitude) < 1e-4, "the pin location is saved", `${store.lat}, ${store.lng}`)

  // Dashboard starts at zero; verification not submitted.
  await seller.page.waitForSelector(".seller-stat-grid", { timeout: 30_000 })
  const statText = async () => seller.page.$$eval(".seller-stat-grid article", (as) => Object.fromEntries(as.map((a) => [a.querySelector("span").textContent, a.querySelector("strong").textContent])))
  const s0 = await statText()
  r.check(s0["Passport scans"] === "0" && s0["Store visits"] === "0", "dashboard starts at zero", JSON.stringify(s0))
  r.check((await seller.text(".verification-heading h3")) === "Not submitted", "verification starts as Not submitted")

  // ------------------------------------------------------------ Placeholder cover for the buyer
  await buyer.signIn(buyerEmail, buyerPassword)
  await buyer.waitPath("/")
  await buyer.goto("/search")
  await buyer.page.waitForSelector(".filter-card", { timeout: 30_000 })
  await buyer.page.click(".toggle-row input") // include unverified stores
  await buyer.type('input[aria-label="Search stores or products"]', "Run Weaving")
  await buyer.waitFor(async () => (await buyer.texts(".list-stack .store-card h3")).includes("Run Weaving Studio"), 30_000)
  const img = await buyer.page.evaluate(() => {
    const card = [...document.querySelectorAll(".list-stack .store-card")].find((c) => c.querySelector("h3")?.textContent === "Run Weaving Studio")
    const el = card?.querySelector("img")
    return el && { src: el.src.slice(0, 26), ok: el.complete && el.naturalWidth > 0 }
  })
  r.check(img.src.startsWith("data:image/svg") && img.ok, "a store without a cover shows a neutral placeholder, not a broken image", JSON.stringify(img))
  await buyer.shot(dir, "02-buyer-placeholder-cover")

  // ------------------------------------------------------------ Store QR
  const { data: code } = await sellerApi.from("store_qr_tokens").select("manual_code").eq("store_id", store.id).single()
  await seller.goto("/seller/qr")
  await seller.page.waitForSelector(".qr-code img", { timeout: 30_000 })
  // Compare the QR pattern module by module (PNG bytes differ between the
  // browser and Node encoders, the code itself must not).
  const link = `${env.VITE_SITE_URL.replace(/\/+$/, "")}/passport?code=${code.manual_code}`
  const qr = QRCode.create(link, { errorCorrectionLevel: QR_OPTIONS.errorCorrectionLevel })
  const n = qr.modules.size
  const want = Array.from({ length: n * n }, (_, i) => (qr.modules.get(Math.floor(i / n), i % n) ? 1 : 0)).join("")
  const got = await seller.page.$eval(
    ".qr-code img",
    async (el, n) => {
      const c = document.createElement("canvas")
      c.width = el.naturalWidth
      c.height = el.naturalHeight
      const ctx = c.getContext("2d")
      ctx.drawImage(el, 0, 0)
      const cell = c.width / (n + 2) // margin: 1 module each side
      let bits = ""
      for (let r = 0; r < n; r++)
        for (let k = 0; k < n; k++) {
          const px = ctx.getImageData(Math.floor((k + 1.5) * cell), Math.floor((r + 1.5) * cell), 1, 1).data
          bits += px[0] < 128 ? "1" : "0"
        }
      return bits
    },
    n,
  )
  r.check(got === want, "the QR image encodes <VITE_SITE_URL>/passport?code=<store code>", link)
  r.check((await seller.text(".store-qr-card > p")) === `Store code · ${code.manual_code.slice(0, 4)}-${code.manual_code.slice(4)}`, "the 8-character code is shown under the QR", await seller.text(".store-qr-card > p"))
  const downloads = path.join(tmp, "downloads")
  fs.mkdirSync(downloads)
  const cdp = await browser.target().createCDPSession()
  await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: downloads, browserContextId: seller.context.id })
  await seller.clickText("button", "Download PNG")
  const file = await seller.waitFor(() => fs.readdirSync(downloads).find((f) => f.endsWith(".png")), 20_000)
  const header = file && fs.readFileSync(path.join(downloads, file)).subarray(0, 8).toString("hex")
  r.check(file === "run-weaving-studio-craft-trail-qr.png" && header === "89504e470d0a1a0a", "Download PNG saves a PNG named after the store", `${file} ${header}`)
  await seller.shot(dir, "03-store-qr")

  // ------------------------------------------------------------ Live dashboard: a buyer scans
  await seller.goto("/seller")
  await seller.page.waitForSelector(".seller-stat-grid", { timeout: 30_000 })
  await buyer.goto(`/passport?code=${code.manual_code}`) // what the phone camera opens
  r.check((await buyer.waitText(".scanner-card span", "Run Weaving", 30_000)) === "+140 points · Run Weaving Studio", "buyer stamps the new store from the QR link")
  const live = await seller.waitFor(async () => {
    const s = await statText()
    return s["Passport scans"] === "1" ? s : null
  }, 30_000)
  r.check(live?.["Passport scans"] === "1" && live["Store visits"] === "1", "seller's dashboard updates live after the scan", JSON.stringify(live))
  const bars = await seller.page.$$eval(".traffic-bars i", (is) => is.map((i) => i.style.height))
  r.check(bars.at(-1) === "100%", "today's bar in the 7-day chart reflects the scan", bars.join(" "))
  await seller.shot(dir, "04-dashboard-live")

  // ------------------------------------------------------------ Products
  await seller.goto("/seller/products")
  await seller.page.waitForSelector(".seller-primary-action", { timeout: 30_000 })
  await seller.page.click(".seller-primary-action")
  await seller.page.waitForSelector(".seller-form")
  await seller.clickText("button", "Publish product")
  const problems = await seller.texts(".seller-form .pickup-note strong")
  r.check(["Add a product name.", "Price must be more than ₱0.", "Stock must be a whole number, 0 or more.", "Add the materials.", "Add the piece’s story.", "Add a product photo."].every((p) => problems.includes(p)), "empty form explains every missing field", problems.join(" | "))
  await field(seller.page, "Product name", "Run Banig Mat")
  await field(seller.page, "Price (₱)", "0")
  await field(seller.page, "Stock count", "1.5")
  await field(seller.page, "Materials", "Pandan leaves")
  await field(seller.page, "Where it is made", "Basey, Samar")
  await field(seller.page, "Origin and story", "Woven on the floor in the cool morning hours.")
  await seller.clickText("button", "Publish product")
  const p2 = await seller.texts(".seller-form .pickup-note strong")
  r.check(p2.includes("Price must be more than ₱0.") && p2.includes("Stock must be a whole number, 0 or more."), "price 0 and a fractional stock are rejected", p2.join(" | "))
  await field(seller.page, "Price (₱)", "950")
  await field(seller.page, "Stock count", "3")
  await seller.page.evaluate(() => [...document.querySelectorAll(".seller-form .toggle-row input")][0].click())
  await attach(seller.page, bigPhoto)
  await seller.waitText(".photo-add strong", "Photo selected", 20_000)
  await seller.shot(dir, "05-product-form", PHONE)
  await seller.clickText("button", "Publish product")
  await seller.waitText(".toast", "added to Explore", 30_000)
  const { data: product } = await sellerApi.from("products").select("id, image_url, is_gift, stock").eq("store_id", store.id).single()
  r.check(product.is_gift === true && product.image_url.includes(`/store-media/${store.id}/products/`), "product saved with the gift flag, photo in the store's own folder", product.image_url.split("/object/public/")[1])
  const dims = await seller.page.evaluate(async (u) => {
    const im = new Image()
    im.src = u
    await im.decode()
    return [im.naturalWidth, im.naturalHeight]
  }, product.image_url)
  r.check(Math.max(...dims) <= 1600, "a 3000 px photo is resized in the browser to at most 1600 px", dims.join("×"))

  // Buyer sees it, in Gifts too
  await buyer.goto(`/explore?store=${store.id}&gifts=1`)
  await buyer.waitFor(async () => (await buyer.texts(".product-card h3")).includes("Run Banig Mat"), 30_000)
  r.check((await buyer.texts(".product-card h3")).includes("Run Banig Mat"), "buyer sees the new product under Gifts")

  // Live stock change
  await buyer.goto(`/explore/${product.id}`)
  await buyer.page.waitForSelector(".detail-price-row span", { timeout: 30_000 })
  r.check((await buyer.text(".detail-price-row span")) === "Only 3 left", "buyer's product page shows the stock")
  await sleep(4000) // let the buyer's Realtime subscription join
  await seller.page.click('.seller-product-list .icon-button[aria-label^="Edit"]')
  await seller.page.waitForSelector(".seller-form")
  await field(seller.page, "Stock count", "1")
  await seller.clickText("button", "Save changes")
  await seller.waitText(".toast", "updated", 30_000)
  r.check((await buyer.waitText(".detail-price-row span", "Only 1 left", 35_000)) === "Only 1 left", "seller's stock change shows on the buyer's open product page (live)")
  await seller.goto("/seller")
  r.check((await seller.waitText(".low-stock-card small", "Run Banig Mat", 30_000)) === "Run Banig Mat · 1 left", "low stock (≤ 3) appears on the dashboard", await seller.text(".low-stock-card small"))

  // Archive ("remove")
  await seller.page.click(".low-stock-card")
  await seller.page.waitForSelector(".seller-form", { timeout: 30_000 })
  seller.page.once("dialog", (d) => d.accept())
  await seller.clickText("button", "Remove from my store")
  await seller.waitText(".toast", "removed", 30_000)
  const { data: archived } = await sellerApi.from("products").select("archived_at").eq("id", product.id).single()
  r.check(Boolean(archived?.archived_at), "\"Remove\" archives the product (row kept)")
  await buyer.page.reload({ waitUntil: "networkidle2" })
  r.check(Boolean(await buyer.waitText('[role="status"] strong', "no longer listed", 30_000)), "buyer sees \"no longer listed\" for an archived product")

  // ------------------------------------------------------------ Events
  await seller.goto("/seller/events")
  await seller.page.waitForSelector(".seller-primary-action", { timeout: 30_000 })
  await buyer.goto("/events")
  await buyer.page.waitForSelector(".event-list", { timeout: 30_000 })
  await seller.page.click(".seller-primary-action")
  await seller.page.waitForSelector(".seller-form")
  await field(seller.page, "Event title", "Run Mat Weaving Demo")
  await field(seller.page, "Event type", "Hands-on workshop")
  await field(seller.page, "Date", plusDays(3))
  await field(seller.page, "Time (Manila)", "14:00")
  await field(seller.page, "Available spots", "3")
  await seller.clickText("button", "Publish event")
  await seller.waitText(".toast", "added to Local events", 30_000)
  const eventRow = async (p) =>
    p.page.evaluate(() => {
      const a = [...document.querySelectorAll(".event-list article")].find((x) => x.querySelector("h3")?.textContent === "Run Mat Weaving Demo")
      return a && { when: a.querySelectorAll(".event-body p")[1]?.textContent.trim(), button: a.querySelector("button").textContent.trim(), type: a.querySelector(".event-body > span").textContent }
    })
  const seen = await buyer.waitFor(() => eventRow(buyer), 30_000)
  r.check(seen?.when.includes("2:00 PM") && seen.when.endsWith("3 spots left"), "buyer sees the new event live, in Manila time", seen?.when)
  await buyer.page.evaluate(() => [...document.querySelectorAll(".event-list article")].find((x) => x.querySelector("h3")?.textContent === "Run Mat Weaving Demo").querySelector("button").click())
  await buyer.waitText(".toast", "going", 30_000)
  // A second (API) buyer takes another spot.
  const other = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } })
  await withNetworkRetry(() => other.auth.signUp({ email: runEmail("seller-other"), password: runPassword() }))
  const { data: ev } = await sellerApi.from("events").select("id").eq("store_id", store.id).single()
  await other.rpc("rsvp_event", { p_event_id: ev.id })
  await seller.page.reload({ waitUntil: "networkidle2" })
  await seller.page.waitForSelector(".seller-event-list article", { timeout: 30_000 })
  await seller.page.click(".seller-event-list article")
  await seller.page.waitForSelector(".seller-form")
  await field(seller.page, "Available spots", "1")
  const capMsg = await seller.waitText('.seller-form [role="alert"]', "already going", 10_000)
  r.check(capMsg === "2 people are already going, so spots can’t be fewer than 2.", "capacity cannot be set below current RSVPs", capMsg)
  await seller.shot(dir, "06-event-capacity")
  seller.page.once("dialog", (d) => d.accept())
  await seller.clickText("button", "Cancel this event")
  await seller.waitText(".toast", "cancelled", 30_000)
  const cancelled = await buyer.waitFor(async () => {
    const e = await eventRow(buyer)
    return e?.button === "Cancelled" ? e : null
  }, 30_000)
  r.check(cancelled?.button === "Cancelled" && cancelled.type === "Cancelled", "people who RSVP'd see \"Cancelled\" (live)", JSON.stringify(cancelled))
  await buyer.shot(dir, "07-buyer-event-cancelled")

  // ------------------------------------------------------------ Verification
  await seller.goto("/seller")
  await seller.page.waitForSelector(".verification-card", { timeout: 30_000 })
  await seller.clickText("button", "Submit maker details")
  await seller.page.waitForSelector(".verification-card .seller-form")
  await field(seller.page, "Maker name", "Rico Tan")
  await field(seller.page, "Where it is made", "Taguig")
  await attach(seller.page, smallPhoto, ".verification-card .photo-add")
  await seller.waitText(".verification-card .photo-add strong", "Photo selected", 20_000)
  await seller.clickText("button", "Submit for review")
  r.check((await seller.waitText(".verification-heading h3", "Pending", 30_000)) === "Pending review", "submitting sets the store to Pending review")
  const { data: sub } = await sellerApi.from("store_verifications").select("maker_name, made_in, workshop_photo_path, status").eq("store_id", store.id).single()
  r.check(sub?.status === "pending" && sub.maker_name === "Rico Tan" && sub.workshop_photo_path.startsWith(`${store.id}/`), "answers are stored in store_verifications (photo in the private bucket)", JSON.stringify(sub))
  await seller.page.reload({ waitUntil: "networkidle2" })
  r.check((await seller.waitText(".verification-heading h3", "Pending", 30_000)) === "Pending review", "pending status persists")
  await seller.shot(dir, "08-verification-pending")

  // ------------------------------------------------------------ Store details: rename, cover, pin
  await seller.page.setGeolocation(MAKATI)
  await seller.goto("/seller/profile")
  await seller.page.waitForSelector(".seller-profile-link", { timeout: 30_000 })
  await seller.clickText(".seller-profile-link strong", "Store details").catch(() => seller.page.click(".seller-profile-link"))
  await seller.waitPath("/seller/store")
  await seller.page.waitForSelector(".seller-form .route-map canvas", { timeout: 30_000 })
  await field(seller.page, "Store name", "Run Weaving Studio Makati")
  await field(seller.page, "Category", "Natural fibers")
  await attach(seller.page, smallPhoto, ".seller-form > .photo-add")
  await seller.page.click(".seller-form div > .photo-add") // pin: use current location (now Makati)
  await seller.waitText(".seller-form div > .photo-add small", "Makati", 20_000)
  await seller.shot(dir, "09-store-details", PHONE)
  await seller.clickText("button", "Save store details")
  await seller.waitText(".toast", "saved", 30_000)
  const { data: edited } = await sellerApi.from("stores").select("name, category, lat, lng, image_url, city").eq("id", store.id).single()
  r.check(edited.name === "Run Weaving Studio Makati" && edited.category === "Natural fibers" && edited.city === "Makati" && Math.abs(edited.lat - MAKATI.latitude) < 1e-4, "name, category and pin are saved", `${edited.name} · ${edited.category} · ${edited.city}`)
  r.check(edited.image_url?.includes(`/store-media/${store.id}/cover/`), "cover photo stored in the store's own folder")
  await buyer.goto("/search")
  await buyer.page.waitForSelector(".filter-card", { timeout: 30_000 })
  await buyer.page.click(".toggle-row input")
  await buyer.type('input[aria-label="Search stores or products"]', "Run Weaving")
  await buyer.waitFor(async () => (await buyer.texts(".list-stack .store-card h3")).includes("Run Weaving Studio Makati"), 30_000)
  const cover = await buyer.page.evaluate(
    () =>
      [...document.querySelectorAll(".list-stack .store-card")]
        .find((c) => c.querySelector("h3")?.textContent === "Run Weaving Studio Makati")
        ?.querySelector("img")?.src ?? "",
  )
  r.check(cover.startsWith("https://") && cover.includes("/cover/"), "buyers see the new name and cover photo")

  // ------------------------------------------------------------ Seller messages
  await buyer.goto(`/explore/${"c1000000-0000-4000-8000-000000000001"}`) // a demo product: chat Habi
  await seller.goto("/seller/messages")
  await seller.page.waitForSelector(".conversation-list, [role=status]", { timeout: 30_000 })
  const startRes = await buyerApi.rpc("start_conversation", { p_store_id: store.id })
  await buyerApi.from("messages").insert({ conversation_id: startRes.data, body: "Do you ship to Cebu?" })
  const row = await seller.waitFor(async () =>
    seller.page.evaluate(() => {
      const btn = document.querySelector(".conversation-list > button")
      const v = btn && { name: btn.querySelector("strong").textContent, unread: btn.querySelector("i")?.textContent ?? null }
      return v?.unread ? v : null
    }), 30_000)
  r.check(row?.name === "Lia Cruz" && row.unread === "1", "seller inbox shows the buyer's display name and an unread badge (live)", JSON.stringify(row))

  // ------------------------------------------------------------ Remove this run's uploads (Storage is not covered by SQL cleanup)
  for (const [bucket, prefix] of [["store-media", `${store.id}/products`], ["store-media", `${store.id}/cover`], ["verification-photos", store.id]]) {
    const { data: files } = await sellerApi.storage.from(bucket).list(prefix)
    const paths = (files ?? []).filter((f) => f.id).map((f) => `${prefix}/${f.name}`)
    if (paths.length) await sellerApi.storage.from(bucket).remove(paths)
  }
  const leftover = (await sellerApi.storage.from("store-media").list(`${store.id}/products`)).data?.length ?? 0
  r.check(leftover === 0, "test uploads removed from Storage", `${leftover} left`)

  fs.rmSync(tmp, { recursive: true, force: true })
  r.check(seller.errors.length + buyer.errors.length === 0, "no uncaught page errors", [...seller.errors, ...buyer.errors].join(" | "))
  await Promise.all([seller.context.close(), buyer.context.close()])
  return { failed: r.finish(), dir }
}

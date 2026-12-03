// Batch 4B: Passport (codes, scan hook, real camera with a fake video,
// camera denied), Reviews (visitor-only, photo, edit, delete, ratings) and
// Rewards (redeem, claimed after reload, balance everywhere).
// Uses one per-run buyer (removed by cleanup); its review photos are deleted
// through the app/Storage API before that.
import { createClient } from "@supabase/supabase-js"
import QRCode from "qrcode"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import puppeteer from "puppeteer-core"
import { BASE, PHONE, env, newPage, outDir, reporter, sleep } from "./lib.mjs"
import { runEmail, runPassword, withNetworkRetry } from "../scripts/lib/testRun.mjs"

const ID = {
  habi: "b1000000-0000-4000-8000-000000000001",
  likha: "b1000000-0000-4000-8000-000000000002",
  tahanan: "b1000000-0000-4000-8000-000000000003",
  amihan: "b1000000-0000-4000-8000-000000000004",
  inabel: "c1000000-0000-4000-8000-000000000001",
}

const client = () =>
  createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } })

async function ownerCodes() {
  // Store owners can read their own QR token and manual code.
  const owners = { [ID.habi]: "CHARO", [ID.likha]: "BEA", [ID.tahanan]: "LORNA", [ID.amihan]: "MIGUEL" }
  const out = {}
  for (const [storeId, who] of Object.entries(owners)) {
    const c = client()
    await withNetworkRetry(() => c.auth.signInWithPassword({ email: env[`TEST_${who}_EMAIL`], password: env[`TEST_${who}_PASSWORD`] }))
    const { data } = await withNetworkRetry(() => c.from("store_qr_tokens").select("token, manual_code").eq("store_id", storeId).single())
    out[storeId] = data
  }
  return out
}

/** A Y4M video whose frames show a QR code, for Chrome's fake camera. */
async function qrVideo(text, file) {
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" })
  const n = qr.modules.size
  const W = 640
  const H = 480
  const scale = Math.floor(360 / (n + 8))
  const size = (n + 8) * scale
  const ox = Math.floor((W - size) / 2)
  const oy = Math.floor((H - size) / 2)
  const y = Buffer.alloc(W * H, 235) // white
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (qr.modules.get(r, c))
        for (let dy = 0; dy < scale; dy++)
          for (let dx = 0; dx < scale; dx++)
            y[(oy + (r + 4) * scale + dy) * W + ox + (c + 4) * scale + dx] = 16 // black
  const uv = Buffer.alloc((W / 2) * (H / 2), 128)
  const frame = Buffer.concat([Buffer.from("FRAME\n"), y, uv, uv])
  const header = Buffer.from(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420jpeg\n`)
  fs.writeFileSync(file, Buffer.concat([header, ...Array(20).fill(frame)]))
}

export async function run(browser) {
  const dir = outDir("loyalty")
  const r = reporter("loyalty")
  const codes = await ownerCodes()
  const api = client()

  // A fresh buyer for this run (0 points, no stamps).
  const email = runEmail("loyalty-buyer")
  const password = runPassword()
  const signUp = await withNetworkRetry(() =>
    api.auth.signUp({ email, password, options: { data: { display_name: "Rina Reyes", role: "buyer" } } }),
  )
  if (signUp.error) throw new Error(`sign-up failed: ${signUp.error.message}`)
  const buyerId = signUp.data.user.id

  const p = await newPage(browser)
  const { page } = p
  await p.signIn(email, password)
  await p.waitPath("/")

  // ------------------------------------------------------------ Reviews need a stamp
  await p.goto(`/reviews?store=${ID.habi}`)
  r.check(Boolean(await p.waitText(".pickup-note strong", "Scan this store")), "no stamp → \"Scan this store’s QR to leave a review\" instead of the form")
  r.check(!(await page.$(".rating-block")), "no review form without a stamp")
  await p.shot(dir, "01-review-needs-stamp")

  // ------------------------------------------------------------ Passport: empty
  await p.goto("/passport")
  await p.waitText(".level-badge", "New Explorer")
  r.check((await p.text(".points-card strong")) === "0", "new passport shows 0 points", await p.text(".points-card strong"))
  r.check((await p.waitText(".section-title .count", "of")) === "0 of 4", "\"x of N\" from the database", await p.text(".section-title .count"))
  r.check((await p.count(".stamp.locked")) === 4, "all 4 stores locked")
  await p.shot(dir, "02-passport-new")

  // Invalid code
  await p.clickText("button", "No camera? Enter the store’s code")
  await p.type('input[aria-label="Store code"]', "ZZZZ-ZZZZ")
  await p.clickText("button", "Add stamp")
  r.check(Boolean(await p.waitText('[role="alert"] strong', "isn’t a Craft Trail store code", 30_000)), "invalid code → plain message")
  await p.shot(dir, "03-passport-invalid-code")

  // Manual code (lower case, dash) → stamp
  const habiCode = codes[ID.habi].manual_code
  await p.type('input[aria-label="Store code"]', `${habiCode.slice(0, 4)}-${habiCode.slice(4)}`.toLowerCase())
  await p.clickText("button", "Add stamp")
  const ok = await p.waitText(".scanner-card strong", "stamp added", 30_000)
  r.check(ok === "Passport stamp added!", "manual store code adds a stamp", ok)
  r.check((await p.text(".scanner-card span")) === "+140 points · Habi at Kultura", "shows +140 points and the store", await p.text(".scanner-card span"))
  r.check((await p.text(".maker-story h3")) === "Aling Nena’s Inabel", "\"Meet the maker\" shows the store's real story", await p.text(".maker-story h3"))
  await p.waitText(".points-card strong", "140")
  r.check((await p.waitText(".section-title .count", "1 of")) === "1 of 4" && (await p.text(".level-badge")) === "Trail Starter", "points, stamps and level update", `${await p.text(".points-card strong")} · ${await p.text(".section-title .count")} · ${await p.text(".level-badge")}`)
  await p.shot(dir, "04-passport-stamped")
  await p.shot(dir, "04b-passport-stamped-phone", PHONE)

  // Same store again today
  await p.type('input[aria-label="Store code"]', habiCode)
  await p.clickText("button", "Add stamp")
  r.check(Boolean(await p.waitText('[role="alert"] strong', "already stamped Habi at Kultura today", 30_000)), "same store twice today → \"already stamped today\"")
  await p.shot(dir, "05-passport-already-today")

  // Scan handler (the same code path the camera uses) with a QR link
  await page.evaluate((text) => window.__craftTrailScan(text), `${BASE}/passport?code=${codes[ID.likha].token}`)
  r.check((await p.waitText(".scanner-card span", "Likha", 30_000)) === "+140 points · Likha Clay Studio", "scan handler: a scanned store QR adds a stamp")

  // Passport link opened by the phone's camera app
  await p.goto(`/passport?code=${codes[ID.tahanan].manual_code}`)
  r.check((await p.waitText(".scanner-card span", "Tahanan", 30_000)) === "+140 points · Tahanan Crafts", "opening a /passport?code= link adds a stamp")
  r.check(p.search() === "", "the code is removed from the URL afterwards", p.search())

  // Camera permission denied
  const cdp = await browser.target().createCDPSession()
  await cdp.send("Browser.setPermission", { origin: BASE, permission: { name: "camera" }, setting: "denied", browserContextId: p.context.id })
  await p.goto("/passport")
  await page.waitForSelector(".scanner-card")
  await page.click("button.scanner-card")
  r.check(Boolean(await p.waitText('[role="alert"] strong', "Camera access is off", 30_000)), "camera denied → plain message")
  r.check(Boolean(await page.$('input[aria-label="Store code"]')), "camera denied → code entry is offered")
  await p.shot(dir, "06-passport-camera-denied")

  // Real camera with a fake video of the Amihan QR (separate browser)
  const video = path.join(os.tmpdir(), `craft-trail-qr-${Date.now()}.y4m`)
  await qrVideo(`${BASE}/passport?code=${codes[ID.amihan].token}`, video)
  const cam = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${video}`],
  })
  try {
    const cp = await newPage(cam)
    await cp.context.overridePermissions(BASE, ["camera"])
    await cp.signIn(email, password)
    await cp.goto("/passport")
    await cp.page.waitForSelector("button.scanner-card")
    await cp.page.click("button.scanner-card")
    await sleep(2500)
    await cp.shot(dir, "07-passport-camera-scanning")
    const viaCamera = await cp.waitText(".scanner-card span", "Amihan", 45_000)
    r.check(viaCamera === "+140 points · Amihan Studio", "real camera scan (fake video of a store QR) adds a stamp", viaCamera)
    await cp.shot(dir, "08-passport-camera-stamped")
    await cp.context.close()
  } finally {
    await cam.close()
    fs.rmSync(video, { force: true })
  }

  // Same numbers on Passport, Profile and Rewards
  await p.goto("/passport")
  const pp = await p.waitText(".points-card strong", "560", 30_000)
  const pc = await p.waitText(".section-title .count", "4 of")
  const pl = await p.text(".level-badge")
  await p.goto("/profile")
  const prof = await p.waitText(".profile-reward strong", "560")
  const profLine = await p.waitText(".profile-top p", "stamps")
  await p.goto("/rewards")
  const rw = await p.waitText(".reward-balance strong", "560")
  r.check(pp === "560" && pc === "4 of 4" && pl === "Habì Explorer", "passport after 4 stamps: 560 pts, 4 of 4, Habì Explorer", `${pp} · ${pc} · ${pl}`)
  r.check(prof === "560" && profLine === "Habì Explorer · 4 stamps", "profile shows the same points, level and stamps", `${prof} · ${profLine}`)
  r.check(rw === "560", "rewards shows the same balance", rw)

  // ------------------------------------------------------------ Rewards
  await p.waitFor(async () => (await p.count(".perk-list article")) >= 5)
  await p.shot(dir, "09-rewards-before")
  const perk = (title) =>
    page.evaluateHandle((t) => [...document.querySelectorAll(".perk-list article")].find((a) => a.querySelector("h3")?.textContent === t), title)
  const btnText = async (title) => (await perk(title)).evaluate((a) => a.querySelector("button").textContent.trim())
  const btnDisabled = async (title) => (await perk(title)).evaluate((a) => a.querySelector("button").disabled)
  const note = async (title) => (await perk(title)).evaluate((a) => a.querySelector("p").textContent.trim())

  r.check((await btnDisabled("Artisan gift wrap")) && (await note("Artisan gift wrap")).includes("640 more points needed"), "too few points → disabled with \"N more points needed\"", await note("Artisan gift wrap"))
  await (await perk("Free weaving demo seat")).evaluate((a) => a.querySelector("button").click())
  r.check(Boolean(await p.waitText(".toast", "added to your wallet", 30_000)), "redeem → confirmation")
  r.check((await p.waitText(".reward-balance strong", "160")) === "160", "balance drops by the reward cost", await p.text(".reward-balance strong"))
  await p.waitFor(async () => (await btnText("Free weaving demo seat")) === "Claimed")
  r.check((await btnText("Free weaving demo seat")) === "Claimed", "redeemed reward shows Claimed")
  await page.reload({ waitUntil: "networkidle2" })
  await p.waitFor(async () => (await p.count(".perk-list article")) >= 5)
  r.check((await btnText("Free weaving demo seat")) === "Claimed" && (await btnDisabled("Free weaving demo seat")), "still Claimed after a reload")
  await p.shot(dir, "10-rewards-claimed")
  await p.goto("/passport")
  r.check((await p.waitText(".points-card strong", "160")) === "160", "passport shows the new balance")
  await p.goto("/profile")
  r.check((await p.waitText(".profile-reward strong", "160")) === "160", "profile shows the new balance")

  // ------------------------------------------------------------ Reviews with a stamp
  const habiBefore = (await api.from("stores").select("rating, review_count").eq("id", ID.habi).single()).data
  await p.goto(`/reviews?store=${ID.habi}`)
  await page.waitForSelector(".rating-block", { timeout: 30_000 })
  r.check(!(await page.$(".pickup-note")), "with a stamp, the review form is shown")
  await page.click('.rating-block [aria-label="4 stars"]')
  await page.type(".textarea-field textarea", "Watched the loom for an hour. Kind, patient makers.")
  const photo = path.join(os.tmpdir(), `craft-trail-photo-${Date.now()}.png`)
  await QRCode.toFile(photo, "test photo", { width: 300 })
  const [chooser] = await Promise.all([page.waitForFileChooser(), page.click(".photo-add")])
  await chooser.accept([photo])
  await p.waitText(".photo-add strong", "Photo selected")
  await p.shot(dir, "11-review-form-filled")
  await p.clickText("button", "Publish review")
  r.check(Boolean(await p.waitText(".success-state h2", "Salamat", 30_000)), "publishing shows the thank-you screen")

  await p.goto(`/reviews?store=${ID.habi}`)
  await page.waitForSelector(".list-stack .store-card", { timeout: 30_000 })
  const mine = await page.evaluate(() => {
    const card = [...document.querySelectorAll(".list-stack .store-card")].find((c) => c.querySelector("h3")?.textContent === "Rina Reyes")
    return card && { verified: card.querySelector(".verified")?.textContent.trim(), photo: Boolean(card.querySelector("img")) }
  })
  r.check(mine?.verified === "Verified visit" && mine.photo, "own review is listed with \"Verified visit\" and its photo", JSON.stringify(mine))
  r.check((await p.text(".rating-block h2")) === "Update your review", "the form now edits your review")
  const habiAfter = (await api.from("stores").select("rating, review_count").eq("id", ID.habi).single()).data
  r.check(habiAfter.review_count === habiBefore.review_count + 1, "store review count recalculated", `${habiBefore.review_count} → ${habiAfter.review_count} (rating ${habiBefore.rating} → ${habiAfter.rating})`)
  await p.shot(dir, "12-reviews-list-own")
  await p.shot(dir, "12b-reviews-list-phone", PHONE)

  // Edit
  await page.click('.rating-block [aria-label="5 stars"]')
  await p.clickText("button", "Update review")
  await p.waitText(".success-state h2", "Salamat", 30_000)
  const edited = (await api.from("reviews").select("rating").eq("user_id", buyerId).is("product_id", null).single()).data
  r.check(edited.rating === 5, "editing your review saves the new rating", `${edited.rating}`)

  // Product review → product page count
  const inabelBefore = (await api.from("products").select("review_count").eq("id", ID.inabel).single()).data.review_count
  await p.goto(`/reviews?product=${ID.inabel}`)
  await page.waitForSelector(".rating-block", { timeout: 30_000 })
  await page.click('.rating-block [aria-label="5 stars"]')
  await page.type(".textarea-field textarea", "The binakul pattern is even finer in person.")
  await p.clickText("button", "Publish review")
  await p.waitText(".success-state h2", "Salamat", 30_000)
  await p.goto(`/explore/${ID.inabel}`)
  const line = await p.waitText(".review-link", `${inabelBefore + 1} reviews`, 30_000)
  r.check(line?.includes(`${inabelBefore + 1} reviews`), "product page shows the recalculated review count", line)

  // Delete both reviews through the app (removes the photo too)
  for (const route of [`/reviews?product=${ID.inabel}`, `/reviews?store=${ID.habi}`]) {
    await p.goto(route)
    await page.waitForSelector(".rating-block", { timeout: 30_000 })
    page.once("dialog", (d) => d.accept())
    await p.clickText("button", "Delete my review")
    await p.waitText(".toast", "deleted", 30_000)
  }
  const left = (await api.from("reviews").select("id").eq("user_id", buyerId)).data.length
  const files = (await api.storage.from("review-photos").list(buyerId)).data?.length ?? 0
  r.check(left === 0 && files === 0, "deleting removes the reviews and the photo", `${left} reviews, ${files} files left`)
  const habiFinal = (await api.from("stores").select("rating, review_count").eq("id", ID.habi).single()).data
  r.check(habiFinal.review_count === habiBefore.review_count && Number(habiFinal.rating) === Number(habiBefore.rating), "store rating returns to its previous value", `${habiFinal.rating}/${habiFinal.review_count}`)

  fs.rmSync(photo, { force: true })
  r.check(p.errors.length === 0, "no uncaught page errors", p.errors.join(" | "))
  await p.context.close()
  return { failed: r.finish(), dir }
}

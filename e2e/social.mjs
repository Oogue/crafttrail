// Batch 4C: messages and RSVPs with two live sessions (buyer + seller),
// itinerary, For You, Reserve, Notifications, Share, Explore banner and the
// repeatable reward. One per-run buyer (removed by cleanup); the seller is
// the demo account Charo, whose data is only read.
import { createClient } from "@supabase/supabase-js"
import { BASE, PHONE, env, newPage, outDir, reporter, sleep } from "./lib.mjs"
import { runEmail, runPassword, withNetworkRetry } from "../scripts/lib/testRun.mjs"

const ID = {
  habi: "b1000000-0000-4000-8000-000000000001",
  likha: "b1000000-0000-4000-8000-000000000002",
  tahanan: "b1000000-0000-4000-8000-000000000003",
  amihan: "b1000000-0000-4000-8000-000000000004",
  inabel: "c1000000-0000-4000-8000-000000000001",
  burnay: "c1000000-0000-4000-8000-000000000002",
  openStudio: "d1000000-0000-4000-8000-000000000004",
}
const MAKATI = { latitude: 14.5547, longitude: 121.0244 }
const manilaWhen = (iso) => {
  const d = new Date(iso)
  const day = d.toLocaleDateString("en-PH", { timeZone: "Asia/Manila", weekday: "short", month: "short", day: "numeric" })
  const time = d.toLocaleTimeString("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" })
  return `${day} · ${time}`
}

export async function run(browser) {
  const dir = outDir("social")
  const r = reporter("social")
  const api = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } })
  const email = runEmail("social-buyer")
  const password = runPassword()
  const up = await withNetworkRetry(() =>
    api.auth.signUp({ email, password, options: { data: { display_name: "Jo Navarro", role: "buyer" } } }),
  )
  if (up.error) throw new Error(`sign-up failed: ${up.error.message}`)

  const buyer = await newPage(browser, { geolocation: MAKATI })
  const seller = await newPage(browser, { geolocation: MAKATI })
  for (const p of [buyer, seller]) {
    await p.page.evaluateOnNewDocument(() => {
      window.__opened = []
      window.open = (url) => {
        window.__opened.push(String(url))
        return null
      }
    })
  }
  await buyer.signIn(email, password)
  await seller.signIn(env.TEST_CHARO_EMAIL, env.TEST_CHARO_PASSWORD)
  await buyer.waitPath("/")
  await seller.waitPath("/seller")

  // ------------------------------------------------------------ Messages (two sessions)
  await buyer.goto(`/explore/${ID.inabel}`)
  await buyer.page.waitForSelector(".message-maker", { timeout: 30_000 })
  await buyer.page.click(".message-maker")
  await buyer.waitFor(() => /^\/messages\/[0-9a-f-]{36}$/.test(buyer.pathname()), 30_000)
  r.check(/^\/messages\/[0-9a-f-]{36}$/.test(buyer.pathname()), "\"Ask the maker\" opens a conversation with that store", buyer.pathname())
  r.check((await buyer.waitText(".header-copy h1", "Habi")) === "Habi at Kultura", "chat header names the store")
  r.check((await buyer.count(".message-form > *")) === 2, "the \"+\" attachment button is hidden")
  const chatPath = buyer.pathname()

  await seller.goto("/seller/messages")
  await seller.page.waitForSelector(".conversation-list, [role=status]", { timeout: 30_000 })
  await buyer.type('input[aria-label="Write a message"]', "Hi! Is the Inabel runner still available?")
  await buyer.page.click('button[aria-label="Send message"]')
  await buyer.waitFor(async () => (await buyer.count(".bubble.mine")) === 1, 30_000)
  r.check((await buyer.count(".bubble.mine")) === 1, "buyer's message appears in the chat")

  const sellerRow = await seller.waitFor(async () =>
    seller.page.evaluate(() => {
      const row = [...document.querySelectorAll(".conversation-list > button")].find((b) => b.querySelector("strong")?.textContent === "Jo Navarro")
      const value = row && { text: row.querySelector("p")?.textContent, unread: row.querySelector("i")?.textContent ?? null }
      return value?.unread ? value : null
    }), 30_000)
  r.check(sellerRow?.unread === "1" && sellerRow.text.includes("Inabel runner"), "seller's list updates live with an unread badge (no reload)", JSON.stringify(sellerRow))
  await seller.shot(dir, "01-seller-inbox-unread")

  await seller.page.evaluate(() => [...document.querySelectorAll(".conversation-list > button")].find((b) => b.querySelector("strong")?.textContent === "Jo Navarro").click())
  await seller.waitFor(async () => (await seller.count(".bubble.theirs")) === 1, 30_000)
  await seller.type('input[aria-label="Write a message"]', "Yes! We can hold it until Saturday.")
  await seller.page.click('button[aria-label="Send message"]')
  const reply = await buyer.waitFor(async () => (await buyer.count(".bubble.theirs")) === 1 && buyer.text(".bubble.theirs"), 30_000)
  r.check(reply === "Yes! We can hold it until Saturday.", "seller's reply reaches the buyer live", reply)
  await buyer.shot(dir, "02-buyer-chat-live")
  await seller.shot(dir, "03-seller-chat")

  await seller.goto("/seller/messages")
  const cleared = await seller.waitFor(async () =>
    seller.page.evaluate(() => {
      const row = [...document.querySelectorAll(".conversation-list > button")].find((b) => b.querySelector("strong")?.textContent === "Jo Navarro")
      return row && !row.querySelector("i") ? "cleared" : null
    }), 30_000)
  r.check(cleared === "cleared", "unread badge clears once the seller has read it")
  await buyer.goto("/messages")
  const buyerRow = await buyer.waitFor(async () =>
    buyer.page.evaluate(() => {
      const row = document.querySelector(".conversation-list > button")
      return row && { name: row.querySelector("strong")?.textContent, unread: row.querySelector("i")?.textContent ?? null }
    }), 30_000)
  r.check(buyerRow?.name === "Habi at Kultura" && buyerRow.unread === null, "buyer's list shows the conversation, read", JSON.stringify(buyerRow))
  await buyer.goto(chatPath)
  r.check((await buyer.page.$eval('input[aria-label="Write a message"]', (el) => el.maxLength)) === 1000, "messages are limited to 1000 characters")

  // ------------------------------------------------------------ Events (two sessions)
  const { data: studio } = await withNetworkRetry(() => api.from("events").select("starts_at, capacity, rsvp_count").eq("id", ID.openStudio).single())
  await buyer.goto("/events")
  await seller.goto("/events")
  const findEvent = (p, title) =>
    p.page.evaluate((t) => {
      const a = [...document.querySelectorAll(".event-list article")].find((x) => x.querySelector("h3")?.textContent === t)
      return a && { when: a.querySelectorAll(".event-body p")[1]?.textContent.trim(), button: a.querySelector("button")?.textContent.trim() }
    }, title)
  const before = await buyer.waitFor(() => findEvent(buyer, "Inabel Open Studio"), 30_000)
  const left = studio.capacity - studio.rsvp_count
  r.check(before?.when === `${manilaWhen(studio.starts_at)} · ${left} spots left`, "event shows the date and time in Manila and spots left", before?.when)
  const titles = await buyer.texts(".event-list h3")
  r.check(titles.length >= 4, "upcoming events listed (past ones hidden)", titles.join(", "))
  await buyer.clickText(".chip", "Workshops")
  r.check((await buyer.texts(".event-list .event-body > span")).every((t) => t === "Hands-on workshop"), "Workshops chip filters by event type")
  await buyer.clickText(".chip", "Fairs")
  r.check((await buyer.texts(".event-list .event-body > span")).every((t) => t === "Craft fair"), "Fairs chip filters by event type")
  await buyer.clickText(".chip", "All events")

  await buyer.page.evaluate(() => [...document.querySelectorAll(".event-list article")].find((x) => x.querySelector("h3")?.textContent === "Inabel Open Studio").querySelector("button").click())
  await buyer.waitText(".toast", "going", 30_000)
  const going = await findEvent(buyer, "Inabel Open Studio")
  r.check(going?.button === "Saved · Cancel" && going.when.endsWith(`${left - 1} spots left`), "RSVP saves the spot and updates spots left", JSON.stringify(going))
  const sellerSees = await seller.waitFor(async () => {
    const e = await findEvent(seller, "Inabel Open Studio")
    return e?.when.endsWith(`${left - 1} spots left`) ? e.when : null
  }, 30_000)
  r.check(Boolean(sellerSees), "another session sees the new spots-left count live", sellerSees)
  await buyer.shot(dir, "04-events-going")
  await buyer.page.reload({ waitUntil: "networkidle2" })
  r.check((await buyer.waitFor(() => findEvent(buyer, "Inabel Open Studio"), 30_000))?.button === "Saved · Cancel", "RSVP persists after a reload")
  buyer.page.once("dialog", (d) => d.accept())
  await buyer.page.evaluate(() => [...document.querySelectorAll(".event-list article")].find((x) => x.querySelector("h3")?.textContent === "Inabel Open Studio").querySelector("button").click())
  await buyer.waitText(".toast", "released", 30_000)
  const back = await seller.waitFor(async () => {
    const e = await findEvent(seller, "Inabel Open Studio")
    return e?.when.endsWith(`${left} spots left`) ? e.when : null
  }, 30_000)
  r.check(Boolean(back), "cancelling frees the spot (seen live by the other session)", back)

  // ------------------------------------------------------------ For You
  await buyer.goto("/for-you")
  await buyer.page.waitForSelector(".choice-grid", { timeout: 30_000 })
  r.check((await buyer.text(".ai-card > span")) === "Craft Trail picks", "label reads \"Craft Trail picks\"")
  r.check(await buyer.page.$eval(".content > .button.full", (b) => b.disabled), "with no picks, building is disabled")
  r.check(Boolean(await buyer.text(".recommend-reasons p")), "with no picks, the user is asked to choose first", await buyer.text(".recommend-reasons p"))
  await buyer.shot(dir, "05-for-you-empty")
  for (const pick of ["Natural fibers", "Homeware"]) {
    await buyer.page.evaluate((t) => [...document.querySelectorAll(".choice-grid button")].find((b) => b.textContent.trim().slice(1) === t).click(), pick)
    await sleep(150)
  }
  await buyer.clickText("button", "Build my recommendations")
  const match = await buyer.waitText(".section-title span", "match", 30_000)
  const topName = await buyer.text(".store-card h3")
  r.check(match === "100% match" && topName === "Tahanan Crafts", "top match = share of picks covered by tags (story-first prefers verified)", `${match} ${topName}`)
  r.check((await buyer.text(".recommend-reasons p")).startsWith("Natural fibers · Homeware"), "\"Why this match\" lists the matched tags", await buyer.text(".recommend-reasons p"))
  await buyer.shot(dir, "06-for-you-match")
  await buyer.page.reload({ waitUntil: "networkidle2" })
  await buyer.page.waitForSelector(".choice-grid", { timeout: 30_000 })
  const saved = (await buyer.texts(".choice-grid button.selected")).map((t) => t.slice(1))
  r.check(saved.length === 2 && saved.includes("Natural fibers") && saved.includes("Homeware"), "picks are saved on the profile", saved.join(", "))
  await buyer.clickText("button", "Build my recommendations")
  await buyer.waitText(".section-title span", "match", 30_000)
  await buyer.clickText("button", "Add to my trail")
  r.check(await buyer.waitPath("/plan", 30_000), "\"Add to my trail\" opens the plan")

  // ------------------------------------------------------------ Itinerary
  await buyer.page.waitForSelector(".itinerary-list article", { timeout: 30_000 })
  r.check(JSON.stringify(await buyer.texts(".itinerary-list h3")) === JSON.stringify(["Tahanan Crafts"]), "plan holds the added store", (await buyer.texts(".itinerary-list h3")).join())
  const sat = await buyer.text(".day-strip button")
  r.check(/^Sat,/.test(sat ?? ""), "trip date defaults to a Saturday", sat)
  await buyer.page.click(".add-stop")
  await buyer.waitFor(async () => (await buyer.count(".itinerary-list article")) === 2, 30_000)
  const second = (await buyer.texts(".itinerary-list h3"))[1]
  r.check(Boolean(second) && second !== "Tahanan Crafts", "\"Add recommended stop\" adds the nearest store not on the trail", second)
  const times = await buyer.texts(".itinerary-list article > div > span")
  r.check(times[0] === "10:00 AM" && times[1] !== "10:00 AM", "stop times start at the start time and grow with distance", times.join(" → "))
  await buyer.page.$eval('input[aria-label="Start time"]', (el) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, "09:00")
    el.dispatchEvent(new Event("input", { bubbles: true }))
    el.dispatchEvent(new Event("change", { bubbles: true }))
  })
  r.check((await buyer.waitFor(async () => ((await buyer.texts(".itinerary-list article > div > span"))[0] === "9:00 AM" ? "ok" : null), 30_000)) === "ok", "changing the start time moves the schedule")
  const impact = await buyer.text(".impact-note strong")
  const spend = await buyer.text(".impact-note span")
  r.check(impact === "Your trail supports 2 local stores" && /^Estimated local spend: ₱[\d,]+/.test(spend ?? ""), "impact note counts stops and shows an estimated spend", `${impact} | ${spend}`)
  await buyer.page.reload({ waitUntil: "networkidle2" })
  await buyer.page.waitForSelector(".itinerary-list article", { timeout: 30_000 })
  r.check((await buyer.count(".itinerary-list article")) === 2 && (await buyer.texts(".itinerary-list article > div > span"))[0] === "9:00 AM", "stops and start time persist after a reload")
  await buyer.shot(dir, "07-itinerary")
  await buyer.shot(dir, "07b-itinerary-phone", PHONE)
  await buyer.clickText("button", "Start this trail")
  const route = await buyer.page.evaluate(() => window.__opened.at(-1))
  const u = new URL(route)
  r.check(u.host === "www.google.com" && u.searchParams.get("origin") === "14.5547,121.0244" && u.searchParams.get("waypoints") && u.searchParams.get("destination"), "\"Start this trail\" opens a multi-stop Google Maps route", route)
  await buyer.page.click(".itinerary-list article .icon-button")
  await buyer.waitFor(async () => (await buyer.count(".itinerary-list article")) === 1, 30_000)
  r.check((await buyer.count(".itinerary-list article")) === 1, "removing a stop works")

  // ------------------------------------------------------------ Reserve
  const { data: burnay } = await api.from("products").select("stock").eq("id", ID.burnay).single()
  await buyer.goto(`/explore/${ID.burnay}`)
  await buyer.page.waitForSelector(".quantity-control", { timeout: 30_000 })
  for (let i = 0; i < burnay.stock + 2; i++) await buyer.page.click('[aria-label="Increase quantity"]')
  r.check((await buyer.text(".quantity-control span")) === String(burnay.stock), "quantity cannot go above the stock", await buyer.text(".quantity-control span"))
  await buyer.page.click('[aria-label="Decrease quantity"]')
  await buyer.clickText("button", "Reserve this piece")
  await buyer.waitText(".toast", "reserved for pickup", 30_000)
  await buyer.page.reload({ waitUntil: "networkidle2" })
  await buyer.page.waitForSelector(".detail-purchase", { timeout: 30_000 })
  r.check((await buyer.waitText(".detail-purchase .button", "Reserved")) === "Reserved", "reservation persists (Reserved after a reload)")
  const { data: burnayAfter } = await api.from("products").select("stock").eq("id", ID.burnay).single()
  r.check(burnayAfter.stock === burnay.stock, "reserving does not change stock", `${burnay.stock} → ${burnayAfter.stock}`)

  // ------------------------------------------------------------ Share
  await buyer.page.evaluate(() => {
    window.__shared = []
    navigator.share = async (data) => {
      window.__shared.push(data)
    }
  })
  await buyer.page.click('[aria-label^="Share"]')
  const shared = await buyer.waitFor(() => buyer.page.evaluate(() => window.__shared[0]), 10_000)
  r.check(shared?.url === `${BASE}/explore/${ID.burnay}` && shared.title === "Burnay Breakfast Set", "Share uses the Web Share API with the product link", JSON.stringify(shared))
  await buyer.context.overridePermissions(BASE, ["geolocation", "clipboard-read", "clipboard-write", "clipboard-sanitized-write"])
  await buyer.page.evaluate(() => {
    delete navigator.share
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true })
  })
  await buyer.page.click('[aria-label^="Share"]')
  const copied = await buyer.waitText(".toast", "Link copied", 10_000)
  const clip = await buyer.page.evaluate(() => navigator.clipboard.readText().catch(() => null))
  r.check(copied === "Link copied" && clip === `${BASE}/explore/${ID.burnay}`, "without Web Share, the link is copied", `${copied} | ${clip}`)

  // ------------------------------------------------------------ Explore banner
  await buyer.goto("/explore")
  await buyer.page.waitForSelector(".feature-banner .button", { timeout: 30_000 })
  await buyer.page.click(".feature-banner .button")
  await buyer.waitPath("/search")
  await buyer.page.waitForSelector(".filter-card", { timeout: 30_000 })
  const activeChip = await buyer.waitText(".chip.active", "Textiles")
  r.check(buyer.search() === "?category=Textiles" && activeChip === "Textiles", "\"Explore trail\" opens search with the category chosen", `${buyer.search()} ${activeChip}`)

  // ------------------------------------------------------------ Notifications
  await buyer.goto("/notifications")
  await buyer.page.waitForSelector(".notification-list, [role=status]", { timeout: 30_000 })
  await buyer.waitFor(async () => (await buyer.count(".notification-list article")) > 0, 30_000)
  const items = await buyer.texts(".notification-list h3")
  r.check(items.includes("Inabel Open Studio"), "upcoming event within a week is listed", items.join(" | "))
  r.check(items.includes("A verified maker is nearby"), "verified maker near the user is listed")
  r.check(!items.includes("You can redeem a reward"), "no reward entry with 0 points")
  r.check((await buyer.text(".quiet-card p")).startsWith("Alerts appear here when you open the app"), "the \"quiet\" note is truthful", await buyer.text(".quiet-card p"))
  await buyer.shot(dir, "08-notifications")
  await buyer.page.click('input[aria-label="Location alerts"]')
  await buyer.waitFor(async () => !(await buyer.texts(".notification-list h3")).includes("A verified maker is nearby"), 30_000)
  await sleep(1500)
  await buyer.page.reload({ waitUntil: "networkidle2" })
  await buyer.page.waitForSelector('input[aria-label="Location alerts"]', { timeout: 30_000 })
  await buyer.waitFor(async () => (await buyer.count(".notification-list article")) > 0, 30_000)
  const off = await buyer.page.$eval('input[aria-label="Location alerts"]', (el) => el.checked)
  r.check(!off && !(await buyer.texts(".notification-list h3")).includes("A verified maker is nearby"), "\"Location alerts\" off is saved and hides nearby makers")

  // ------------------------------------------------------------ Repeatable reward
  // Earn points with today's stamps (manual codes read as each store owner).
  for (const [storeId, who] of [[ID.habi, "CHARO"], [ID.likha, "BEA"], [ID.tahanan, "LORNA"], [ID.amihan, "MIGUEL"]]) {
    const owner = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } })
    await withNetworkRetry(() => owner.auth.signInWithPassword({ email: env[`TEST_${who}_EMAIL`], password: env[`TEST_${who}_PASSWORD`] }))
    const { data } = await withNetworkRetry(() => owner.from("store_qr_tokens").select("manual_code").eq("store_id", storeId).single())
    await buyer.goto(`/passport?code=${data.manual_code}`)
    await buyer.waitText(".scanner-card span", "+140", 30_000)
  }
  await buyer.goto("/rewards")
  await buyer.waitText(".reward-balance strong", "560", 30_000)
  const perkButton = (title) =>
    buyer.page.evaluate((t) => {
      const a = [...document.querySelectorAll(".perk-list article")].find((x) => x.querySelector("h3")?.textContent === t)
      return a && { button: a.querySelector("button").textContent.trim(), disabled: a.querySelector("button").disabled, note: a.querySelector("p").textContent.trim() }
    }, title)
  await buyer.waitFor(() => perkButton("₱100 off any craft"), 30_000)
  await buyer.page.evaluate(() => [...document.querySelectorAll(".perk-list article")].find((x) => x.querySelector("h3")?.textContent === "₱100 off any craft").querySelector("button").click())
  await buyer.waitText(".toast", "wallet", 30_000)
  const again = await buyer.waitFor(async () => {
    const b = await perkButton("₱100 off any craft")
    return b?.button === "Redeem again" ? b : null
  }, 30_000)
  r.check(again?.button === "Redeem again" && again.note.includes("Redeemed 1 time"), "repeatable reward shows \"Redeem again\" and how many times", JSON.stringify(again))
  r.check(again?.disabled && again.note.includes("440 more points needed"), "…and needs enough points for the next one", again?.note)
  await buyer.shot(dir, "09-rewards-repeatable")

  r.check(buyer.errors.length + seller.errors.length === 0, "no uncaught page errors", [...buyer.errors, ...seller.errors].join(" | "))
  await Promise.all([buyer.context.close(), seller.context.close()])
  return { failed: r.finish(), dir }
}

// Phase 3 auth checks: redirects, role guards, sign-in/out, refresh,
// settings, onboarding. Creates one per-run seller (removed by cleanup).
import { BASE, DESKTOP, PHONE, env, newPage, outDir, reporter, sleep } from "./lib.mjs"
import { runEmail, runPassword } from "../scripts/lib/testRun.mjs"

export async function run(browser) {
  const dir = outDir("auth")
  const r = reporter("auth")
  const p = await newPage(browser, { geolocation: { latitude: 14.5547, longitude: 121.0244 } })
  const { page } = p

  // Signed-out redirect keeps the destination
  await p.goto("/plan")
  r.check(await p.waitPath("/login"), "signed-out user opening /plan is sent to /login", p.pathname())
  await page.waitForSelector(".ai-card")
  await p.shot(dir, "01-login-desktop")
  await p.shot(dir, "02-login-phone", PHONE)
  await p.clickText(".chip", "Create account")
  await page.waitForSelector('input[aria-label="Your name"]')
  await p.shot(dir, "03-signup-phone", PHONE)

  // Privacy Notice: linked under the sign-up form, readable while signed out
  const privacyHref = await page
    .$$eval("form a", (links) => links.find((l) => l.textContent.includes("Privacy Notice"))?.getAttribute("href"))
    .catch(() => null)
  r.check(privacyHref === "/privacy", "sign-up form links to the Privacy Notice", privacyHref)
  const privacy = await newPage(browser)
  await privacy.goto("/privacy")
  const privacyTitle = await privacy.waitText(".header-copy h1", "Privacy Notice")
  const privacyText = await privacy.page.evaluate(() => document.body.innerText)
  r.check(
    privacy.pathname() === "/privacy" &&
      privacyTitle === "Privacy Notice" &&
      privacyText.includes("Data Privacy Act of 2012") &&
      privacyText.includes("They are not saved"),
    "Privacy Notice opens signed out",
    privacy.pathname(),
  )
  await privacy.shot(dir, "03b-privacy-phone", PHONE)
  await privacy.context.close()

  // Plain-language errors
  await p.type('input[aria-label="Your name"]', "Duplicate Test")
  await p.type('input[aria-label="Email"]', env.TEST_MARA_EMAIL)
  await p.type('input[aria-label="Password"]', "not-the-real-pass-123")
  let dup = null
  for (let attempt = 0; attempt < 3 && !dup?.includes("already registered"); attempt++) {
    await page.click('form button[type="submit"]')
    await p.waitFor(async () => /registered|reach/.test((await p.text('[role="alert"]')) ?? ""), 30_000)
    dup = await p.text('[role="alert"]')
  }
  r.check(dup?.includes("That email is already registered"), "existing email → plain error", dup)
  await p.clickText(".chip", "Sign in")
  await p.signIn(env.TEST_MARA_EMAIL, "definitely-wrong-password")
  const wrong = await p.waitText('[role="alert"]', "Wrong")
  r.check(wrong === "Wrong email or password.", "wrong password → \"Wrong email or password.\"", wrong)
  await p.shot(dir, "04-signin-error-phone", PHONE)

  // Buyer returns to where they were; refresh keeps the session
  await p.signIn(env.TEST_MARA_EMAIL, env.TEST_MARA_PASSWORD)
  r.check(await p.waitPath("/plan"), "after sign-in the buyer returns to /plan", p.pathname())
  await page.reload({ waitUntil: "networkidle2" })
  await sleep(1500)
  r.check(p.pathname() === "/plan" && !(await page.$(".ai-card")), "refresh keeps the session", p.pathname())

  await p.goto("/profile")
  const name = await p.waitText(".profile-top h1", "Mara")
  r.check(name === "Mara Santos", "profile shows the display name", name)
  r.check(!(await page.$(".seller-switch-card")), "buyer has no \"Switch to seller view\"")

  // Buyer blocked from /seller
  // Don't wait for network idle: the toast shows for 2.6 s while the map
  // (and MapLibre) are still loading.
  await page.goto(BASE + "/seller", { waitUntil: "domcontentloaded" })
  const told = await p.waitText(".toast", "seller area")
  r.check(await p.waitPath("/"), "buyer opening /seller is sent to the map", p.pathname())
  r.check(Boolean(told), "buyer is told why")

  // Settings: rename and restore
  await p.goto("/profile")
  await page.waitForSelector('[aria-label="Profile settings"]')
  await page.click('[aria-label="Profile settings"]')
  r.check(await p.waitPath("/settings"), "Settings icon opens /settings", p.pathname())
  await page.waitForFunction(() => document.querySelector(".input-label input")?.value === "Mara Santos", { timeout: 30_000 })
  await p.shot(dir, "05-settings-phone", PHONE)
  await p.type(".input-label input", "Mara S.")
  await p.clickText("button", "Save changes")
  await p.waitText(".toast", "saved")
  await p.goto("/profile")
  r.check((await p.waitText(".profile-top h1", "Mara S.")) === "Mara S.", "display name change is saved")
  await p.goto("/settings")
  await page.waitForFunction(() => document.querySelector(".input-label input")?.value === "Mara S.", { timeout: 30_000 })
  await p.type(".input-label input", "Mara Santos")
  await p.clickText("button", "Save changes")
  await p.waitText(".toast", "saved")

  // Sign out
  await p.clickText("button", "Sign out")
  r.check(await p.waitPath("/login"), "Sign out goes to /login", p.pathname())
  await page.waitForSelector('input[aria-label="Email"]', { timeout: 30_000 })
  await p.goto("/profile")
  r.check(await p.waitPath("/login"), "after sign-out, /profile needs sign-in again", p.pathname())
  const tokens = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes("auth-token")).length)
  r.check(tokens === 0, "no session left in localStorage", `${tokens} token keys`)

  // Seller lands on their own home
  await p.goto("/")
  await p.waitPath("/login")
  await p.signIn(env.TEST_CHARO_EMAIL, env.TEST_CHARO_PASSWORD)
  r.check(await p.waitPath("/seller"), "seller lands on /seller", p.pathname())
  const hero = await p.waitText(".seller-hero h1", "Habi")
  r.check(hero === "Habi at Kultura", "seller dashboard shows their store", hero)
  await p.goto("/seller/onboarding")
  r.check(await p.waitPath("/seller"), "seller with a store cannot re-run onboarding", p.pathname())
  await p.signOut()

  // New seller (per-run account): sign-up -> onboarding -> store
  await p.clickText(".chip", "Create account")
  await page.waitForSelector('input[aria-label="Your name"]')
  await p.type('input[aria-label="Your name"]', "Run Seller")
  await p.type('input[aria-label="Email"]', runEmail("e2e-seller"))
  await p.type('input[aria-label="Password"]', runPassword())
  await page.evaluate(() => [...document.querySelectorAll('input[name="role"]')][1].click())
  await page.click('form button[type="submit"]')
  r.check(await p.waitPath("/seller/onboarding", 30_000), "new seller goes to onboarding", p.pathname())
  await page.waitForSelector(".seller-form")
  r.check(!(await page.$(".bottom-nav")), "onboarding has no bottom nav")
  await p.shot(dir, "06-onboarding-phone", PHONE)
  await page.type(".seller-form input", "Run Test Store")
  await page.type(".seller-form textarea", "Temporary store created by the automated browser checks.")
  await page.click(".photo-add")
  await p.waitText(".photo-add strong", "Current location set")
  await p.clickText("button", "Create my store")
  r.check(await p.waitPath("/seller", 30_000), "creating the store opens the dashboard", p.pathname())
  r.check((await p.waitText(".seller-hero h1", "Run Test Store")) === "Run Test Store", "dashboard shows the new store")
  await p.signOut()

  r.check(p.errors.length === 0, "no uncaught page errors", p.errors.join(" | "))
  await p.context.close()
  return { failed: r.finish(), dir }
}

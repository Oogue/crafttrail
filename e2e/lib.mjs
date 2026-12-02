// Shared helpers for browser checks (e2e/*.mjs).
// Uses the locally installed Chrome (CHROME_PATH), never downloads one.
// Screenshots go OUTSIDE the repo: $E2E_OUT or <os tmp>/craft-trail-e2e.
import puppeteer from "puppeteer-core"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

export const BASE = (process.env.E2E_BASE_URL ?? "http://localhost:4173").replace(/\/$/, "")
export const DESKTOP = { width: 1280, height: 960 }
// No isMobile flag: switching it makes Chrome reload the page mid-test.
export const PHONE = { width: 390, height: 844 }
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export const env = process.env

export function outDir(suite) {
  const dir = path.join(process.env.E2E_OUT ?? path.join(os.tmpdir(), "craft-trail-e2e"), suite)
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

export async function launch() {
  return puppeteer.launch({
    executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
    args: ["--hide-scrollbars", "--force-device-scale-factor=1"],
  })
}

/** A page wrapper with the small helpers every suite needs. */
export async function newPage(browser, { geolocation } = {}) {
  const context = await browser.createBrowserContext()
  if (geolocation) await context.overridePermissions(BASE, ["geolocation"])
  const page = await context.newPage()
  await page.setViewport(DESKTOP)
  if (geolocation) await page.setGeolocation(geolocation)
  const errors = []
  page.on("pageerror", (e) => errors.push(String(e)))
  const p = {
    page,
    context,
    errors,
    pathname: () => new URL(page.url()).pathname,
    search: () => new URL(page.url()).search,
    text: (sel) => page.$eval(sel, (el) => el.textContent.trim()).catch(() => null),
    texts: (sel) => page.$$eval(sel, (els) => els.map((el) => el.textContent.trim())),
    count: (sel) => page.$$eval(sel, (els) => els.length),
    goto: (route) => page.goto(BASE + route, { waitUntil: "networkidle2", timeout: 60_000 }),
    async waitPath(route, timeout = 20_000) {
      const t = Date.now()
      while (Date.now() - t < timeout) {
        if (p.pathname() === route) return true
        await sleep(100)
      }
      return false
    },
    async waitText(sel, needle, timeout = 20_000) {
      const t = Date.now()
      while (Date.now() - t < timeout) {
        const v = await p.text(sel)
        if (v && v.includes(needle)) return v
        await sleep(100)
      }
      return await p.text(sel)
    },
    async waitFor(fn, timeout = 20_000) {
      const t = Date.now()
      while (Date.now() - t < timeout) {
        const v = await fn()
        if (v) return v
        await sleep(150)
      }
      return await fn()
    },
    async type(sel, value) {
      await page.focus(sel)
      await page.$eval(sel, (el) => el.select?.())
      await page.keyboard.press("Backspace")
      await page.type(sel, value)
    },
    async clickText(sel, label) {
      const ok = await page.evaluate(
        (sel, label) => {
          const el = [...document.querySelectorAll(sel)].find((x) => x.textContent.trim() === label)
          if (el) el.click()
          return Boolean(el)
        },
        sel,
        label,
      )
      if (!ok) throw new Error(`no ${sel} "${label}"`)
      await sleep(150)
    },
    async shot(dir, name, viewport = DESKTOP) {
      await page.setViewport(viewport)
      await sleep(700)
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: path.join(dir, `${name}.png`) })
      await page.setViewport(DESKTOP)
      await sleep(200)
    },
    /** Sign in through the real form; retries if the network drops. */
    async signIn(email, password) {
      if (p.pathname() !== "/login") await p.goto("/login")
      for (let attempt = 0; attempt < 3; attempt++) {
        await page.waitForSelector('input[aria-label="Email"]', { timeout: 30_000 })
        await p.type('input[aria-label="Email"]', email)
        await p.type('input[aria-label="Password"]', password)
        await page.click('form button[type="submit"]')
        await p.waitFor(async () => p.pathname() !== "/login" || (await p.text('[role="alert"]')), 30_000)
        const alert = await p.text('[role="alert"]')
        if (p.pathname() !== "/login" || !/reach/i.test(alert ?? "")) return
      }
    },
    async signOut() {
      await p.goto("/settings")
      await page.waitForSelector(".input-label input")
      await p.clickText("button", "Sign out")
      await p.waitPath("/login")
      await page.waitForSelector('input[aria-label="Email"]', { timeout: 30_000 })
    },
  }
  return p
}

export function reporter(suite) {
  const results = []
  return {
    check(ok, name, detail = "") {
      results.push({ ok: Boolean(ok), name, detail })
      console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`)
    },
    finish() {
      const failed = results.filter((r) => !r.ok).length
      console.log(`\n${suite}: ${results.length - failed}/${results.length} browser checks passed`)
      return failed
    },
  }
}

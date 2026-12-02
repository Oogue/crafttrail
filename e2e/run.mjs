// Browser checks. Usage: npm run e2e [-- suite ...]
// Builds the app, serves it with `vite preview`, runs the suites, then
// removes this run's test accounts (scripts/test-cleanup.sql).
import { spawn, execFileSync } from "node:child_process"
import { BASE, launch, sleep } from "./lib.mjs"
import { cleanupRun, runId } from "../scripts/lib/testRun.mjs"

const all = ["auth", "discovery"]
const suites = process.argv.slice(2).length ? process.argv.slice(2) : all

// Final safety net (e.g. a suite crashed before its own cleanup).
let cleaned = false
const cleanup = () => {
  if (cleaned) return
  cleaned = true
  console.log(cleanupRun() ? `cleanup: run ${runId} test accounts removed` : `cleanup FAILED for run ${runId}`)
}
process.on("exit", cleanup)
process.on("SIGINT", () => process.exit(130))

execFileSync("npx", ["vite", "build"], { stdio: "ignore" })
const port = new URL(BASE).port || "4173"
const server = spawn("npx", ["vite", "preview", "--port", port, "--strictPort"], { stdio: "ignore" })
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(BASE)).ok) break
  } catch {}
  await sleep(250)
}

const browser = await launch()
let failed = 0
try {
  for (const name of suites) {
    console.log(`\n=== ${name}`)
    const { run } = await import(`./${name}.mjs`)
    const res = await run(browser)
    failed += res.failed
    console.log(`screenshots: ${res.dir}`)
    // Remove this suite's test accounts/stores before the next suite runs,
    // so test data never outlives the suite that created it.
    console.log(cleanupRun() ? "cleanup: suite test data removed" : "cleanup FAILED")
  }
} finally {
  await browser.close()
  server.kill()
}
process.exit(failed ? 1 : 0)

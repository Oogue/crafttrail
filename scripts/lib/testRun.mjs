// Per-run test data: every account a test creates is
// qa.run-<runId>-<label>@example.com, and cleanupRun() deletes exactly those
// (see scripts/test-cleanup.sql) through the Supabase CLI.
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

export const runId = String(Date.now())

export const runEmail = (label) => {
  if (!/^[a-z0-9-]+$/.test(label)) throw new Error(`bad label: ${label}`)
  return `qa.run-${runId}-${label}@example.com`
}

/** A strong random password for a throwaway test account (never printed). */
export const runPassword = () => `${crypto.randomUUID()}-Aa1!`

const projectRef = () => {
  const url = process.env.VITE_SUPABASE_URL ?? ""
  const ref = new URL(url).hostname.split(".")[0]
  if (!/^[a-z0-9]{20}$/.test(ref)) throw new Error("cannot read project ref from VITE_SUPABASE_URL")
  return ref
}

/**
 * Private verification photos have no delete policy (a seller can't pull a
 * photo under review), so a test's own Storage API remove() can't delete
 * them. Remove this run's files with the Supabase CLI instead, before the
 * accounts (and with them the store folders' owners) are deleted. Only files
 * in folders of stores owned by qa.run-<id>-* accounts are touched.
 */
function removeRunVerificationPhotos(id) {
  const sql = `select o.name from storage.objects o
    join public.stores s on s.id::text = (storage.foldername(o.name))[1]
    join auth.users u on u.id = s.owner_id
    where o.bucket_id = 'verification-photos'
      and u.email like 'qa.run-${id}-%@example.com'`
  let names = []
  for (let attempt = 1; attempt <= 3 && !names.length; attempt++) {
    try {
      const out = execFileSync("supabase", ["db", "query", `--remote=${projectRef()}`, "--read-only", sql], {
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 90_000,
      }).toString()
      const json = JSON.parse(out.slice(out.indexOf("{")))
      names = (json.rows ?? []).map((r) => r.name)
      break
    } catch {
      if (attempt === 3) return false
    }
  }
  for (const name of names) {
    if (!/^[0-9a-f-]{36}\/[\w.-]+$/.test(name)) continue
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        execFileSync(
          "supabase",
          ["storage", "rm", `ss:///verification-photos/${name}`, `--remote=${projectRef()}`, "--experimental", "--yes"],
          { stdio: ["ignore", "pipe", "pipe"], timeout: 90_000 },
        )
        break
      } catch {
        if (attempt === 3) return false
      }
    }
  }
  return true
}

/** Delete everything this run created. Safe to call more than once. */
export function cleanupRun(id = runId) {
  if (!/^\d+$/.test(id)) throw new Error(`bad run id: ${id}`)
  if (!removeRunVerificationPhotos(id)) console.error(`cleanup: could not remove run ${id} verification photos`)
  const template = fs.readFileSync(new URL("../test-cleanup.sql", import.meta.url), "utf8")
  const sql = template.replaceAll("{{RUN_ID}}", id)
  // Pass the SQL as a file: as an argument its leading "--" comments would be
  // read as CLI flags.
  const file = path.join(os.tmpdir(), `craft-trail-cleanup-${id}.sql`)
  fs.writeFileSync(file, sql)
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      execFileSync("supabase", ["db", "query", `--remote=${projectRef()}`, "--yes", "-f", file], {
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 90_000,
      })
      fs.rmSync(file, { force: true })
      return true
    } catch (e) {
      if (attempt === 3) {
        fs.rmSync(file, { force: true })
        console.error(`cleanup failed for run ${id}: ${String(e.stderr ?? e.message).slice(0, 300)}`)
        return false
      }
    }
  }
}

/** Retry a Supabase call a few times when the network drops ("fetch failed"). */
export async function withNetworkRetry(fn, attempts = 4) {
  for (let i = 1; ; i++) {
    try {
      const result = await fn()
      const msg = result?.error?.message ?? ""
      if (i < attempts && /fetch failed|network|timed out|ECONN/i.test(msg)) {
        await new Promise((r) => setTimeout(r, 1500 * i))
        continue
      }
      return result
    } catch (e) {
      if (i >= attempts || !/fetch failed|network|timed out|ECONN/i.test(String(e))) throw e
      await new Promise((r) => setTimeout(r, 1500 * i))
    }
  }
}

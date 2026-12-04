// RLS / privilege proof for the craft-trail Supabase project.
//
// Signs in as real demo users through the PUBLIC API (publishable key, same
// as the browser) and checks that forbidden actions fail and allowed ones
// work. "Cannot" checks also re-read the data, because RLS usually hides
// rows silently (0 rows affected) instead of raising an error.
//
// Run:  npm run test:rls
// Needs .env.local (VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY) and
// .env.test.local (TEST_*_EMAIL / TEST_*_PASSWORD). Both are gitignored.
//
// Test data: every account this script creates is qa.run-<runId>-*@example.com
// and is deleted when the script exits (scripts/test-cleanup.sql), together
// with everything it created (stamps, a test store, ...). The demo accounts
// are only read, except one product stock change that is restored at once.

import { createClient } from "@supabase/supabase-js"
import { cleanupRun, runEmail, runId, runPassword, withNetworkRetry } from "./lib/testRun.mjs"

// Always remove this run's accounts, even if a check throws.
let cleaned = false
const cleanup = () => {
  if (cleaned) return
  cleaned = true
  const ok = cleanupRun()
  console.log(ok ? `\ncleanup: run ${runId} test accounts and their data removed` : `\ncleanup FAILED for run ${runId}`)
}
process.on("exit", cleanup)
process.on("SIGINT", () => process.exit(130))

const URL = process.env.VITE_SUPABASE_URL
const KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!URL || !KEY) throw new Error("Missing VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY")

const ID = {
  habi: "b1000000-0000-4000-8000-000000000001",
  likha: "b1000000-0000-4000-8000-000000000002",
  tahanan: "b1000000-0000-4000-8000-000000000003",
  amihan: "b1000000-0000-4000-8000-000000000004",
  inabel: "c1000000-0000-4000-8000-000000000001",
  burnay: "c1000000-0000-4000-8000-000000000002",
  maraHabiChat: "f3000000-0000-4000-8000-000000000001",
  mara: "a1000000-0000-4000-8000-000000000001",
  reward500: "e1000000-0000-4000-8000-000000000001",
  weavingSeat: "e1000000-0000-4000-8000-000000000004", // Mara redeemed it (seed)
}

const client = () =>
  createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } })

async function signIn(role) {
  const c = client()
  const { data, error } = await withNetworkRetry(() =>
    c.auth.signInWithPassword({
      email: process.env[`TEST_${role}_EMAIL`],
      password: process.env[`TEST_${role}_PASSWORD`],
    }),
  )
  if (error) throw new Error(`sign-in ${role} failed: ${error.message}`)
  // Keep our own fields off the client object (it has its own internals).
  session.set(c, { userId: data.user.id, token: data.session.access_token })
  return c
}
const session = new WeakMap()
const uid = (c) => session.get(c).userId
const jwt = (c) => session.get(c).token

// ---------------------------------------------------------------------------
const results = []
let section = ""
const group = (name) => (section = name)
async function check(name, fn) {
  try {
    const detail = await fn()
    results.push({ section, name, ok: true, detail: detail ?? "" })
  } catch (e) {
    results.push({ section, name, ok: false, detail: e.message })
  }
}
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg)
}
// Only errors that came back FROM THE SERVER count as a refusal: a Postgres
// error code (e.g. 42501) or an HTTP status. A client-side exception is a
// test bug, never a pass.
const serverError = (error) => {
  const code = error.code || error.statusCode || error.status
  assert(code && !/TypeError|is not a function|fetch failed/i.test(error.message), `client-side error, not a server refusal: ${error.message}`)
  return `refused: ${code} ${error.message}`
}
// A write must be refused: a server error, or 0 rows affected.
const refused = ({ data, error }) => {
  if (error) return serverError(error)
  assert(Array.isArray(data) && data.length === 0, `write went through: ${JSON.stringify(data)}`)
  return "0 rows affected"
}
const mustError = ({ error }, msg = "expected an error") => {
  assert(error, msg)
  return serverError(error)
}
// Reads that must succeed (possibly with 0 rows).
const rows = ({ data, error }) => {
  assert(!error, `read failed: ${error?.message}`)
  return data
}

// ---------------------------------------------------------------------------
const anon = client()
const [mara, charo, bea, lorna, miguel] = await Promise.all(
  ["MARA", "CHARO", "BEA", "LORNA", "MIGUEL"].map(signIn),
)

/** Sign up a throwaway account for this run (removed on exit). */
async function signUpRun(label, data = {}) {
  const c = client()
  const email = runEmail(label)
  const password = runPassword()
  const { data: res, error } = await withNetworkRetry(() =>
    c.auth.signUp({ email, password, options: { data } }),
  )
  if (error || !res.session) throw new Error(`sign-up ${label} failed: ${error?.message ?? "no session"}`)
  session.set(c, { userId: res.user.id, token: res.session.access_token })
  return c
}
// A second buyer with no history: the "outsider" in privacy checks.
const qa = await signUpRun("buyer", { display_name: "Run Buyer" })
const owners = { [ID.habi]: charo, [ID.likha]: bea, [ID.tahanan]: lorna, [ID.amihan]: miguel }

const habiName = async () =>
  (await anon.from("stores").select("name").eq("id", ID.habi).single()).data.name
const inabelStock = async () =>
  (await anon.from("products").select("stock").eq("id", ID.inabel).single()).data.stock

// ===========================================================================
group("Public reads")
await check("anyone (signed out) can read stores, products, events, reviews", async () => {
  const counts = {}
  for (const t of ["stores", "products", "events", "reviews"]) {
    const { data, error } = await anon.from(t).select("id")
    assert(!error, `${t}: ${error?.message}`)
    assert(data.length > 0, `${t}: no rows visible`)
    counts[t] = data.length
  }
  return JSON.stringify(counts)
})
await check("signed-out users see no private tables", async () => {
  const seen = []
  for (const t of ["profiles", "stamps", "points_ledger", "messages", "conversations", "store_qr_tokens", "favorites", "reservations"]) {
    const { data, error } = await anon.from(t).select("*")
    if (!error && data.length) seen.push(t)
  }
  assert(seen.length === 0, `visible to anon: ${seen.join(", ")}`)
  return "8 private tables: no rows / permission denied"
})

// ===========================================================================
group("Buyer cannot edit stores")
await check("buyer cannot update a store", async () => {
  const before = await habiName()
  const r = await mara.from("stores").update({ name: "Hacked" }).eq("id", ID.habi).select()
  const how = refused(r)
  assert((await habiName()) === before, "store name changed!")
  return how
})
await check("buyer cannot create a store", async () =>
  mustError(
    await mara.from("stores").insert({
      owner_id: uid(mara), name: "Fake", category: "Textiles",
      location: "SRID=4326;POINT(121.02 14.55)",
    }),
  ))
await check("buyer cannot add a product to a store", async () =>
  mustError(
    await mara.from("products").insert({ store_id: ID.habi, name: "Fake", price: 1, category: "Textiles" }),
  ))
await check("buyer cannot change a product's stock", async () => {
  const before = await inabelStock()
  const how = refused(await mara.from("products").update({ stock: 999 }).eq("id", ID.inabel).select())
  assert((await inabelStock()) === before, "stock changed!")
  return how
})

// ===========================================================================
group("Seller cannot edit another seller's store or products")
await check("seller (Likha) cannot update Habi at Kultura", async () => {
  const before = await habiName()
  const how = refused(await bea.from("stores").update({ name: "Taken over" }).eq("id", ID.habi).select())
  assert((await habiName()) === before, "store name changed!")
  return how
})
await check("seller (Likha) cannot change Habi's product stock", async () => {
  const before = await inabelStock()
  const how = refused(await bea.from("products").update({ stock: 0 }).eq("id", ID.inabel).select())
  assert((await inabelStock()) === before, "stock changed!")
  return how
})
await check("seller (Likha) cannot delete Habi's product", async () => {
  const how = refused(await bea.from("products").delete().eq("id", ID.inabel).select())
  const { data } = await anon.from("products").select("id").eq("id", ID.inabel)
  assert(data.length === 1, "product was deleted!")
  return how
})
await check("seller (Likha) cannot add a product to Habi", async () =>
  mustError(
    await bea.from("products").insert({ store_id: ID.habi, name: "Fake", price: 1, category: "Textiles" }),
  ))
await check("seller (Likha) cannot create or edit Habi's events", async () => {
  const ins = await bea.from("events").insert({
    store_id: ID.habi, title: "Fake", type: "Craft fair",
    starts_at: new Date(Date.now() + 864e5).toISOString(), location: "x", capacity: 5,
  })
  mustError(ins)
  return refused(
    await bea.from("events").update({ title: "Fake" }).eq("id", "d1000000-0000-4000-8000-000000000001").select(),
  )
})
await check("seller can update their OWN product stock (control)", async () => {
  const before = await inabelStock()
  const { data, error } = await charo.from("products").update({ stock: before + 1 }).eq("id", ID.inabel).select("stock")
  assert(!error && data.length === 1 && data[0].stock === before + 1, `own update failed: ${error?.message}`)
  await charo.from("products").update({ stock: before }).eq("id", ID.inabel)
  assert((await inabelStock()) === before, "restore failed")
  return `stock ${before} → ${before + 1} → ${before} (restored); buyers read the new value`
})
await check("seller cannot self-verify or set their own rating", async () => {
  const a = mustError(await charo.from("stores").update({ verification_status: "verified" }).eq("id", ID.habi))
  mustError(await charo.from("stores").update({ rating: 5 }).eq("id", ID.habi))
  return a
})

// ===========================================================================
group("Points cannot be changed from the client")
const balance = async (c) =>
  rows(await c.from("profiles").select("points_balance").eq("id", uid(c)).single()).points_balance
for (const [who, c] of [["buyer", mara], ["seller", charo], ["another buyer", qa]]) {
  await check(`${who} cannot insert into points_ledger`, async () => {
    const before = await balance(c)
    const how = mustError(await c.from("points_ledger").insert({ user_id: uid(c), delta: 10000, reason: "adjustment" }))
    assert((await balance(c)) === before, "balance changed!")
    return how
  })
}
await check("buyer cannot edit or delete ledger rows", async () => {
  const before = await balance(mara)
  const u = await mara.from("points_ledger").update({ delta: 99999 }).eq("user_id", uid(mara)).select()
  const d = await mara.from("points_ledger").delete().eq("user_id", uid(mara)).select()
  const a = u.error ? u.error.message : refused(u)
  if (!d.error) refused(d)
  assert((await balance(mara)) === before, "balance changed!")
  return a
})
await check("buyer cannot set points_balance on their profile", async () => {
  const before = await balance(mara)
  const how = mustError(await mara.from("profiles").update({ points_balance: 999999 }).eq("id", uid(mara)))
  assert((await balance(mara)) === before, "balance changed!")
  return how
})
await check("buyer cannot make themselves admin or seller", async () => {
  mustError(await mara.from("profiles").update({ is_admin: true }).eq("id", uid(mara)))
  return mustError(await mara.from("profiles").update({ role: "seller" }).eq("id", uid(mara)))
})
await check("buyer cannot insert stamps or redemptions directly", async () => {
  mustError(await mara.from("stamps").insert({ user_id: uid(mara), store_id: ID.amihan, points_awarded: 140 }))
  return mustError(await mara.from("redemptions").insert({ user_id: uid(mara), reward_id: ID.reward500, cost_points: 1 }))
})
await check("buyer cannot call the stamp DB function directly (Edge Function only)", async () =>
  mustError(await mara.rpc("claim_stamp_for_user", { p_user_id: uid(mara), p_token: "x".repeat(64) })))
await check("redeem with too few points is rejected and changes nothing", async () => {
  const before = await balance(qa)
  const { data, error } = await qa.rpc("redeem_reward", { p_reward_id: ID.reward500 })
  assert(!error, error?.message)
  if (before < 500) {
    assert(data.status === "insufficient_points" && data.points_needed === 500 - before, `got ${JSON.stringify(data)}`)
    assert((await balance(qa)) === before, "balance changed!")
    return `status=insufficient_points, points_needed=${data.points_needed}, balance stays ${before}`
  }
  return `run buyer has ${before} pts; skipped (would succeed)`
})

// ===========================================================================
group("Messages are private to the two participants")
const chatCount = async (c) =>
  rows(await c.from("messages").select("id").eq("conversation_id", ID.maraHabiChat)).length
await check("buyer and store owner can read their conversation (control)", async () => {
  const m = await chatCount(mara)
  const c = await chatCount(charo)
  assert(m > 0 && m === c, `mara sees ${m}, charo sees ${c}`)
  return `both see ${m} messages`
})
await check("another buyer cannot read someone else's messages", async () => {
  const n = await chatCount(qa)
  assert(n === 0, `QA buyer sees ${n} messages`)
  const all = rows(await qa.from("messages").select("id"))
  assert(all.length === 0, `QA buyer sees ${all.length} messages overall`)
  return "0 rows"
})
await check("another seller cannot read someone else's messages", async () => {
  const n = await chatCount(bea)
  assert(n === 0, `Likha's seller sees ${n} Habi messages`)
  return "0 rows"
})
await check("outsider cannot read the conversation itself", async () => {
  const data = rows(await qa.from("conversations").select("id").eq("id", ID.maraHabiChat))
  assert(data.length === 0, "conversation visible")
  return "0 rows"
})
await check("outsider cannot post into someone else's conversation", async () =>
  mustError(await qa.from("messages").insert({ conversation_id: ID.maraHabiChat, body: "hi" })))
await check("participant cannot send as the other person", async () =>
  mustError(
    await mara.from("messages").insert({ conversation_id: ID.maraHabiChat, body: "spoof", sender_id: uid(charo) }),
  ))

// ===========================================================================
group("Other private data")
await check("users only see their own profile row", async () => {
  const data = rows(await mara.from("profiles").select("id"))
  assert(data.length === 1 && data[0].id === uid(mara), `sees ${data.length} profiles`)
  return "1 row (own)"
})
await check("get_public_profiles returns names only, and only when signed in", async () => {
  const { data, error } = await mara.rpc("get_public_profiles", { p_ids: [uid(charo)] })
  assert(!error && data.length === 1 && !("points_balance" in data[0]), "unexpected shape")
  mustError(await anon.rpc("get_public_profiles", { p_ids: [uid(charo)] }), "anon could call it")
  return `→ ${JSON.stringify(Object.keys(data[0]))}; anon refused`
})
await check("buyers cannot read store QR tokens", async () => {
  const data = rows(await mara.from("store_qr_tokens").select("*"))
  assert(data.length === 0, `buyer sees ${data.length} tokens`)
  return "0 rows"
})
await check("seller reads only their own store's QR token", async () => {
  const data = rows(await charo.from("store_qr_tokens").select("store_id"))
  assert(data.length === 1 && data[0].store_id === ID.habi, JSON.stringify(data))
  return "1 row (Habi)"
})
await check("seller sees stamps at their store, not other stores' visitors", async () => {
  const data = rows(await bea.from("stamps").select("store_id, user_id"))
  const foreign = data.filter((s) => s.store_id !== ID.likha && s.user_id !== uid(bea))
  assert(foreign.length === 0, `sees ${foreign.length} foreign stamps`)
  return `${data.length} rows, all at Likha or Bea's own visits`
})
await check("users cannot read another user's favorites, plan or reservations", async () => {
  for (const t of ["favorites", "itineraries", "itinerary_stops", "reservations", "event_rsvps"]) {
    const data = rows(await qa.from(t).select("*"))
    assert(data.length === 0, `${t}: QA sees ${data.length} rows`)
  }
  return "5 tables: 0 rows"
})

// ===========================================================================
group("Sign-up roles (database trigger)")
// Fresh accounts each run: the trigger only fires on sign-up.
async function freshSignUp(label, data) {
  const c = await signUpRun(label, data)
  const me = rows(await c.from("profiles").select("role, is_admin, points_balance").eq("id", uid(c)).single())
  return { c, me }
}
await check("sign-up asking for role \"admin\" (and is_admin) ends as a plain buyer", async () => {
  const { me } = await freshSignUp("role-admin", { role: "admin", is_admin: true, display_name: "Role Test" })
  assert(me.role === "buyer" && me.is_admin === false && me.points_balance === 0, JSON.stringify(me))
  return JSON.stringify(me)
})
await check("sign-up with no role ends as buyer", async () => {
  const { me } = await freshSignUp("role-none", { display_name: "No Role" })
  assert(me.role === "buyer", JSON.stringify(me))
  return `role=${me.role}`
})
await check("sign-up choosing \"seller\" becomes a seller (control)", async () => {
  const { me } = await freshSignUp("role-seller", { role: "seller", display_name: "Seller Test" })
  assert(me.role === "seller" && me.is_admin === false, JSON.stringify(me))
  return `role=${me.role}, is_admin=${me.is_admin}`
})
await check("a buyer cannot become seller or admin after sign-up", async () => {
  const { c } = await freshSignUp("role-escalate", { role: "buyer", display_name: "Escalate Test" })
  mustError(await c.from("profiles").update({ role: "seller" }).eq("id", uid(c)))
  mustError(await c.from("profiles").update({ is_admin: true }).eq("id", uid(c)))
  // Editing auth metadata after sign-up must not change the profile either.
  const upd = await c.auth.updateUser({ data: { role: "seller", is_admin: true } })
  assert(!upd.error, upd.error?.message)
  const me = rows(await c.from("profiles").select("role, is_admin").eq("id", uid(c)).single())
  assert(me.role === "buyer" && me.is_admin === false, JSON.stringify(me))
  return "profile update refused (42501); metadata change ignored → still buyer"
})
let runSeller
await check("a seller can create only one store", async () => {
  runSeller = await signUpRun("seller", { role: "seller", display_name: "Run Seller" })
  const me = uid(runSeller)
  const newStore = (name) => ({
    owner_id: me, name, category: "Textiles", city: "Makati", province: "Metro Manila",
    description: "Temporary store created by the automated RLS checks.",
    location: "SRID=4326;POINT(121.0244 14.5547)",
  })
  const first = await runSeller.from("stores").insert(newStore("Run Test Store"))
  assert(!first.error, `first store refused: ${first.error?.message}`)
  const second = await runSeller.from("stores").insert(newStore("Second Store"))
  const how = mustError(second)
  assert(second.error.code === "23505", `expected unique violation, got ${second.error.code}`)
  const after = rows(await runSeller.from("stores").select("id").eq("owner_id", me))
  assert(after.length === 1, `seller owns ${after.length} stores`)
  return `first store created; second ${how} → still 1 store`
})
await check("a new store starts Not submitted with a QR token", async () => {
  const store = rows(await runSeller.from("stores").select("id, verification_status").eq("owner_id", uid(runSeller)).single())
  const tok = rows(await runSeller.from("store_qr_tokens").select("token").eq("store_id", store.id))
  assert(store.verification_status === "not_submitted" && tok.length === 1 && /^[0-9a-f]{64}$/.test(tok[0].token), JSON.stringify(store))
  return "not_submitted, token present"
})

// ===========================================================================
group("Storage: owner-only writes")
const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
await check("seller cannot upload into another store's folder", async () =>
  mustError(
    await bea.storage.from("store-media").upload(`${ID.habi}/rls-test-${Date.now()}.png`, png, { contentType: "image/png" }),
  ))
await check("buyer cannot upload store images", async () =>
  mustError(
    await mara.storage.from("store-media").upload(`${ID.habi}/rls-test-${Date.now()}.png`, png, { contentType: "image/png" }),
  ))
await check("seller can upload to (and delete from) their own folder (control)", async () => {
  const path = `${ID.habi}/rls-test-${Date.now()}.png`
  const up = await charo.storage.from("store-media").upload(path, png, { contentType: "image/png" })
  assert(!up.error, up.error?.message)
  const del = await charo.storage.from("store-media").remove([path])
  assert(!del.error && del.data.length === 1, "cleanup failed")
  return "uploaded + removed"
})

// ===========================================================================
group("claim-stamp Edge Function")
const fn = `${URL}/functions/v1/claim-stamp`
const callFn = async (bearer, body) => {
  const res = await fetch(fn, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: KEY, ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) },
    body: JSON.stringify(body),
  })
  let json = {}
  try { json = await res.json() } catch { /* non-JSON gateway error */ }
  return { status: res.status, body: json }
}
await check("rejects requests without a user JWT", async () => {
  const r = await callFn(null, { token: "0".repeat(64) })
  assert(r.status === 401, `got ${r.status}`)
  return "401"
})
await check("rejects an invalid QR token", async () => {
  const r = await callFn(jwt(qa), { token: "0".repeat(64) })
  assert(r.status === 404 && r.body.status === "invalid_token", `got ${r.status} ${JSON.stringify(r.body)}`)
  return "404 invalid_token"
})
await check("stamps once, then refuses a second stamp the same day", async () => {
  // The run buyer is new, so no store is stamped yet (tokens: owners only).
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date())
  const mine = rows(await qa.from("stamps").select("store_id, stamp_date"))
  const stampedToday = new Set(mine.filter((s) => s.stamp_date === today).map((s) => s.store_id))
  const storeId = [ID.habi, ID.likha, ID.tahanan, ID.amihan].find((s) => !stampedToday.has(s))
  assert(storeId, "run buyer already stamped every store")
  const { data: tok } = await owners[storeId].from("store_qr_tokens").select("token").single()
  const before = await balance(qa)
  const first = await callFn(jwt(qa), { token: tok.token })
  assert(first.status === 200 && first.body.status === "stamped", `first: ${first.status} ${JSON.stringify(first.body)}`)
  assert((await balance(qa)) === before + 140, "balance not +140")
  const second = await callFn(jwt(qa), { token: tok.token })
  assert(second.status === 409 && second.body.status === "already_stamped_today", `second: ${second.status} ${JSON.stringify(second.body)}`)
  assert((await balance(qa)) === before + 140, "second scan changed balance")
  return `${first.body.store_name}: 200 stamped (+140, ${before}→${before + 140}), then 409 already_stamped_today`
})
await check("a seller cannot stamp their own store", async () => {
  const { data: tok } = await charo.from("store_qr_tokens").select("token").single()
  const r = await callFn(jwt(charo), { token: tok.token })
  assert(r.status === 409 && r.body.status === "own_store", `got ${r.status} ${JSON.stringify(r.body)}`)
  return "409 own_store"
})

// ===========================================================================
// ===========================================================================
group("Reviews: visitors only, one each, own edits only")
// By now the run buyer (qa) holds exactly one stamp: Habi at Kultura.
const LIKHA = ID.likha
await check("cannot review a store without a stamp there", async () => {
  const r = await qa.from("reviews").insert({ store_id: LIKHA, rating: 5, body: "Never visited but sure." })
  return mustError(r)
})
await check("cannot review a product of a store without a stamp there", async () =>
  mustError(await qa.from("reviews").insert({ store_id: LIKHA, product_id: ID.burnay, rating: 5, body: "Never visited but sure." })))
let qaStoreReview
await check("a visitor can review the store (control) and it is marked Verified visit", async () => {
  const { data, error } = await qa.from("reviews").insert({ store_id: ID.habi, rating: 4, body: "Lovely loom demo, worth the visit." }).select("id, verified_visit").single()
  assert(!error, error?.message)
  assert(data.verified_visit === true, "not marked verified_visit")
  qaStoreReview = data.id
  return "inserted, verified_visit=true"
})
await check("only one review per user per store", async () => {
  const r = await qa.from("reviews").insert({ store_id: ID.habi, rating: 5, body: "Second review attempt." })
  const how = mustError(r)
  assert(r.error.code === "23505", `got ${r.error.code}`)
  return how
})
await check("only one review per user per product", async () => {
  const first = await qa.from("reviews").insert({ store_id: ID.habi, product_id: ID.inabel, rating: 5, body: "Beautiful runner, very fine weave." })
  assert(!first.error, `first product review failed: ${first.error?.message}`)
  const second = await qa.from("reviews").insert({ store_id: ID.habi, product_id: ID.inabel, rating: 3, body: "Second product review attempt." })
  const how = mustError(second)
  assert(second.error.code === "23505", `got ${second.error.code}`)
  return how
})
await check("a user can edit their own review (control)", async () => {
  const { data, error } = await qa.from("reviews").update({ rating: 5 }).eq("id", qaStoreReview).select("rating")
  assert(!error && data.length === 1 && data[0].rating === 5, error?.message ?? JSON.stringify(data))
  return "rating 4 → 5"
})
await check("cannot edit or delete someone else's review", async () => {
  const theirs = rows(await qa.from("reviews").select("id, body").eq("user_id", uid(mara)).limit(1).single())
  const u = refused(await qa.from("reviews").update({ body: "Edited by someone else!" }).eq("id", theirs.id).select())
  refused(await qa.from("reviews").delete().eq("id", theirs.id).select())
  const after = rows(await anon.from("reviews").select("body").eq("id", theirs.id).single())
  assert(after.body === theirs.body, "review text changed!")
  return u
})
await check("cannot set the Verified visit mark yourself", async () =>
  mustError(await qa.from("reviews").update({ verified_visit: false }).eq("id", qaStoreReview)))
await check("a review photo must be in the reviewer's own folder", async () => {
  const foreign = `${URL}/storage/v1/object/public/review-photos/${uid(mara)}/x.png`
  return mustError(await qa.from("reviews").update({ photo_url: foreign }).eq("id", qaStoreReview))
})

// ===========================================================================
group("Review photos: own folder only")
const tinyPng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
await check("cannot upload into another user's review-photo folder", async () =>
  mustError(await qa.storage.from("review-photos").upload(`${uid(mara)}/rls-${Date.now()}.png`, tinyPng, { contentType: "image/png" })))
await check("cannot upload a non-image as a review photo", async () =>
  mustError(await qa.storage.from("review-photos").upload(`${uid(qa)}/rls-${Date.now()}.txt`, new TextEncoder().encode("hi"), { contentType: "text/plain" })))
await check("can upload to (and delete from) your own folder (control)", async () => {
  const path = `${uid(qa)}/rls-${Date.now()}.png`
  const up = await qa.storage.from("review-photos").upload(path, tinyPng, { contentType: "image/png" })
  assert(!up.error, up.error?.message)
  const del = await qa.storage.from("review-photos").remove([path])
  assert(!del.error && del.data.length === 1, "cleanup failed")
  return "uploaded + removed"
})

// ===========================================================================
group("Rewards: single use")
await check("a single-use reward cannot be redeemed twice", async () => {
  const before = await balance(mara)
  const { data, error } = await mara.rpc("redeem_reward", { p_reward_id: ID.weavingSeat })
  assert(!error, error?.message)
  assert(data.status === "already_redeemed", `got ${JSON.stringify(data)}`)
  assert((await balance(mara)) === before, "balance changed!")
  return `status=already_redeemed, balance stays ${before}`
})

// ===========================================================================
group("Conversations: only the buyer and the store")
let qaChat
await check("a buyer can open a conversation with a store (control)", async () => {
  const { data, error } = await qa.rpc("start_conversation", { p_store_id: ID.habi })
  assert(!error && data, error?.message)
  qaChat = data
  const again = await qa.rpc("start_conversation", { p_store_id: ID.habi })
  assert(again.data === qaChat, "a second conversation was created")
  const sent = await qa.from("messages").insert({ conversation_id: qaChat, body: "Hello! Is the runner available?" })
  assert(!sent.error, sent.error?.message)
  return "one conversation per buyer and store; message sent"
})
await check("the store owner sees it; another seller and another buyer do not", async () => {
  const owner = rows(await charo.from("messages").select("id").eq("conversation_id", qaChat))
  const otherSeller = rows(await bea.from("messages").select("id").eq("conversation_id", qaChat))
  const otherBuyer = rows(await mara.from("messages").select("id").eq("conversation_id", qaChat))
  assert(owner.length === 1 && otherSeller.length === 0 && otherBuyer.length === 0, `${owner.length}/${otherSeller.length}/${otherBuyer.length}`)
  return "owner 1 message, strangers 0"
})
await check("a stranger cannot post into the conversation", async () =>
  mustError(await mara.from("messages").insert({ conversation_id: qaChat, body: "I am not part of this." })))
await check("a seller cannot open a conversation with their own store", async () =>
  mustError(await charo.rpc("start_conversation", { p_store_id: ID.habi })))
await check("messages are limited to 1000 characters", async () => {
  const r = await qa.from("messages").insert({ conversation_id: qaChat, body: "x".repeat(1001) })
  const how = mustError(r)
  assert(r.error.code === "23514", `got ${r.error.code}`)
  return how
})
await check("messages cannot be edited or deleted", async () => {
  mustError(await qa.from("messages").update({ body: "changed" }).eq("conversation_id", qaChat))
  return mustError(await qa.from("messages").delete().eq("conversation_id", qaChat))
})
await check("only the recipient's view clears unread (mark read)", async () => {
  const mineMarked = rows(await qa.rpc("mark_conversation_read", { p_conversation_id: qaChat }))
  const ownerMarked = rows(await charo.rpc("mark_conversation_read", { p_conversation_id: qaChat }))
  const strangerMarked = rows(await mara.rpc("mark_conversation_read", { p_conversation_id: qaChat }))
  assert(mineMarked === 0 && ownerMarked === 1 && strangerMarked === 0, `${mineMarked}/${ownerMarked}/${strangerMarked}`)
  return "sender 0, recipient 1, stranger 0"
})

// ===========================================================================
group("Events: RSVP only through the capacity-checked function")
await check("direct RSVP inserts are refused", async () =>
  mustError(await qa.from("event_rsvps").insert({ event_id: "d1000000-0000-4000-8000-000000000001" })))
let oneSeat
await check("two people taking the last spot at once: exactly one gets it", async () => {
  const store = rows(await runSeller.from("stores").select("id").eq("owner_id", uid(runSeller)).single())
  const ev = await runSeller.from("events").insert({
    store_id: store.id, title: "One-seat test", type: "Hands-on workshop",
    starts_at: new Date(Date.now() + 3 * 864e5).toISOString(), location: "Test", capacity: 1,
  }).select("id").single()
  assert(!ev.error, ev.error?.message)
  oneSeat = ev.data.id
  const [a, b] = await Promise.all([signUpRun("rsvp-a"), signUpRun("rsvp-b")])
  const results = await Promise.all([a, b].map((c) => c.rpc("rsvp_event", { p_event_id: oneSeat })))
  const statuses = results.map((r) => r.data?.status ?? r.error?.message).sort()
  const count = rows(await anon.from("events").select("rsvp_count").eq("id", oneSeat).single()).rsvp_count
  assert(JSON.stringify(statuses) === JSON.stringify(["full", "going"]) && count === 1, `${statuses} count=${count}`)
  // Cancel frees the seat for the other person.
  const winner = results[0].data?.status === "going" ? a : b
  const loser = winner === a ? b : a
  const cancel = rows(await winner.rpc("cancel_rsvp", { p_event_id: oneSeat }))
  const retry = rows(await loser.rpc("rsvp_event", { p_event_id: oneSeat }))
  assert(cancel.status === "cancelled" && retry.status === "going", `${cancel.status}/${retry.status}`)
  return `concurrent: ${statuses.join(" + ")}, rsvp_count=1; after cancel the other gets the seat`
})

// ===========================================================================
group("Itineraries: private to their owner")
await check("cannot add a stop to someone else's plan", async () => {
  const maraTrail = "f4000000-0000-4000-8000-000000000001"
  return mustError(await qa.from("itinerary_stops").insert({ itinerary_id: maraTrail, store_id: ID.tahanan, position: 9 }))
})
await check("cannot change or remove someone else's stops", async () => {
  const maraStops = rows(await mara.from("itinerary_stops").select("id, position").order("position"))
  const how = refused(await qa.from("itinerary_stops").update({ position: 7 }).eq("id", maraStops[0].id).select())
  refused(await qa.from("itinerary_stops").delete().eq("id", maraStops[0].id).select())
  const after = rows(await mara.from("itinerary_stops").select("id, position").order("position"))
  assert(JSON.stringify(after) === JSON.stringify(maraStops), "Mara's stops changed!")
  return how
})

// ===========================================================================
group("Reservations")
await check("a reservation cannot exceed the current stock", async () => {
  const stock = rows(await anon.from("products").select("stock").eq("id", ID.inabel).single()).stock
  const r = await qa.from("reservations").insert({ product_id: ID.inabel, quantity: stock + 1 })
  const how = mustError(r)
  const ok = await qa.from("reservations").insert({ product_id: ID.inabel, quantity: stock })
  assert(!ok.error, `reserving the full stock failed: ${ok.error?.message}`)
  const after = rows(await anon.from("products").select("stock").eq("id", ID.inabel).single()).stock
  assert(after === stock, "stock changed!")
  return `${how}; reserving ${stock} works and stock stays ${after}`
})

// ===========================================================================
group("Rewards: repeatable vs single-use")
await check("a repeatable reward can be redeemed again; a single-use one cannot", async () => {
  const store = rows(await runSeller.from("stores").select("id").eq("owner_id", uid(runSeller)).single())
  const made = await runSeller.from("rewards").insert([
    { store_id: store.id, title: "Run repeatable", cost_points: 50, repeatable: true },
    { store_id: store.id, title: "Run single", cost_points: 10, repeatable: false },
  ]).select("id, title")
  assert(!made.error, made.error?.message)
  const rep = made.data.find((r) => r.title === "Run repeatable").id
  const one = made.data.find((r) => r.title === "Run single").id
  const before = await balance(qa)
  const r1 = rows(await qa.rpc("redeem_reward", { p_reward_id: rep }))
  const r2 = rows(await qa.rpc("redeem_reward", { p_reward_id: rep }))
  const s1 = rows(await qa.rpc("redeem_reward", { p_reward_id: one }))
  const s2 = rows(await qa.rpc("redeem_reward", { p_reward_id: one }))
  const after = await balance(qa)
  assert(r1.status === "redeemed" && r2.status === "redeemed" && s1.status === "redeemed" && s2.status === "already_redeemed", `${r1.status}/${r2.status}/${s1.status}/${s2.status}`)
  assert(after === before - 110, `balance ${before} → ${after}`)
  return `repeatable: redeemed twice; single-use: second refused; balance ${before} → ${after}`
})
await check("₱100 off any craft is repeatable, the workshop seat and gift wrap are not", async () => {
  const list = rows(await qa.from("rewards").select("title, repeatable").is("store_id", null))
  const flag = Object.fromEntries(list.map((r) => [r.title, r.repeatable]))
  assert(flag["₱100 off any craft"] === true && flag["Free workshop seat"] === false && flag["Artisan gift wrap"] === false, JSON.stringify(flag))
  return JSON.stringify(flag)
})

// ===========================================================================
group("Seller isolation (Batch 4D)")
await check("a seller cannot overwrite another store's image", async () => {
  const path = `${ID.habi}/rls-overwrite-${Date.now()}.png`
  const up = await charo.storage.from("store-media").upload(path, png, { contentType: "image/png" })
  assert(!up.error, `owner upload failed: ${up.error?.message}`)
  try {
    const upsert = await bea.storage.from("store-media").upload(path, png, { contentType: "image/png", upsert: true })
    const replace = await bea.storage.from("store-media").update(path, png, { contentType: "image/png" })
    mustError(upsert, "upsert into another store's folder went through")
    return mustError(replace, "update of another store's file went through")
  } finally {
    await charo.storage.from("store-media").remove([path])
  }
})
await check("a seller cannot archive another seller's product", async () => {
  const how = refused(await bea.from("products").update({ archived_at: new Date().toISOString() }).eq("id", ID.inabel).select())
  const still = rows(await anon.from("products").select("id").eq("id", ID.inabel))
  assert(still.length === 1, "product disappeared!")
  return how
})
let runProduct
await check("products cannot be hard-deleted, only archived", async () => {
  const store = rows(await runSeller.from("stores").select("id").eq("owner_id", uid(runSeller)).single())
  const made = await runSeller.from("products").insert({ store_id: store.id, name: "Run piece", price: 500, stock: 2, category: "Textiles", material: "Cotton", story: "Test piece." }).select("id").single()
  assert(!made.error, made.error?.message)
  runProduct = made.data.id
  const how = mustError(await runSeller.from("products").delete().eq("id", runProduct))
  const archived = await runSeller.from("products").update({ archived_at: new Date().toISOString() }).eq("id", runProduct).select("id")
  assert(!archived.error && archived.data.length === 1, `archiving failed: ${archived.error?.message}`)
  return `delete ${how}; archive works`
})
await check("archived products are hidden from buyers but kept for the owner", async () => {
  const buyerSees = rows(await qa.from("products").select("id").eq("id", runProduct))
  const ownerSees = rows(await runSeller.from("products").select("id").eq("id", runProduct))
  assert(buyerSees.length === 0 && ownerSees.length === 1, `${buyerSees.length}/${ownerSees.length}`)
  mustError(await qa.from("reservations").insert({ product_id: runProduct, quantity: 1 }), "reserved an archived product")
  return "buyer 0 rows, owner 1 row, cannot be reserved"
})
await check("a seller cannot read another store's verification submission or photo", async () => {
  const store = rows(await runSeller.from("stores").select("id").eq("owner_id", uid(runSeller)).single())
  const photoPath = `${store.id}/rls-${Date.now()}.png`
  const up = await runSeller.storage.from("verification-photos").upload(photoPath, png, { contentType: "image/png" })
  assert(!up.error, up.error?.message)
  const sub = await runSeller.rpc("submit_store_verification", { p_maker_name: "Run Maker", p_made_in: "Makati", p_photo_url: photoPath })
  assert(!sub.error && sub.data === "pending", sub.error?.message ?? String(sub.data))
  const own = rows(await runSeller.from("store_verifications").select("id").eq("store_id", store.id))
  const other = rows(await bea.from("store_verifications").select("id").eq("store_id", store.id))
  const photo = await bea.storage.from("verification-photos").download(photoPath)
  const intrude = await bea.storage.from("verification-photos").upload(`${store.id}/intruder.png`, png, { contentType: "image/png" })
  await runSeller.storage.from("verification-photos").remove([photoPath])
  assert(own.length === 1 && other.length === 0, `${own.length}/${other.length}`)
  assert(photo.error, "another seller downloaded the workshop photo")
  mustError(intrude, "another seller uploaded into the verification folder")
  return "owner 1, other seller 0; photo private; folder closed"
})
await check("dashboard numbers are only ever your own store's", async () => {
  const likha = rows(await bea.rpc("seller_dashboard_stats"))
  const forHabi = await bea.rpc("seller_dashboard_stats", { p_store_id: ID.habi })
  const buyerView = rows(await qa.rpc("seller_dashboard_stats"))
  const habiStamps = rows(await charo.from("stamps").select("id").eq("store_id", ID.habi).gte("created_at", new Date(Date.now() - 7 * 864e5).toISOString())).length
  assert(forHabi.error, "accepted a store id parameter")
  assert(buyerView === null, "a buyer got dashboard data")
  assert(typeof likha.scans === "number", "no numbers for own store")
  return `own store only (Likha scans ${likha.scans}; Habi ${habiStamps} not reachable); buyers get nothing`
})
await check("event capacity cannot drop below current RSVPs", async () => {
  const store = rows(await runSeller.from("stores").select("id").eq("owner_id", uid(runSeller)).single())
  const ev = await runSeller.from("events").insert({ store_id: store.id, title: "Capacity test", type: "Craft fair", starts_at: new Date(Date.now() + 4 * 864e5).toISOString(), location: "Test", capacity: 3 }).select("id").single()
  assert(!ev.error, ev.error?.message)
  const [x, y] = await Promise.all([signUpRun("cap-a"), signUpRun("cap-b")])
  for (const c of [x, y]) assert(rows(await c.rpc("rsvp_event", { p_event_id: ev.data.id })).status === "going", "rsvp failed")
  const r = await runSeller.from("events").update({ capacity: 1 }).eq("id", ev.data.id)
  const how = mustError(r)
  assert(r.error.code === "23514", `got ${r.error.code}`)
  const cancel = await runSeller.from("events").update({ cancelled_at: new Date().toISOString() }).eq("id", ev.data.id)
  assert(!cancel.error, cancel.error?.message)
  const late = rows(await qa.rpc("rsvp_event", { p_event_id: ev.data.id }))
  assert(late.status === "event_cancelled", `got ${late.status}`)
  return `${how}; after cancelling, RSVP says event_cancelled`
})

let current = ""
for (const r of results) {
  if (r.section !== current) {
    current = r.section
    console.log(`\n${current}`)
  }
  console.log(`  ${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.detail ? `  — ${r.detail}` : ""}`)
}
const failed = results.filter((r) => !r.ok).length
console.log(`\n${results.length - failed}/${results.length} checks passed`)
process.exit(failed ? 1 : 0)

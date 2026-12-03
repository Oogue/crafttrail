// claim-stamp: award a passport stamp for scanning a store's QR code.
//
// Request:  POST { "token": "<64 hex chars from the store QR, or the store's
//                              8-character manual code, e.g. ABCD-EFGH>" }
//           Authorization: Bearer <signed-in user's access token>
// Response: 200 { status: "stamped", store_id, store_name, points_awarded, points_balance }
//           401 { status: "unauthorized" }
//           404 { status: "invalid_token" }
//           409 { status: "already_stamped_today" | "own_store", store_id, store_name }
//           400 { status: "bad_request" }
//
// Security:
// - verify_jwt is ON: the platform rejects requests without a valid JWT.
// - We additionally resolve the user from the token with Auth (getUser), so
//   an anon key alone (also a JWT) cannot claim stamps.
// - All writes happen in public.claim_stamp_for_user, which only the service
//   role may execute. One stamp per user per store per day is enforced by a
//   unique constraint in the database, not here.

import { createClient } from "npm:@supabase/supabase-js@2"

// CORS: browsers may call this only from the app's own sites. Set the
// ALLOWED_ORIGINS secret to the deploy URL(s), comma-separated, e.g.
//   supabase secrets set ALLOWED_ORIGINS=https://crafttrail.vercel.app
// Local dev/preview origins are always allowed. Until the secret is set,
// any origin is allowed (calls still need a signed-in user's token).
const LOCAL_ORIGINS = ["http://localhost:5173", "http://localhost:4173"]
const configuredOrigins = (Deno.env.get("ALLOWED_ORIGINS") ?? "")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean)
const allowedOrigins = new Set([...LOCAL_ORIGINS, ...configuredOrigins])

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? ""
  const allow =
    configuredOrigins.length === 0 ? "*" : allowedOrigins.has(origin) ? origin : "null"
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  }
}

const statusCodes: Record<string, number> = {
  stamped: 200,
  invalid_token: 404,
  already_stamped_today: 409,
  own_store: 409,
  unknown_user: 401,
}

function serviceKey(): string {
  const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS")
  if (secretKeys) {
    const key = JSON.parse(secretKeys).default
    if (key) return key
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
}

const admin = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
})

Deno.serve(async (req) => {
  const json = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders(req), "Content-Type": "application/json" },
    })
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) })
  if (req.method !== "POST") return json(405, { status: "method_not_allowed" })

  const jwt = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "")
  if (!jwt) return json(401, { status: "unauthorized" })

  const { data: userData, error: userError } = await admin.auth.getUser(jwt)
  if (userError || !userData?.user) return json(401, { status: "unauthorized" })

  let token: unknown
  try {
    ;({ token } = await req.json())
  } catch {
    return json(400, { status: "bad_request" })
  }
  // QR tokens are 64 lowercase hex characters; manual codes are 8 letters or
  // digits (dashes and spaces allowed). Anything else is invalid without
  // touching the database.
  const value = typeof token === "string" ? token.trim() : ""
  const isQrToken = /^[0-9a-f]{64}$/.test(value)
  const isManualCode = /^[A-Za-z0-9]{8}$/.test(value.replace(/[\s-]/g, ""))
  if (!isQrToken && !isManualCode) {
    return json(404, { status: "invalid_token" })
  }

  const { data, error } = await admin.rpc("claim_stamp_for_user", {
    p_user_id: userData.user.id,
    p_token: value,
  })
  if (error) {
    console.error("claim_stamp_for_user failed", error)
    return json(500, { status: "error" })
  }

  const result = data as { status: string }
  return json(statusCodes[result.status] ?? 500, result)
})

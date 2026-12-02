// claim-stamp: award a passport stamp for scanning a store's QR code.
//
// Request:  POST { "token": "<64 hex chars from the store QR>" }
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

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  })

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
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders })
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
  // Tokens are 64 lowercase hex characters. Anything else is invalid
  // without touching the database.
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token.trim())) {
    return json(404, { status: "invalid_token" })
  }

  const { data, error } = await admin.rpc("claim_stamp_for_user", {
    p_user_id: userData.user.id,
    p_token: token.trim(),
  })
  if (error) {
    console.error("claim_stamp_for_user failed", error)
    return json(500, { status: "error" })
  }

  const result = data as { status: string }
  return json(statusCodes[result.status] ?? 500, result)
})

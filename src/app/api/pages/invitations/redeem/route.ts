import { NextResponse } from "next/server"
import { validateMutationOrigin } from "@/lib/security/origin-guard"
import { getSupabaseServerClient } from "@/utils/supabase/server"
import { checkRateLimit } from "@/lib/private-pages-rate-limit"

export const dynamic = "force-dynamic"

type Body = {
  token?: string
}

type RedeemResult = {
  ok: boolean
  error?: string
  status?: number
  pageId?: string
  pageSlug?: string
  alreadyMember?: boolean
}

export async function POST(request: Request) {
  const originValidation = validateMutationOrigin(request)
  if (!originValidation.ok) {
    return NextResponse.json(
      { ok: false, error: originValidation.reason ?? "Forbidden origin." },
      { status: 403 }
    )
  }

  const supabase = await getSupabaseServerClient()
  if (!supabase) {
    return NextResponse.json({ ok: false, error: "Supabase not configured." }, { status: 500 })
  }

  const { data: authData, error: authError } = await supabase.auth.getUser()
  if (authError || !authData.user) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 })
  }

  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip")?.trim() ??
    "unknown"
  const ipRate = checkRateLimit({
    key: `invite_redeem_ip:${clientIp}`,
    limit: 20,
    windowMs: 10 * 60 * 1000,
  })
  const userRate = checkRateLimit({
    key: `invite_redeem_user:${authData.user.id}`,
    limit: 30,
    windowMs: 10 * 60 * 1000,
  })
  if (!ipRate.ok || !userRate.ok) {
    const retryAfterMs = !ipRate.ok
      ? ipRate.retryAfterMs
      : !userRate.ok
        ? userRate.retryAfterMs
        : 0
    return NextResponse.json(
      { ok: false, error: "Too many requests." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(retryAfterMs / 1000)) } }
    )
  }

  let body: Body
  try {
    body = (await request.json()) as Body
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 })
  }

  const token = body.token?.trim() ?? ""
  if (!token || token.length < 12) {
    return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 })
  }

  // Delegate all invitation logic to the atomic SECURITY DEFINER RPC.
  // The RPC hashes the token internally, validates atomically, and inserts the
  // membership in a single transaction – removing the RLS incompatibility that
  // existed when the route performed these steps with the user's session.
  const { data: result, error: rpcError } = await supabase.rpc(
    "redeem_page_invitation",
    { p_token: token }
  )

  if (rpcError) {
    if (rpcError.message?.includes("Unauthorized") || rpcError.code === "P0001") {
      return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 })
    }
    return NextResponse.json({ ok: false, error: "Internal error." }, { status: 500 })
  }

  const payload = result as RedeemResult
  if (!payload?.ok) {
    const httpStatus = payload?.status ?? 400
    return NextResponse.json({ ok: false, error: payload?.error ?? "Error." }, { status: httpStatus })
  }

  if (payload.pageId) {
    console.info("private_page_invite_redeemed", {
      pageId: payload.pageId,
      userId: authData.user.id,
      alreadyMember: payload.alreadyMember ?? false,
    })
  }

  return NextResponse.json({
    ok: true,
    pageId: payload.pageId,
    pageSlug: payload.pageSlug,
    alreadyMember: payload.alreadyMember ?? false,
  })
}

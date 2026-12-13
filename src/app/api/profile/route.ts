import { NextResponse } from "next/server"
import { validateMutationOrigin } from "@/lib/security/origin-guard"
import { applyRateLimit } from "@/lib/api-rate-limit"
import { mapSupabaseErrorToHttp } from "@/lib/security/api-error"
import { getSupabaseServerClient } from "@/utils/supabase/server"
import { isValidUsername } from "@/lib/username-validation"

export const dynamic = "force-dynamic"

const normalizeText = (value: unknown, maxLength = 120): string | null => {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  if (!trimmed) return null
  return trimmed.slice(0, maxLength)
}

const normalizeUrl = (value: unknown): string | null => {
  const normalized = normalizeText(value, 300)
  if (!normalized) return null
  try {
    const parsed = new URL(normalized)
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null
  } catch {
    return null
  }
  return normalized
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

  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (userError || !userData.user) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 })
  }

  const rateLimited = applyRateLimit(request, "profile", userData.user.id)
  if (rateLimited) return rateLimited

  const payload = (await request.json().catch(() => ({}))) as Record<string, unknown>

  const name = normalizeText(payload.name, 80)
  const username = normalizeText(payload.username, 30)
  const country = normalizeText(payload.country, 80)
  const city = normalizeText(payload.city, 80)
  const bio = normalizeText(payload.bio, 500)
  const linkedin = normalizeUrl(payload.linkedin)
  const instagram = normalizeUrl(payload.instagram)
  const tiktok = normalizeUrl(payload.tiktok)

  if (!username || !isValidUsername(username)) {
    return NextResponse.json(
      { ok: false, error: "Invalid username format." },
      { status: 400 }
    )
  }

  const { error: updateProfileError } = await supabase
    .from("users")
    .update({ username })
    .eq("id", userData.user.id)

  if (updateProfileError) {
    const mapped = mapSupabaseErrorToHttp(updateProfileError)
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status })
  }

  const metadata = {
    ...(userData.user.user_metadata ?? {}),
    full_name: name,
    country,
    city,
    bio,
    linkedin,
    instagram,
    tiktok,
    username,
  }

  const { error: metadataError } = await supabase.auth.updateUser({
    data: metadata,
  })

  if (metadataError) {
    return NextResponse.json({ ok: false, error: "Internal server error." }, { status: 500 })
  }

  return NextResponse.json({
    ok: true,
    profile: {
      name,
      username,
      country,
      city,
      bio,
      linkedin,
      instagram,
      tiktok,
    },
  })
}

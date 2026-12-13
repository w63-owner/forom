import { NextResponse } from "next/server"
import { validateMutationOrigin } from "@/lib/security/origin-guard"
import { applyRateLimit } from "@/lib/api-rate-limit"
import { mapSupabaseErrorToHttp } from "@/lib/security/api-error"
import { getSupabaseServerClient } from "@/utils/supabase/server"

export const dynamic = "force-dynamic"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

const UNIVERSE_VALUES = [
  "MOBILITY_TRAVEL", "PUBLIC_SERVICES", "PRODUCTS_TECH", "CONSUMPTION",
  "LOCAL_LIFE", "ENERGY_UTILITIES", "MEDIA_CULTURE", "HABITAT_REAL_ESTATE",
  "PROFESSIONAL_LIFE", "LUXURY_LIFESTYLE", "FINANCE_INVESTMENT", "INNOVATION_LAB",
] as const

type CreateBody = {
  title?: string
  description?: string | null
  pageId?: string | null
  universe?: string | null
  category?: string | null
  subCategory?: string | null
  notifyComments?: boolean
  notifyVolunteers?: boolean
  notifySolutions?: boolean
  imageUrls?: Array<{ url: string }>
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

  const rateLimited = applyRateLimit(request, "propositions/create", authData.user.id)
  if (rateLimited) return rateLimited

  let body: CreateBody
  try {
    body = (await request.json()) as CreateBody
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 })
  }

  const title = body.title?.trim() ?? ""
  if (!title || title.length < 2) {
    return NextResponse.json({ ok: false, error: "title is required (min 2 chars)." }, { status: 400 })
  }
  if (title.length > 200) {
    return NextResponse.json({ ok: false, error: "title is too long (max 200 chars)." }, { status: 400 })
  }

  const pageId = body.pageId ?? null
  if (pageId !== null && !UUID_PATTERN.test(pageId)) {
    return NextResponse.json({ ok: false, error: "Invalid pageId format." }, { status: 400 })
  }

  const universe = body.universe ?? null
  if (universe !== null && !UNIVERSE_VALUES.includes(universe as (typeof UNIVERSE_VALUES)[number])) {
    return NextResponse.json({ ok: false, error: "Invalid universe value." }, { status: 400 })
  }

  const description = body.description?.trim() || null
  const imageUrls = Array.isArray(body.imageUrls) ? body.imageUrls : []

  const { data, error } = await supabase
    .from("propositions")
    .insert({
      author_id: authData.user.id,
      title,
      description,
      status: "Open",
      page_id: pageId,
      universe,
      category: body.category || null,
      sub_category: body.subCategory || null,
      notify_comments: body.notifyComments ?? true,
      notify_volunteers: body.notifyVolunteers ?? true,
      notify_solutions: body.notifySolutions ?? true,
      image_urls: imageUrls,
    })
    .select("id")
    .single()

  if (error || !data) {
    const mapped = mapSupabaseErrorToHttp(error ?? { code: "unknown" })
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status })
  }

  return NextResponse.json({ ok: true, propositionId: data.id }, { status: 201 })
}

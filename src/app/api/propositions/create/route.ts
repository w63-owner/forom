import { NextResponse } from "next/server"
import { validateMutationOrigin } from "@/lib/security/origin-guard"
import { applyRateLimit } from "@/lib/api-rate-limit"
import { mapSupabaseErrorToHttp } from "@/lib/security/api-error"
import { getSupabaseServerClient } from "@/utils/supabase/server"
import type { Database } from "@/types/supabase"

export const dynamic = "force-dynamic"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type UniverseType = Database["public"]["Enums"]["universe_type"]

// Values must match the universe_type enum in the database (src/types/supabase.ts)
const UNIVERSE_VALUES: UniverseType[] = [
  "MOBILITY_TRAVEL", "PUBLIC_SERVICES", "TECH_PRODUCTS", "CONSUMPTION",
  "LOCAL_LIFE", "ENERGY_UTILITIES", "MEDIA_CULTURE", "HOUSING_REAL_ESTATE",
  "PROFESSIONAL_LIFE", "LUXE_LIFESTYLE", "FINANCE_INVESTMENT", "INNOVATION_LAB",
]

type CreateBody = {
  title?: string
  description?: string | null
  pageId?: string | null
  universe?: UniverseType | string | null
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

  const rawUniverse = body.universe ?? null
  if (rawUniverse !== null && !UNIVERSE_VALUES.includes(rawUniverse as UniverseType)) {
    return NextResponse.json({ ok: false, error: "Invalid universe value." }, { status: 400 })
  }
  const universe = rawUniverse as UniverseType | null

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

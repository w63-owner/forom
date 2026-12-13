import { NextResponse } from "next/server"
import { validateMutationOrigin } from "@/lib/security/origin-guard"
import { applyRateLimit } from "@/lib/api-rate-limit"
import { mapSupabaseErrorToHttp } from "@/lib/security/api-error"
import { getSupabaseServerClient } from "@/utils/supabase/server"

export const dynamic = "force-dynamic"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type DeleteBody = {
  propositionId?: string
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

  const rateLimited = applyRateLimit(request, "propositions/delete", authData.user.id)
  if (rateLimited) return rateLimited

  let body: DeleteBody
  try {
    body = (await request.json()) as DeleteBody
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 })
  }

  const propositionId = body.propositionId?.trim() ?? ""
  if (!propositionId || !UUID_PATTERN.test(propositionId)) {
    return NextResponse.json({ ok: false, error: "Invalid propositionId." }, { status: 400 })
  }

  // RLS policy "propositions_delete_author_only" (from 0028) ensures only the
  // author can delete; the .eq("author_id", ...) here is a defence-in-depth layer
  // that also prevents silent no-ops being treated as successes.
  const { error, count } = await supabase
    .from("propositions")
    .delete({ count: "exact" })
    .eq("id", propositionId)
    .eq("author_id", authData.user.id)

  if (error) {
    const mapped = mapSupabaseErrorToHttp(error)
    return NextResponse.json({ ok: false, error: mapped.message }, { status: mapped.status })
  }

  if (count === 0) {
    return NextResponse.json(
      { ok: false, error: "Not found or permission denied." },
      { status: 404 }
    )
  }

  return NextResponse.json({ ok: true })
}

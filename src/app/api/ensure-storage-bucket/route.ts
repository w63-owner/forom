/**
 * @deprecated Bucket creation now happens at deploy-time via migration
 * supabase/migrations/0052_create_proposition_images_bucket.sql
 *
 * This route is kept as a lightweight liveness check only.
 * It verifies the bucket exists and returns a clear error if it does not,
 * so the upload flow in proposition-client.tsx can surface the problem early.
 *
 * The SUPABASE_SERVICE_ROLE_KEY is intentionally NOT used here.
 */
import { NextResponse } from "next/server"
import { getSupabaseServerClient } from "@/utils/supabase/server"
import { validateMutationOrigin } from "@/lib/security/origin-guard"

export const dynamic = "force-dynamic"

const BUCKET_ID = "proposition-images"

export async function POST(request: Request) {
  const originValidation = validateMutationOrigin(request)
  if (!originValidation.ok) {
    return NextResponse.json(
      { error: originValidation.reason ?? "Forbidden origin." },
      { status: 403 }
    )
  }

  const supabase = await getSupabaseServerClient()
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 500 })
  }

  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 })
  }

  // With the anon key, listBuckets() returns public buckets.
  // If the bucket is missing it means the deploy-time migration has not run.
  const { data: buckets, error } = await supabase.storage.listBuckets()
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 502 })
  }

  const exists = buckets?.some((b) => b.name === BUCKET_ID)
  if (!exists) {
    return NextResponse.json(
      {
        error:
          `Storage bucket "${BUCKET_ID}" not found. ` +
          "Run the latest Supabase migrations (0052) to create it, or create it manually in Supabase > Storage.",
      },
      { status: 503 }
    )
  }

  return NextResponse.json({ ok: true })
}

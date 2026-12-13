import { getLocale, getTranslations } from "next-intl/server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  buildInvitationNextPath,
  getInvitationErrorKey,
} from "@/lib/private-page-invitation"
import { getSupabaseServerClient } from "@/utils/supabase/server"
import InviteRedeemClient from "./redeem-client"

type Props = {
  searchParams?: Promise<{ token?: string }>
}

type InvitationPreview = {
  ok?: boolean
  status?: number
  pageName?: string
  inviterName?: string | null
}

export default async function InvitePage({ searchParams }: Props) {
  const locale = await getLocale()
  const t = await getTranslations("PrivatePages")
  const token = ((await searchParams)?.token ?? "").trim()

  if (!token) {
    return (
      <div className="flex min-h-screen items-center bg-muted/40 px-4 py-8 sm:px-6">
        <div className="mx-auto w-full max-w-md">
          <Card>
            <CardHeader>
              <CardTitle>{t("inviteInvalidTitle")}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              {t("inviteInvalidBody")}
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const supabase = await getSupabaseServerClient()
  const [authResult, previewResult] = supabase
    ? await Promise.all([
        supabase.auth.getUser(),
        supabase.rpc("get_page_invitation_preview", { p_token: token }),
      ])
    : [
        { data: { user: null } },
        { data: null, error: new Error("Supabase not configured") },
      ]
  const preview = previewResult.data as InvitationPreview | null

  if (
    previewResult.error ||
    !preview?.ok ||
    !preview.pageName
  ) {
    const errorKey = previewResult.error
      ? "inviteRedeemError"
      : getInvitationErrorKey(preview?.status ?? 500)
    return (
      <div className="flex min-h-screen items-center bg-muted/40 px-4 py-8 sm:px-6">
        <div className="mx-auto w-full max-w-md">
          <Card>
            <CardHeader>
              <CardTitle>{t("inviteFailedTitle")}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              {t(errorKey)}
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center bg-muted/40 px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <InviteRedeemClient
          token={token}
          isAuthenticated={Boolean(authResult.data.user)}
          nextPath={buildInvitationNextPath(locale, token)}
          pageName={preview.pageName}
          inviterName={preview.inviterName ?? null}
        />
      </div>
    </div>
  )
}


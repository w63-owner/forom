"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useLocale, useTranslations } from "next-intl"
import { useRouter } from "next/navigation"
import { LockKeyhole } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAuthModal } from "@/components/auth-modal-provider"
import { getInvitationErrorKey } from "@/lib/private-page-invitation"
import { getSupabaseClient } from "@/utils/supabase/client"

type Props = {
  token: string
  isAuthenticated: boolean
  nextPath: string
  pageName: string
  inviterName: string | null
}

export default function InviteRedeemClient({
  token,
  isAuthenticated,
  nextPath,
  pageName,
  inviterName,
}: Props) {
  const t = useTranslations("PrivatePages")
  const locale = useLocale()
  const router = useRouter()
  const { openAuthModal } = useAuthModal()
  const [authenticated, setAuthenticated] = useState(isAuthenticated)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setAuthenticated(isAuthenticated)
  }, [isAuthenticated])

  useEffect(() => {
    const supabase = getSupabaseClient()
    if (!supabase) return

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthenticated(Boolean(session?.user))
    })
    return () => {
      subscription.subscription.unsubscribe()
    }
  }, [])

  const redeem = async () => {
    if (!authenticated) {
      openAuthModal("signup", nextPath)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const response = await fetch("/api/pages/invitations/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      })
      const payload = (await response.json().catch(() => null)) as
        | {
            ok?: boolean
            pageSlug?: string
            error?: string
          }
        | null
      if (!response.ok || !payload?.ok || !payload.pageSlug) {
        if (response.status === 401) {
          openAuthModal("login", nextPath)
        } else {
          setError(t(getInvitationErrorKey(response.status)))
        }
        return
      }

      router.replace(`/${locale}/pages/${payload.pageSlug}`)
      router.refresh()
    } catch {
      setError(t("inviteRedeemError"))
    } finally {
      setLoading(false)
    }
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("inviteFailedTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground" role="alert">
            {error}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void redeem()}>{t("inviteRetry")}</Button>
            <Button variant="outline" onClick={() => router.push(`/${locale}`)}>
              {t("backHome")}
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="gap-5 shadow-sm hover:shadow-sm">
      <CardHeader className="gap-4">
        <div className="flex items-start gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
            <LockKeyhole className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-3">
            <Badge variant="outline">{t("invitePrivateBadge")}</Badge>
            <CardTitle className="text-xl leading-tight sm:text-2xl">
              {t("inviteJoinTitle", { page: pageName })}
            </CardTitle>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
          <Avatar
            name={inviterName || t("inviteUnknownInviter")}
            size="lg"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {inviterName || t("inviteUnknownInviter")}
            </p>
            <p className="text-sm text-muted-foreground">
              {t("inviteInviterAction")}
            </p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          {authenticated
            ? t("inviteConfirmBody")
            : t("inviteAuthenticationBody")}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          {authenticated ? (
            <>
              <Button
                className="w-full sm:w-auto"
                onClick={() => void redeem()}
                disabled={loading}
              >
                {loading ? t("inviteRedeeming") : t("inviteJoin")}
              </Button>
              <Button
                className="w-full sm:w-auto"
                variant="ghost"
                onClick={() => router.push(`/${locale}`)}
              >
                {t("inviteNotNow")}
              </Button>
            </>
          ) : (
            <>
              <Button className="w-full sm:w-auto" asChild>
                <Link
                  href={`/${locale}/login?auth=login&next=${encodeURIComponent(nextPath)}`}
                  onClick={(event) => {
                    event.preventDefault()
                    openAuthModal("login", nextPath)
                  }}
                >
                  {t("inviteLogin")}
                </Link>
              </Button>
              <Button className="w-full sm:w-auto" variant="outline" asChild>
                <Link
                  href={`/${locale}/login?auth=signup&next=${encodeURIComponent(nextPath)}`}
                  onClick={(event) => {
                    event.preventDefault()
                    openAuthModal("signup", nextPath)
                  }}
                >
                  {t("inviteCreateAccount")}
                </Link>
              </Button>
            </>
          )}
        </div>
        {!authenticated && (
          <p className="text-xs text-muted-foreground">
            {t("inviteReturnHint")}
          </p>
        )}
      </CardContent>
    </Card>
  )
}


"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toast"
import { getSupabaseClient } from "@/utils/supabase/client"
import { resolveAuthUser } from "@/utils/supabase/auth-check"

type Props = {
  propositionId: string
  authorId: string | null
  className?: string
}

export function PropositionDeleteButton({
  propositionId,
  authorId,
  className,
}: Props) {
  const router = useRouter()
  const t = useTranslations("PropositionActions")
  const { showToast } = useToast()
  const [isAuthor, setIsAuthor] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const checkAuthor = async () => {
      const supabase = getSupabaseClient()
      if (!supabase) return
      const user = await resolveAuthUser(supabase, {
        timeoutMs: 3500,
        includeServerFallback: true,
      })
      setIsAuthor(Boolean(authorId && user?.id === authorId))
    }
    void checkAuthor()
  }, [authorId])

  if (!isAuthor) return null

  const handleDelete = async () => {
    if (loading) return
    if (!window.confirm(t("deleteConfirm"))) return
    setLoading(true)
    const res = await fetch("/api/propositions/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propositionId }),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok || !body?.ok) {
      showToast({
        variant: "error",
        title: t("deleteError"),
        description: body?.error ?? t("deleteError"),
      })
      setLoading(false)
      return
    }
    showToast({ variant: "success", title: t("deleteSuccess") })
    setTimeout(() => {
      router.push("/profile?view=mes-propositions")
    }, 150)
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={className}
      onClick={handleDelete}
      disabled={loading}
    >
      {t("delete")}
    </Button>
  )
}
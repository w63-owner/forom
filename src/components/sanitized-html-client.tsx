"use client"

import type { ReactElement } from "react"
import { useEffect, useState } from "react"
import { getSafeHtmlFallback } from "@/lib/html-safe-fallback"

type Props = {
  html: string
  className?: string
}

/**
 * Renders sanitized HTML. On server and initial paint uses a safe fallback (no jsdom).
 * After mount, loads SanitizedHtml (DOMPurify) only on the client to avoid
 * ERR_REQUIRE_ESM from jsdom dependencies in the server bundle.
 */
export function SanitizedHtmlClient({ html, className }: Props) {
  const [SanitizedHtml, setSanitizedHtml] = useState<
    ((props: Props) => ReactElement) | null
  >(null)

  useEffect(() => {
    import("@/components/sanitized-html")
      .then((m) => setSanitizedHtml(() => m.SanitizedHtml))
      .catch(() => setSanitizedHtml(null))
  }, [])

  if (SanitizedHtml) {
    return <SanitizedHtml html={html} className={className} />
  }

  const safe = getSafeHtmlFallback(html)
  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  )
}

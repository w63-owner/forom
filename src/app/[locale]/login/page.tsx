import { redirect } from "next/navigation"
import { resolveAuthMode } from "@/lib/security/auth-modal-state"

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ next?: string; error?: string; auth?: string }>
}

export default async function LoginPage({ params, searchParams }: Props) {
  const { locale } = await params
  const { next, error, auth } = await searchParams
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : `/${locale}`

  const destination = new URLSearchParams()
  destination.set("auth", resolveAuthMode(auth))
  destination.set("next", safeNext)
  if (error) {
    destination.set("error", error)
  }

  redirect(`/${locale}?${destination.toString()}`)
}
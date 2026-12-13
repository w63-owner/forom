"use client"

import type { SupabaseClient } from "@supabase/supabase-js"

export type EnsureFreshSessionResult =
  | { ok: true; userId: string }
  | { ok: false; kind: "unauthenticated" | "transient" | "unknown"; reason?: string | null }

const isTransientSessionReason = (reason: string | null | undefined): boolean => {
  if (!reason) return false
  const normalized = reason.toLowerCase()
  return (
    normalized.includes("timeout") ||
    normalized.includes("network") ||
    normalized.includes("fetch") ||
    normalized.includes("refresh")
  )
}

export async function ensureFreshSession(
  supabase: SupabaseClient,
  options?: { attempts?: number }
): Promise<EnsureFreshSessionResult> {
  const attempts = Math.max(1, options?.attempts ?? 2)
  let lastReason: string | null = null
  let sawTransient = false

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      // Use getSession() instead of getUser():
      //  – getSession() reads from localStorage when the access token is still valid (no network call).
      //  – getUser() always fires a /auth/v1/user request that can hang indefinitely and dead-lock
      //    the navigator lock held by all subsequent Supabase auth operations.
      //  – The API route (/api/propositions/create) performs its own server-side getUser() validation,
      //    so this client-side check is only a UX guard (redirect to login), not the security boundary.
      const { data, error } = await Promise.race([
        supabase.auth.getSession(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("auth_getSession_timeout")), 5000)
        ),
      ])

      if (error) {
        lastReason = error.message
        if (isTransientSessionReason(error.message)) {
          sawTransient = true
          continue
        }
        return { ok: false, kind: "unknown", reason: lastReason }
      }
      if (data?.session?.user?.id) {
        return { ok: true, userId: data.session.user.id }
      }
      return { ok: false, kind: "unauthenticated", reason: "no_active_session" }
    } catch (error) {
      const reason = error instanceof Error ? error.message : "unknown_error"
      lastReason = reason
      if (isTransientSessionReason(reason)) {
        sawTransient = true
        continue
      }
      return { ok: false, kind: "unknown", reason }
    }
  }

  if (sawTransient) {
    return { ok: false, kind: "transient", reason: lastReason }
  }

  return { ok: false, kind: "unknown", reason: lastReason }
}

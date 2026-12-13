import { createBrowserClient } from "@supabase/ssr"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

let cachedClient: SupabaseClient<Database> | null | undefined

function isNavigatorLockAbortError(error: unknown): boolean {
  if (error instanceof DOMException && error.name === "AbortError") return true
  if (!(error instanceof Error)) return false
  const msg = error.message.toLowerCase()
  return (
    msg.includes("signal is aborted") ||
    msg.includes("aborted without reason")
  )
}

export const getSupabaseClient = (): SupabaseClient<Database> | null => {
  if (cachedClient !== undefined) {
    return cachedClient
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    cachedClient = null
    return cachedClient
  }

  cachedClient = createBrowserClient<Database>(url, anonKey, {
    auth: {
      lock: async <R>(name: string, acquireTimeout: number, fn: () => Promise<R>): Promise<R> => {
        if (
          typeof globalThis !== "undefined" &&
          globalThis.navigator?.locks
        ) {
          try {
            return await globalThis.navigator.locks.request(
              name,
              acquireTimeout === 0
                ? { mode: "exclusive" as const, ifAvailable: true }
                : {
                    mode: "exclusive" as const,
                    signal: AbortSignal.timeout(
                      Math.max(acquireTimeout, 0) || 5000
                    ),
                  },
              async (lock) => {
                if (lock) {
                  // Guard: release the lock if fn() hangs (prevents navigator lock deadlock).
                  // 8 s is generous enough for real network calls but prevents eternal holds.
                  return await Promise.race([
                    fn(),
                    new Promise<never>((_, reject) =>
                      setTimeout(() => reject(new Error("auth_lock_fn_timeout")), 8000)
                    ),
                  ])
                }
                return undefined as unknown as R
              }
            )
          } catch (error) {
            if (isNavigatorLockAbortError(error)) {
              if (process.env.NEXT_PUBLIC_AUTH_DEBUG === "true") {
                console.warn("[auth] navigator lock aborted, running without lock", name)
              }
              return await fn()
            }
            throw error
          }
        }
        return await fn()
      },
    },
  })
  return cachedClient
}
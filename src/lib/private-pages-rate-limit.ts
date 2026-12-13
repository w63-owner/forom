/**
 * In-memory rate limiter for Next.js API routes.
 *
 * ⚠️  KNOWN LIMITATION: This implementation is process-local.
 * In a multi-instance or edge deployment (e.g. Vercel with auto-scaling),
 * each instance maintains an independent counter, so effective limits are
 * N × limit (where N is the number of running instances).
 *
 * TODO: Replace with a distributed store (e.g. Upstash Redis via @upstash/ratelimit)
 * before scaling beyond a single instance.
 */

type LimitEntry = {
  count: number
  resetAt: number
}

const buckets = new Map<string, LimitEntry>()

/** Prune expired entries every 5 minutes to prevent unbounded memory growth. */
const CLEANUP_INTERVAL_MS = 5 * 60_000
let lastCleanup = Date.now()

function purgeExpired(now: number) {
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return
  lastCleanup = now
  for (const [key, entry] of buckets) {
    if (entry.resetAt <= now) buckets.delete(key)
  }
}

function getNow() {
  return Date.now()
}

export function checkRateLimit({
  key,
  limit,
  windowMs,
}: {
  key: string
  limit: number
  windowMs: number
}): { ok: true; remaining: number } | { ok: false; retryAfterMs: number } {
  const now = getNow()
  purgeExpired(now)

  const existing = buckets.get(key)
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, remaining: Math.max(0, limit - 1) }
  }

  if (existing.count >= limit) {
    return { ok: false, retryAfterMs: Math.max(0, existing.resetAt - now) }
  }

  existing.count += 1
  buckets.set(key, existing)
  return { ok: true, remaining: Math.max(0, limit - existing.count) }
}

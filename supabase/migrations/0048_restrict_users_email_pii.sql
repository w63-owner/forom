-- Migration 0048: Restrict email PII exposure on public.users
-- ============================================================================
-- The initial migration granted anon SELECT on public.users, which exposed
-- the email column to unauthenticated callers via the Data API (PostgREST).
--
-- Strategy:
-- • REVOKE SELECT (email) FROM anon only — unauthenticated users must NEVER
--   see any email addresses from the users table.
-- • authenticated role retains read access to email because:
--   - Server components (Next.js App Router) run with the user's JWT
--   - The email field is used as a display fallback when username is null
--   - api/notifications/route.ts uses a service-role client for bulk reads
--   - Future work: replace email fallback in UI with username, then revoke
--     from authenticated as well (tracked as tech-debt TODO below).
--
-- TODO (tech-debt): once all UI components replace `email` fallback with
-- `username` (or a placeholder), add:
--   REVOKE SELECT (email) ON public.users FROM authenticated;
-- and migrate notification email reads to a SECURITY DEFINER function.
--
-- Existing RLS policies that reference auth.jwt()->>'email' or auth.uid()
-- are unaffected: they use auth.users, not public.users.email.
-- ============================================================================

-- Revoke email column from unauthenticated callers only
REVOKE SELECT (email) ON public.users FROM anon;

-- Create a minimal public view exposing only non-PII fields.
-- security_invoker = true ensures the view respects the caller's RLS context.
-- Anon users should use this view rather than the base table.
CREATE OR REPLACE VIEW public.users_public
WITH (security_invoker = true)
AS
SELECT id, username, avatar_url, level, created_at
FROM public.users;

GRANT SELECT ON public.users_public TO anon;
GRANT SELECT ON public.users_public TO authenticated;

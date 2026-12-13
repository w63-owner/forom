-- Migration 0050: Atomic invitation redeem RPC
-- ============================================================================
-- Context
-- -------
-- The existing RLS on page_invitations and page_members only allows owners to
-- write (0040/0041). The API route in /api/pages/invitations/redeem/route.ts
-- performs these writes using the caller's session, which fails under strict
-- RLS because the caller is an invitee (not the owner).
--
-- This SECURITY DEFINER function performs the full redeem flow atomically:
--   1. Validate auth.uid() is set (never bypasses auth).
--   2. Hash the raw token using SHA-256 (pgcrypto).
--   3. Lock and validate the invitation row (not revoked, not expired, not full).
--   4. Early-return if already a member.
--   5. Atomic used_count increment with optimistic concurrency check.
--   6. Insert membership.
--   7. Return a JSON payload compatible with the existing route handler.
--
-- Security hardening
-- ------------------
-- * SET search_path = public prevents schema-injection attacks.
-- * REVOKE ALL FROM PUBLIC + GRANT TO authenticated means only logged-in users
--   can call it; anon callers receive a Postgres permission error.
-- * auth.uid() check inside the function is an extra defence-in-depth layer.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.redeem_page_invitation(p_token TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_token_hash  TEXT;
  v_invitation  RECORD;
  v_page        RECORD;
  v_exists      BOOLEAN;
BEGIN
  -- 1. Require authenticated caller
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = 'P0001';
  END IF;

  -- 2. Hash the raw token with SHA-256 (matches app-side hashInvitationToken)
  v_token_hash := encode(digest(p_token, 'sha256'), 'hex');

  -- 3. Lock the invitation row to prevent concurrent redeems
  SELECT id, page_id, expires_at, revoked_at, max_uses, used_count
  INTO v_invitation
  FROM public.page_invitations
  WHERE token_hash = v_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN json_build_object('ok', false, 'error', 'Not found', 'status', 404);
  END IF;

  IF v_invitation.revoked_at IS NOT NULL THEN
    RETURN json_build_object('ok', false, 'error', 'Invitation expired or revoked', 'status', 410);
  END IF;

  IF v_invitation.expires_at <= now() THEN
    RETURN json_build_object('ok', false, 'error', 'Invitation expired or revoked', 'status', 410);
  END IF;

  IF v_invitation.max_uses IS NOT NULL AND v_invitation.used_count >= v_invitation.max_uses THEN
    RETURN json_build_object('ok', false, 'error', 'Invitation expired or revoked', 'status', 410);
  END IF;

  -- 4. Fetch the page slug
  SELECT id, slug INTO v_page FROM public.pages WHERE id = v_invitation.page_id;
  IF NOT FOUND OR v_page.slug IS NULL THEN
    RETURN json_build_object('ok', false, 'error', 'Not found', 'status', 404);
  END IF;

  -- 5. Check if already a member
  SELECT EXISTS (
    SELECT 1 FROM public.page_members
    WHERE page_id = v_invitation.page_id AND user_id = auth.uid()
  ) INTO v_exists;

  IF v_exists THEN
    RETURN json_build_object(
      'ok', true,
      'pageId', v_page.id,
      'pageSlug', v_page.slug,
      'alreadyMember', true
    );
  END IF;

  -- 6. Atomic increment (row is already locked via FOR UPDATE)
  UPDATE public.page_invitations
  SET used_count    = used_count + 1,
      last_used_at  = now()
  WHERE id = v_invitation.id;

  -- 7. Insert membership
  INSERT INTO public.page_members (page_id, user_id, role)
  VALUES (v_invitation.page_id, auth.uid(), 'viewer')
  ON CONFLICT (page_id, user_id) DO NOTHING;

  RETURN json_build_object(
    'ok', true,
    'pageId', v_page.id,
    'pageSlug', v_page.slug,
    'alreadyMember', false
  );
END;
$$;

-- Restrict execution to authenticated users only
REVOKE ALL ON FUNCTION public.redeem_page_invitation(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_page_invitation(TEXT) TO authenticated;

COMMENT ON FUNCTION public.redeem_page_invitation(TEXT) IS
  'Atomically redeems a private-page invitation token and inserts the caller '
  'as a viewer member. Requires auth.uid(). Returns JSON payload.';

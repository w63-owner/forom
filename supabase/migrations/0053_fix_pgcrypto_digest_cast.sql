-- Migration 0053: Fix pgcrypto digest() call in redeem_page_invitation
-- ============================================================================
-- PostgreSQL cannot resolve digest(text, unknown) without an explicit cast on
-- the algorithm argument. Add ::text cast to disambiguate the overload.
-- Also ensure pgcrypto extension is enabled (idempotent CREATE IF NOT EXISTS).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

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

  -- 2. Hash the raw token with SHA-256 — explicit ::text cast required by pgcrypto
  v_token_hash := encode(digest(p_token, 'sha256'::text), 'hex');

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

  IF v_invitation.expires_at IS NOT NULL AND v_invitation.expires_at < NOW() THEN
    RETURN json_build_object('ok', false, 'error', 'Invitation expired or revoked', 'status', 410);
  END IF;

  IF v_invitation.max_uses IS NOT NULL AND v_invitation.used_count >= v_invitation.max_uses THEN
    RETURN json_build_object('ok', false, 'error', 'Invitation link has reached its maximum uses', 'status', 410);
  END IF;

  -- 4. Fetch the page slug for the redirect URL
  SELECT slug INTO v_page
  FROM public.pages
  WHERE id = v_invitation.page_id;

  IF NOT FOUND THEN
    RETURN json_build_object('ok', false, 'error', 'Page not found', 'status', 404);
  END IF;

  -- 5. Check if already a member
  SELECT EXISTS (
    SELECT 1 FROM public.page_members
    WHERE page_id = v_invitation.page_id
      AND user_id = auth.uid()
  ) INTO v_exists;

  IF v_exists THEN
    RETURN json_build_object(
      'ok', true,
      'alreadyMember', true,
      'pageSlug', v_page.slug
    );
  END IF;

  -- 6. Increment used_count atomically
  UPDATE public.page_invitations
  SET used_count = used_count + 1
  WHERE id = v_invitation.id;

  -- 7. Insert membership (ON CONFLICT DO NOTHING for idempotency)
  INSERT INTO public.page_members (page_id, user_id, role)
  VALUES (v_invitation.page_id, auth.uid(), 'member')
  ON CONFLICT (page_id, user_id) DO NOTHING;

  RETURN json_build_object(
    'ok', true,
    'alreadyMember', false,
    'pageSlug', v_page.slug
  );
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_page_invitation(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_page_invitation(TEXT) TO authenticated;

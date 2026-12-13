-- Fix invitation redemption after migrations 0053-0055 accidentally changed
-- the inserted role from the allowed value "viewer" to the invalid "member".
-- Keep the function atomic and harden name resolution for SECURITY DEFINER.

CREATE OR REPLACE FUNCTION public.redeem_page_invitation(p_token TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_token_hash TEXT;
  v_invitation RECORD;
  v_page RECORD;
  v_exists BOOLEAN;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = 'P0001';
  END IF;

  v_token_hash := pg_catalog.encode(
    extensions.digest(p_token::bytea, 'sha256'::text),
    'hex'
  );

  SELECT id, page_id, expires_at, revoked_at, max_uses, used_count
  INTO v_invitation
  FROM public.page_invitations
  WHERE token_hash = v_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.json_build_object(
      'ok', false,
      'error', 'Not found',
      'status', 404
    );
  END IF;

  IF v_invitation.revoked_at IS NOT NULL
    OR v_invitation.expires_at <= pg_catalog.now()
    OR (
      v_invitation.max_uses IS NOT NULL
      AND v_invitation.used_count >= v_invitation.max_uses
    )
  THEN
    RETURN pg_catalog.json_build_object(
      'ok', false,
      'error', 'Invitation expired or revoked',
      'status', 410
    );
  END IF;

  SELECT id, slug
  INTO v_page
  FROM public.pages
  WHERE id = v_invitation.page_id;

  IF NOT FOUND OR v_page.slug IS NULL THEN
    RETURN pg_catalog.json_build_object(
      'ok', false,
      'error', 'Not found',
      'status', 404
    );
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.page_members
    WHERE page_id = v_invitation.page_id
      AND user_id = auth.uid()
  )
  INTO v_exists;

  IF v_exists THEN
    RETURN pg_catalog.json_build_object(
      'ok', true,
      'pageId', v_page.id,
      'pageSlug', v_page.slug,
      'alreadyMember', true
    );
  END IF;

  UPDATE public.page_invitations
  SET used_count = used_count + 1,
      last_used_at = pg_catalog.now()
  WHERE id = v_invitation.id;

  INSERT INTO public.page_members (page_id, user_id, role)
  VALUES (v_invitation.page_id, auth.uid(), 'viewer')
  ON CONFLICT (page_id, user_id) DO NOTHING;

  RETURN pg_catalog.json_build_object(
    'ok', true,
    'pageId', v_page.id,
    'pageSlug', v_page.slug,
    'alreadyMember', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_page_invitation(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_page_invitation(TEXT) TO authenticated;

COMMENT ON FUNCTION public.redeem_page_invitation(TEXT) IS
  'Atomically redeems a private-page invitation as a viewer. Requires auth.uid().';

-- Expose only the minimal context needed to understand an invitation before
-- authentication. The bearer token is hashed before lookup and no email or
-- other profile data is returned.
CREATE OR REPLACE FUNCTION public.get_page_invitation_preview(p_token TEXT)
RETURNS JSON
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_token_hash TEXT;
  v_invitation RECORD;
BEGIN
  IF p_token IS NULL OR pg_catalog.length(pg_catalog.btrim(p_token)) < 12 THEN
    RETURN pg_catalog.json_build_object(
      'ok', false,
      'error', 'Not found',
      'status', 404
    );
  END IF;

  v_token_hash := pg_catalog.encode(
    extensions.digest(pg_catalog.btrim(p_token)::bytea, 'sha256'::text),
    'hex'
  );

  SELECT
    invitation.expires_at,
    invitation.revoked_at,
    invitation.max_uses,
    invitation.used_count,
    page.name AS page_name,
    inviter.username AS inviter_name
  INTO v_invitation
  FROM public.page_invitations AS invitation
  JOIN public.pages AS page
    ON page.id = invitation.page_id
  JOIN public.users AS inviter
    ON inviter.id = invitation.created_by
  WHERE invitation.token_hash = v_token_hash;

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

  RETURN pg_catalog.json_build_object(
    'ok', true,
    'pageName', v_invitation.page_name,
    'inviterName', v_invitation.inviter_name
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_page_invitation_preview(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_page_invitation_preview(TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.get_page_invitation_preview(TEXT) TO authenticated;

COMMENT ON FUNCTION public.get_page_invitation_preview(TEXT) IS
  'Returns the page name and inviter username for an active invitation token.';

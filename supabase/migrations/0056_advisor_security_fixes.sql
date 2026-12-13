-- Migration 0056: Supabase advisor security fixes
-- 1. Enable RLS on discover_categories (ERROR: rls_disabled_in_public)
-- 2. Restore set_comment_solution_atomic (SECURITY: missing from production despite migration 0037)
-- 3. Fix SET search_path on 6 trigger functions (WARN: function_search_path_mutable)
-- 4. REVOKE EXECUTE from PUBLIC on SECURITY DEFINER trigger/admin functions (WARN: anon_security_definer_function_executable)

-- ============================================================================
-- 1. discover_categories: enable RLS (read-only lookup table)
-- ============================================================================
ALTER TABLE public.discover_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public read discover_categories" ON public.discover_categories;
CREATE POLICY "public read discover_categories"
  ON public.discover_categories
  FOR SELECT
  TO public
  USING (true);

-- ============================================================================
-- 2. Restore set_comment_solution_atomic
-- (Exists in migration 0037 history but absent from pg_proc – recreate idempotently)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_comment_solution_atomic(
  p_proposition_id uuid,
  p_comment_id     uuid,
  p_next_value     boolean,
  p_actor_user_id  uuid
)
RETURNS TABLE(ok boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_author_id      uuid;
  v_comment_exists boolean;
BEGIN
  IF auth.uid() IS NULL OR auth.uid() <> p_actor_user_id THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = 'P0001';
  END IF;

  SELECT author_id INTO v_author_id
  FROM public.propositions
  WHERE id = p_proposition_id;

  IF v_author_id IS NULL OR v_author_id <> p_actor_user_id THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = 'P0001';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.comments
    WHERE id = p_comment_id
      AND proposition_id = p_proposition_id
  ) INTO v_comment_exists;

  IF NOT v_comment_exists THEN
    RAISE EXCEPTION 'Comment/proposition mismatch' USING ERRCODE = 'P0001';
  END IF;

  IF p_next_value THEN
    UPDATE public.comments
    SET is_solution = (id = p_comment_id)
    WHERE proposition_id = p_proposition_id;
  ELSE
    UPDATE public.comments
    SET is_solution = false
    WHERE id = p_comment_id
      AND proposition_id = p_proposition_id;
  END IF;

  RETURN QUERY SELECT true;
END;
$$;

COMMENT ON FUNCTION public.set_comment_solution_atomic(uuid, uuid, boolean, uuid) IS
  'Atomically marks/unmarks proposition comment solution with authorization guard.';

GRANT EXECUTE ON FUNCTION public.set_comment_solution_atomic(uuid, uuid, boolean, uuid)
  TO authenticated;

-- ============================================================================
-- 3. Add SET search_path = public to trigger functions with mutable search_path
-- ============================================================================

-- 3a. page_parent_requests_auto_approve
CREATE OR REPLACE FUNCTION public.page_parent_requests_auto_approve()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.pages p
    WHERE p.id = new.parent_page_id
      AND p.owner_id = new.requested_by
  ) THEN
    new.status      := 'approved';
    new.reviewed_at := now();
    new.reviewed_by := new.requested_by;
  END IF;
  RETURN new;
END;
$$;

-- 3b. apply_page_parent_request
CREATE OR REPLACE FUNCTION public.apply_page_parent_request()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF new.status = 'approved' THEN
    UPDATE public.pages
    SET parent_page_id = new.parent_page_id
    WHERE id = new.child_page_id;
  ELSIF new.status = 'rejected' THEN
    UPDATE public.pages
    SET parent_page_id = null
    WHERE id = new.child_page_id
      AND parent_page_id = new.parent_page_id;
  END IF;
  RETURN new;
END;
$$;

-- 3c. update_votes_count
CREATE OR REPLACE FUNCTION public.update_votes_count()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  PERFORM set_config('app.allow_votes_count_update', 'true', true);
  UPDATE public.propositions p
  SET votes_count = (
    SELECT COALESCE(
      SUM(CASE
        WHEN v.type = 'Upvote'   THEN  1
        WHEN v.type = 'Downvote' THEN -1
        ELSE 0
      END),
      0
    )
    FROM public.votes v
    WHERE v.proposition_id = p.id
  )
  WHERE p.id = COALESCE(NEW.proposition_id, OLD.proposition_id);
  PERFORM set_config('app.allow_votes_count_update', 'false', true);
  RETURN NULL;
END;
$$;

-- 3d. validate_propositions_update
CREATE OR REPLACE FUNCTION public.validate_propositions_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_page_owner_id uuid;
BEGIN
  -- Immutable: votes_count only via vote trigger
  IF OLD.votes_count IS DISTINCT FROM NEW.votes_count THEN
    IF current_setting('app.allow_votes_count_update', true) <> 'true' THEN
      RAISE EXCEPTION 'votes_count cannot be manually modified'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  -- Content integrity: only Author can modify title, description, image_urls
  IF (OLD.title       IS DISTINCT FROM NEW.title)
     OR (OLD.description IS DISTINCT FROM NEW.description)
     OR (OLD.image_urls  IS DISTINCT FROM NEW.image_urls) THEN
    IF OLD.author_id IS NULL OR OLD.author_id <> auth.uid() THEN
      RAISE EXCEPTION 'Only the author can modify title, description, or images'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  -- Status logic
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    IF OLD.page_id IS NULL THEN
      IF OLD.author_id IS NULL OR OLD.author_id <> auth.uid() THEN
        RAISE EXCEPTION 'Only the author can change status for orphan propositions'
          USING ERRCODE = 'check_violation';
      END IF;
    ELSE
      SELECT owner_id INTO v_page_owner_id
      FROM public.pages WHERE id = OLD.page_id;
      IF v_page_owner_id IS NULL OR v_page_owner_id <> auth.uid() THEN
        RAISE EXCEPTION 'Only the page owner can change status for page-linked propositions'
          USING ERRCODE = 'check_violation';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- 3e. enforce_parent_link_update
CREATE OR REPLACE FUNCTION public.enforce_parent_link_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND auth.uid() <> old.owner_id THEN
    IF new.owner_id              IS DISTINCT FROM old.owner_id
      OR new.name                IS DISTINCT FROM old.name
      OR new.slug                IS DISTINCT FROM old.slug
      OR new.description         IS DISTINCT FROM old.description
      OR new.is_verified         IS DISTINCT FROM old.is_verified
      OR new.reactivity_score    IS DISTINCT FROM old.reactivity_score
      OR new.website_url         IS DISTINCT FROM old.website_url
      OR new.category            IS DISTINCT FROM old.category
      OR new.certification_type  IS DISTINCT FROM old.certification_type
      OR new.created_at          IS DISTINCT FROM old.created_at
    THEN
      RAISE EXCEPTION 'Only parent_page_id can be updated by non-owners';
    END IF;
  END IF;
  RETURN new;
END;
$$;

-- 3f. slugify_page_name
CREATE OR REPLACE FUNCTION public.slugify_page_name()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF new.slug IS NULL OR new.slug = '' THEN
    new.slug := lower(regexp_replace(new.name, '[^a-zA-Z0-9]+', '-', 'g'));
    new.slug := trim(both '-' from new.slug);

    IF new.slug IS NULL OR new.slug = '' THEN
      new.slug := 'page-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
    END IF;
  END IF;
  RETURN new;
END;
$$;

-- ============================================================================
-- 4. REVOKE EXECUTE from PUBLIC on internal SECURITY DEFINER functions
-- (trigger functions and admin-only functions that must not be callable via REST)
-- ============================================================================

-- Auth hook (called by auth.users trigger, not by API consumers)
REVOKE EXECUTE ON FUNCTION public.handle_new_user()
  FROM PUBLIC;

-- Notification trigger functions
REVOKE EXECUTE ON FUNCTION public.notify_on_comment_insert()
  FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.notify_on_volunteer_insert()
  FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.notify_on_proposition_status_update()
  FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.notify_on_comment_solution_update()
  FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.notify_on_page_parent_request_insert()
  FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.notify_on_proposition_status_change()
  FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.notify_on_proposition_insert_linked()
  FROM PUBLIC;

-- Translation cache invalidation trigger functions
REVOKE EXECUTE ON FUNCTION public.invalidate_proposition_translations()
  FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.invalidate_comment_translations()
  FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.invalidate_page_translations()
  FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.cleanup_orphan_translations()
  FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.cleanup_page_translations()
  FROM PUBLIC;

-- Admin/cron-only function
REVOKE EXECUTE ON FUNCTION public.purge_old_notifications(int)
  FROM PUBLIC;

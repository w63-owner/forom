-- Migration 0051: Fix SECURITY DEFINER search_path + storage ownership policies
-- ============================================================================
-- Context
-- -------
-- Functions in 0046/0047 were created as SECURITY DEFINER without
-- SET search_path, making them vulnerable to search_path hijacking attacks
-- where a user creates an object in a schema that takes precedence over public.
--
-- Additionally, the proposition-images Storage bucket allows any authenticated
-- user to upload objects to any path.  We tighten this to the caller's user_id
-- prefix, matching the path pattern already used in the client:
--   `${user.id}/${Date.now()}-${i}.${ext}`
-- ============================================================================

-- ============================================================================
-- 1. Translation trigger functions – add SET search_path = public
-- ============================================================================

CREATE OR REPLACE FUNCTION public.invalidate_proposition_translations()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.title IS DISTINCT FROM NEW.title
     OR OLD.description IS DISTINCT FROM NEW.description THEN
    DELETE FROM public.translations
    WHERE source_table = 'propositions' AND source_id = OLD.id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.invalidate_comment_translations()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.content IS DISTINCT FROM NEW.content THEN
    DELETE FROM public.translations
    WHERE source_table = 'comments' AND source_id = OLD.id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.cleanup_orphan_translations()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.translations
  WHERE source_table = TG_TABLE_NAME AND source_id = OLD.id;
  RETURN OLD;
END;
$$;

CREATE OR REPLACE FUNCTION public.invalidate_page_translations()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.description IS DISTINCT FROM NEW.description THEN
    DELETE FROM public.translations
    WHERE source_table = 'pages'
      AND source_id = OLD.id
      AND source_field = 'description';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.cleanup_page_translations()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.translations
  WHERE source_table = 'pages' AND source_id = OLD.id;
  RETURN OLD;
END;
$$;

-- ============================================================================
-- 2. Storage: proposition-images – enforce user-scoped paths
-- ============================================================================

-- Remove the overly-permissive INSERT policy from 0011
DROP POLICY IF EXISTS "Authenticated users can upload proposition images"
  ON storage.objects;

-- INSERT: each user may only upload under their own user_id/ prefix
CREATE POLICY "users upload own proposition images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'proposition-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- UPDATE (upsert): same ownership constraint
DROP POLICY IF EXISTS "users update own proposition images" ON storage.objects;
CREATE POLICY "users update own proposition images"
ON storage.objects
FOR UPDATE
TO authenticated
USING  (bucket_id = 'proposition-images' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'proposition-images' AND (storage.foldername(name))[1] = auth.uid()::text);

-- DELETE: owner only
DROP POLICY IF EXISTS "users delete own proposition images" ON storage.objects;
CREATE POLICY "users delete own proposition images"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'proposition-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

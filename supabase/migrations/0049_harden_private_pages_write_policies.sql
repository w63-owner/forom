-- Migration 0049: Harden write policies for private page content
-- ============================================================================
-- Context
-- -------
-- After 0040/0041, SELECT on propositions, comments, votes, etc. already
-- requires can_read_page(page_id). But INSERT/UPDATE/DELETE still only check
-- user ownership (user_id = auth.uid() or author_id = auth.uid()), meaning a
-- user who knows a private page's proposition_id could POST a comment or vote.
--
-- Fix strategy: RESTRICTIVE policies.  In Postgres RLS, permissive policies
-- are ORed; a RESTRICTIVE policy acts as a mandatory AND condition layered on
-- top.  This lets us tighten INSERT without touching the existing permissive
-- policies (or breaking UPDATE/DELETE which are ownership-only by design).
-- ============================================================================

-- ============================================================================
-- 1. page_parent_requests: restrict SELECT to the parties involved
-- ============================================================================
DROP POLICY IF EXISTS "public read page parent requests" ON public.page_parent_requests;

CREATE POLICY "read page parent requests by parties"
ON public.page_parent_requests
FOR SELECT
TO authenticated
USING (
  requested_by = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.pages parent
    WHERE parent.id = parent_page_id
      AND parent.owner_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.pages child
    WHERE child.id = child_page_id
      AND child.owner_id = auth.uid()
  )
);

-- ============================================================================
-- 2. propositions: INSERT must target a readable page
-- ============================================================================
DROP POLICY IF EXISTS "propositions_restrict_insert_to_readable_pages" ON public.propositions;

CREATE POLICY "propositions_restrict_insert_to_readable_pages"
ON public.propositions
AS RESTRICTIVE
FOR INSERT
TO authenticated
WITH CHECK (
  page_id IS NULL
  OR public.can_read_page(page_id)
);

-- ============================================================================
-- 3. comments: INSERT must target a proposition on a readable page
-- ============================================================================
DROP POLICY IF EXISTS "comments_restrict_insert_to_readable_pages" ON public.comments;

CREATE POLICY "comments_restrict_insert_to_readable_pages"
ON public.comments
AS RESTRICTIVE
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.propositions p
    WHERE p.id = comments.proposition_id
      AND (p.page_id IS NULL OR public.can_read_page(p.page_id))
  )
);

-- ============================================================================
-- 4. votes: INSERT must target a proposition on a readable page
-- ============================================================================
DROP POLICY IF EXISTS "votes_restrict_insert_to_readable_pages" ON public.votes;

CREATE POLICY "votes_restrict_insert_to_readable_pages"
ON public.votes
AS RESTRICTIVE
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.propositions p
    WHERE p.id = votes.proposition_id
      AND (p.page_id IS NULL OR public.can_read_page(p.page_id))
  )
);

-- ============================================================================
-- 5. comment_votes: INSERT must target a comment on a readable page
-- ============================================================================
DROP POLICY IF EXISTS "comment_votes_restrict_insert_to_readable_pages" ON public.comment_votes;

CREATE POLICY "comment_votes_restrict_insert_to_readable_pages"
ON public.comment_votes
AS RESTRICTIVE
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.comments c
    JOIN public.propositions p ON p.id = c.proposition_id
    WHERE c.id = comment_votes.comment_id
      AND (p.page_id IS NULL OR public.can_read_page(p.page_id))
  )
);

-- ============================================================================
-- 6. volunteers: INSERT must target a proposition on a readable page
-- ============================================================================
DROP POLICY IF EXISTS "volunteers_restrict_insert_to_readable_pages" ON public.volunteers;

CREATE POLICY "volunteers_restrict_insert_to_readable_pages"
ON public.volunteers
AS RESTRICTIVE
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.propositions p
    WHERE p.id = volunteers.proposition_id
      AND (p.page_id IS NULL OR public.can_read_page(p.page_id))
  )
);

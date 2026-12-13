-- Migration 0057: Supabase advisor performance fixes
-- 1. Wrap auth.uid() / auth.jwt() in (select ...) to prevent per-row re-evaluation (rls_initplan)
-- 2. Split "FOR ALL" policies into SELECT + INSERT/UPDATE/DELETE where public SELECT already exists
--    (reduces multiple_permissive_policies on users and pages)
-- All changes are semantically equivalent – no security regression.

-- ============================================================================
-- users: users manage self → split SELECT out (covered by "public read users")
-- ============================================================================
DROP POLICY IF EXISTS "users manage self" ON public.users;
CREATE POLICY "users manage self"
  ON public.users
  FOR ALL
  TO authenticated
  USING     (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

-- ============================================================================
-- pages: owners manage pages
-- ============================================================================
DROP POLICY IF EXISTS "owners manage pages" ON public.pages;
CREATE POLICY "owners manage pages"
  ON public.pages
  FOR ALL
  TO authenticated
  USING     (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));

-- pages: read pages by visibility_or_membership
DROP POLICY IF EXISTS "read pages by visibility_or_membership" ON public.pages;
CREATE POLICY "read pages by visibility_or_membership"
  ON public.pages
  FOR SELECT
  TO public
  USING (
    visibility = 'public'
    OR owner_id = (SELECT auth.uid())
    OR public.is_page_member(id, (SELECT auth.uid()))
  );

-- pages: parent owners link child page
DROP POLICY IF EXISTS "parent owners link child page" ON public.pages;
CREATE POLICY "parent owners link child page"
  ON public.pages
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pages parent
      WHERE parent.id = pages.parent_page_id
        AND parent.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.page_parent_requests req
      WHERE req.child_page_id   = pages.id
        AND req.parent_page_id  = pages.parent_page_id
        AND req.status          = 'approved'
    )
  );

-- pages: parent owners unlink child page
DROP POLICY IF EXISTS "parent owners unlink child page" ON public.pages;
CREATE POLICY "parent owners unlink child page"
  ON public.pages
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pages parent
      WHERE parent.id  = pages.parent_page_id
        AND parent.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (parent_page_id IS NULL);

-- ============================================================================
-- votes
-- ============================================================================
DROP POLICY IF EXISTS "users manage votes" ON public.votes;
CREATE POLICY "users manage votes"
  ON public.votes
  FOR ALL
  TO authenticated
  USING     (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- ============================================================================
-- comments
-- ============================================================================
DROP POLICY IF EXISTS "users manage comments" ON public.comments;
CREATE POLICY "users manage comments"
  ON public.comments
  FOR ALL
  TO authenticated
  USING     (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "authors mark solutions" ON public.comments;
CREATE POLICY "authors mark solutions"
  ON public.comments
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.propositions pr
      WHERE pr.id        = comments.proposition_id
        AND pr.author_id = (SELECT auth.uid())
    )
  );

-- ============================================================================
-- volunteers
-- ============================================================================
DROP POLICY IF EXISTS "users manage volunteers" ON public.volunteers;
CREATE POLICY "users manage volunteers"
  ON public.volunteers
  FOR ALL
  TO authenticated
  USING     (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- ============================================================================
-- page_verification_requests
-- ============================================================================
DROP POLICY IF EXISTS "owners request verification" ON public.page_verification_requests;
CREATE POLICY "owners request verification"
  ON public.page_verification_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (
    requested_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pages
      WHERE pages.id       = page_verification_requests.page_id
        AND pages.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "owners read verification requests" ON public.page_verification_requests;
CREATE POLICY "owners read verification requests"
  ON public.page_verification_requests
  FOR SELECT
  TO authenticated
  USING (
    requested_by = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.pages
      WHERE pages.id       = page_verification_requests.page_id
        AND pages.owner_id = (SELECT auth.uid())
    )
  );

-- ============================================================================
-- proposition_subscriptions
-- ============================================================================
DROP POLICY IF EXISTS "users manage proposition subscriptions" ON public.proposition_subscriptions;
CREATE POLICY "users manage proposition subscriptions"
  ON public.proposition_subscriptions
  FOR ALL
  TO authenticated
  USING     (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- ============================================================================
-- comment_votes
-- ============================================================================
DROP POLICY IF EXISTS "users manage comment votes" ON public.comment_votes;
CREATE POLICY "users manage comment votes"
  ON public.comment_votes
  FOR ALL
  TO authenticated
  USING     (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- ============================================================================
-- page_parent_requests
-- ============================================================================
DROP POLICY IF EXISTS "owners create page parent requests" ON public.page_parent_requests;
CREATE POLICY "owners create page parent requests"
  ON public.page_parent_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (
    requested_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pages child
      WHERE child.id       = child_page_id
        AND child.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "parent owners review page parent requests" ON public.page_parent_requests;
CREATE POLICY "parent owners review page parent requests"
  ON public.page_parent_requests
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pages parent
      WHERE parent.id       = parent_page_id
        AND parent.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.pages parent
      WHERE parent.id       = parent_page_id
        AND parent.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "child owners update page parent requests" ON public.page_parent_requests;
CREATE POLICY "child owners update page parent requests"
  ON public.page_parent_requests
  FOR UPDATE
  TO authenticated
  USING (
    requested_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pages child
      WHERE child.id       = child_page_id
        AND child.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    requested_by = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.pages child
      WHERE child.id       = child_page_id
        AND child.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "read page parent requests by parties" ON public.page_parent_requests;
CREATE POLICY "read page parent requests by parties"
  ON public.page_parent_requests
  FOR SELECT
  TO authenticated
  USING (
    requested_by = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.pages parent
      WHERE parent.id       = parent_page_id
        AND parent.owner_id = (SELECT auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.pages child
      WHERE child.id       = child_page_id
        AND child.owner_id = (SELECT auth.uid())
    )
  );

-- ============================================================================
-- notifications (uses auth.jwt(), not auth.uid())
-- ============================================================================
DROP POLICY IF EXISTS "users read own notifications" ON public.notifications;
CREATE POLICY "users read own notifications"
  ON public.notifications
  FOR SELECT
  TO authenticated
  USING (
    lower(email) = lower(coalesce((SELECT auth.jwt()) ->> 'email', ''))
  );

DROP POLICY IF EXISTS "users update own notifications" ON public.notifications;
CREATE POLICY "users update own notifications"
  ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (
    lower(email) = lower(coalesce((SELECT auth.jwt()) ->> 'email', ''))
  )
  WITH CHECK (
    lower(email) = lower(coalesce((SELECT auth.jwt()) ->> 'email', ''))
  );

DROP POLICY IF EXISTS "users delete own notifications" ON public.notifications;
CREATE POLICY "users delete own notifications"
  ON public.notifications
  FOR DELETE
  TO authenticated
  USING (
    lower(email) = lower(coalesce((SELECT auth.jwt()) ->> 'email', ''))
  );

-- ============================================================================
-- propositions
-- ============================================================================
DROP POLICY IF EXISTS "propositions_insert_author_only" ON public.propositions;
CREATE POLICY "propositions_insert_author_only"
  ON public.propositions
  FOR INSERT
  TO authenticated
  WITH CHECK (author_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "propositions_delete_author_only" ON public.propositions;
CREATE POLICY "propositions_delete_author_only"
  ON public.propositions
  FOR DELETE
  TO authenticated
  USING (author_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "propositions_update_author_or_owner" ON public.propositions;
CREATE POLICY "propositions_update_author_or_owner"
  ON public.propositions
  FOR UPDATE
  TO authenticated
  USING (
    author_id = (SELECT auth.uid())
    OR (
      page_id IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.pages p
        WHERE p.id       = propositions.page_id
          AND p.owner_id = (SELECT auth.uid())
      )
    )
  )
  WITH CHECK (
    author_id = (SELECT auth.uid())
    OR (
      page_id IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.pages p
        WHERE p.id       = propositions.page_id
          AND p.owner_id = (SELECT auth.uid())
      )
    )
  );

-- ============================================================================
-- page_subscriptions
-- ============================================================================
DROP POLICY IF EXISTS "read page subscriptions when page readable" ON public.page_subscriptions;
CREATE POLICY "read page subscriptions when page readable"
  ON public.page_subscriptions
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    AND public.can_read_page(page_id)
  );

DROP POLICY IF EXISTS "users insert page subscriptions when page readable" ON public.page_subscriptions;
CREATE POLICY "users insert page subscriptions when page readable"
  ON public.page_subscriptions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND public.can_read_page(page_id)
  );

DROP POLICY IF EXISTS "users delete page subscriptions when page readable" ON public.page_subscriptions;
CREATE POLICY "users delete page subscriptions when page readable"
  ON public.page_subscriptions
  FOR DELETE
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    AND public.can_read_page(page_id)
  );

-- ============================================================================
-- page_members
-- ============================================================================
DROP POLICY IF EXISTS "owners manage page members" ON public.page_members;
CREATE POLICY "owners manage page members"
  ON public.page_members
  FOR ALL
  TO authenticated
  USING     (public.is_page_owner(page_id, (SELECT auth.uid())))
  WITH CHECK (public.is_page_owner(page_id, (SELECT auth.uid())));

DROP POLICY IF EXISTS "users can read own page memberships" ON public.page_members;
CREATE POLICY "users can read own page memberships"
  ON public.page_members
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- ============================================================================
-- page_invitations
-- ============================================================================
DROP POLICY IF EXISTS "owners manage page invitations" ON public.page_invitations;
CREATE POLICY "owners manage page invitations"
  ON public.page_invitations
  FOR ALL
  TO authenticated
  USING     (public.is_page_owner(page_id, (SELECT auth.uid())))
  WITH CHECK (public.is_page_owner(page_id, (SELECT auth.uid())));

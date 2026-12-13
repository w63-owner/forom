-- Migration: create proposition-images storage bucket at deploy-time
-- This replaces the runtime bucket creation done by /api/ensure-storage-bucket
-- so the SUPABASE_SERVICE_ROLE_KEY is never needed at request-time.

-- Only creates the bucket if it does not already exist.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'proposition-images',
  'proposition-images',
  true,
  5242880, -- 5 MB
  ARRAY['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

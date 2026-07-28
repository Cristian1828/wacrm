-- ============================================================
-- 037_quick_reply_image.sql
--
-- Adds an 'image' kind to quick_replies: a saved snippet that
-- inserts an image (with an optional caption in content_text)
-- into the composer, same as picking a fresh upload.
-- ============================================================

ALTER TABLE quick_replies
  ADD COLUMN IF NOT EXISTS media_url TEXT;

ALTER TABLE quick_replies
  DROP CONSTRAINT IF EXISTS quick_replies_kind_check;

ALTER TABLE quick_replies
  ADD CONSTRAINT quick_replies_kind_check
    CHECK (kind IN ('text', 'interactive', 'image'));

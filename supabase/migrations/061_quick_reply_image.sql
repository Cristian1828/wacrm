-- ============================================================
-- 061_quick_reply_image.sql
--
-- Adds an 'image' kind to quick_replies: a saved snippet that
-- inserts an image (with an optional caption in content_text)
-- into the composer, same as picking a fresh upload.
--
-- Originally shipped as 037_quick_reply_image.sql in this fork; it was
-- renumbered when upstream took 037 for a different migration. Every
-- statement is idempotent, so re-running it on a database that already
-- has the original is safe.
-- ============================================================

ALTER TABLE quick_replies
  ADD COLUMN IF NOT EXISTS media_url TEXT;

ALTER TABLE quick_replies
  DROP CONSTRAINT IF EXISTS quick_replies_kind_check;

ALTER TABLE quick_replies
  ADD CONSTRAINT quick_replies_kind_check
    CHECK (kind IN ('text', 'interactive', 'image'));

-- 048 only allows 'text' and 'interactive' rows; widen it so an image
-- quick reply (media_url required, caption optional) can be saved.
ALTER TABLE quick_replies
  DROP CONSTRAINT IF EXISTS quick_replies_content_matches_kind;

ALTER TABLE quick_replies
  ADD CONSTRAINT quick_replies_content_matches_kind CHECK (
    (kind = 'text' AND content_text IS NOT NULL AND btrim(content_text) <> '')
    OR (kind = 'interactive' AND interactive_payload IS NOT NULL)
    OR (kind = 'image' AND media_url IS NOT NULL AND btrim(media_url) <> '')
  ) NOT VALID;

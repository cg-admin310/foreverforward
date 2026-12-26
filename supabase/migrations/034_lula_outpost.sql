-- ============================================================================
-- 034: Lula grows up
--   - lula_tutors gets a real landing page: photo, banner, bio, credentials,
--     and the hours they teach
--   - lula_videos: videos educators upload. Kids can't upload anything. Nothing
--     plays for anyone until Forever Forward approves it
--   - lula_follows, lula_cheers: what a signed-in player follows and cheers
--   - lula_games: games kids build in the Lula game maker. A game is a small
--     set of numbers and words, never code, pictures or video. Staff play and
--     approve each one before it reaches the arcade
--   - lula_reports: when a player says someone made them uncomfortable
--   - storage bucket "lula-media" (private; the app hands out short-lived links)
-- Additive and re-runnable. Apply AFTER 033, by pasting into the Supabase SQL
-- editor.
-- ============================================================================

ALTER TABLE lula_tutors ADD COLUMN IF NOT EXISTS photo_path TEXT;
ALTER TABLE lula_tutors ADD COLUMN IF NOT EXISTS bio TEXT NOT NULL DEFAULT '';
ALTER TABLE lula_tutors ADD COLUMN IF NOT EXISTS credentials TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE lula_tutors ADD COLUMN IF NOT EXISTS color2 TEXT NOT NULL DEFAULT '#0F1E45' CHECK (color2 ~ '^#[0-9A-Fa-f]{6}$');
ALTER TABLE lula_tutors ADD COLUMN IF NOT EXISTS pattern TEXT NOT NULL DEFAULT 'orbit' CHECK (pattern IN ('orbit', 'waves', 'grid', 'burst'));
-- [{ "day": 0-6, "from": "15:30", "to": "17:00", "kind": "one" | "group" }], Los Angeles time.
ALTER TABLE lula_tutors ADD COLUMN IF NOT EXISTS hours JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS lula_videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id UUID NOT NULL REFERENCES lula_tutors(member_id) ON DELETE CASCADE,
  bucket TEXT NOT NULL CHECK (bucket IN ('math', 'words', 'science', 'talk', 'mind')),
  title TEXT NOT NULL,
  line TEXT NOT NULL DEFAULT '',
  -- What they say in it, typed out, for kids who can't hear it.
  words TEXT NOT NULL DEFAULT '',
  -- The video that opens their page.
  is_intro BOOLEAN NOT NULL DEFAULT false,
  path TEXT NOT NULL,
  poster_path TEXT,
  seconds INTEGER NOT NULL DEFAULT 0 CHECK (seconds >= 0 AND seconds <= 3600),
  status TEXT NOT NULL DEFAULT 'uploading' CHECK (status IN ('uploading', 'review', 'approved', 'removed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_lula_videos ON lula_videos(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_lula_videos_tutor ON lula_videos(tutor_id);

CREATE TABLE IF NOT EXISTS lula_follows (
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  tutor_id UUID NOT NULL REFERENCES lula_tutors(member_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (member_id, tutor_id)
);
CREATE INDEX IF NOT EXISTS idx_lula_follows_tutor ON lula_follows(tutor_id);
CREATE TABLE IF NOT EXISTS lula_cheers (
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  video_id UUID NOT NULL REFERENCES lula_videos(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (member_id, video_id)
);
CREATE INDEX IF NOT EXISTS idx_lula_cheers_video ON lula_cheers(video_id);

CREATE TABLE IF NOT EXISTS lula_games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 2 AND 40),
  how TEXT NOT NULL DEFAULT '' CHECK (char_length(how) <= 140),
  -- The player name they picked from the lists. Never a real name.
  credit TEXT NOT NULL,
  data JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'review' CHECK (status IN ('review', 'approved', 'changes', 'removed')),
  -- What staff said when they sent it back.
  note TEXT,
  plays INTEGER NOT NULL DEFAULT 0,
  reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_lula_games ON lula_games(status, reviewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_lula_games_member ON lula_games(member_id);

CREATE TABLE IF NOT EXISTS lula_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code TEXT NOT NULL,
  reporter_id UUID REFERENCES members(id) ON DELETE SET NULL,
  -- Who was in the room, so staff can follow up after the room closes.
  members JSONB NOT NULL DEFAULT '[]'::jsonb,
  about TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('mean', 'private', 'unsafe', 'other')),
  handled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['lula_videos', 'lula_follows', 'lula_cheers', 'lula_games', 'lula_reports'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
  END LOOP;
  DROP TRIGGER IF EXISTS set_updated_at_lula_games ON lula_games;
  CREATE TRIGGER set_updated_at_lula_games BEFORE UPDATE ON lula_games FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
END $$;

CREATE OR REPLACE FUNCTION lula_game_played(p_id UUID)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE lula_games SET plays = plays + 1 WHERE id = p_id AND status = 'approved';
$$;
REVOKE ALL ON FUNCTION lula_game_played(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION lula_game_played(UUID) TO service_role;

-- 50 MB is the most the free Supabase plan takes per file.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('lula-media', 'lula-media', false, 52428800, ARRAY['video/mp4', 'video/webm', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

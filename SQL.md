-- =========================
-- EXTENSIONS
-- =========================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- =========================
-- ROOMS
-- =========================
CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  host_id TEXT NOT NULL,
  game_mode TEXT,
  drinking_mode TEXT,
  is_game_started BOOLEAN DEFAULT FALSE,
  current_question_index INTEGER DEFAULT 0,
  created_at BIGINT NOT NULL,
  max_players INTEGER DEFAULT 30
);

CREATE INDEX idx_rooms_code ON rooms(code);
CREATE INDEX idx_rooms_created_at ON rooms(created_at);

ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read rooms" ON rooms
  FOR SELECT USING (true);

CREATE POLICY "public insert rooms" ON rooms
  FOR INSERT WITH CHECK (true);

CREATE POLICY "public update rooms" ON rooms
  FOR UPDATE USING (true);

CREATE POLICY "public delete rooms" ON rooms
  FOR DELETE USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE rooms;

-- =========================
-- ROOM PLAYERS
-- =========================
CREATE TABLE room_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
  player_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  color_index INTEGER DEFAULT 0,
  is_host BOOLEAN DEFAULT FALSE,
  joined_at BIGINT NOT NULL,
  UNIQUE(room_id, player_id)
);

CREATE INDEX idx_room_players_room_id ON room_players(room_id);
CREATE INDEX idx_room_players_player_id ON room_players(player_id);

ALTER TABLE room_players ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read room_players" ON room_players
  FOR SELECT USING (true);

CREATE POLICY "public insert room_players" ON room_players
  FOR INSERT WITH CHECK (true);

CREATE POLICY "public update room_players" ON room_players
  FOR UPDATE USING (true);

CREATE POLICY "public delete room_players" ON room_players
  FOR DELETE USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE room_players;

-- =========================
-- CUSTOM QUESTIONS
-- =========================
CREATE TABLE custom_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE NOT NULL,
  question_text TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at BIGINT NOT NULL
);

CREATE INDEX idx_custom_questions_room_id ON custom_questions(room_id);

ALTER TABLE custom_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read custom_questions" ON custom_questions
  FOR SELECT USING (true);

CREATE POLICY "public insert custom_questions" ON custom_questions
  FOR INSERT WITH CHECK (true);

CREATE POLICY "public update custom_questions" ON custom_questions
  FOR UPDATE USING (true);

CREATE POLICY "public delete custom_questions" ON custom_questions
  FOR DELETE USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE custom_questions;

-- =========================
-- CLEANUP FUNCTION
-- =========================
CREATE OR REPLACE FUNCTION cleanup_old_game_data()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  cutoff_time BIGINT;
BEGIN
  -- 3 timer tilbake i tid (millisekunder)
  cutoff_time :=
    (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT
    - (3 * 60 * 60 * 1000);

  -- Slett gamle rom (cascade tar players + questions)
  DELETE FROM rooms
  WHERE created_at < cutoff_time;
END;
$$;


-- =========================
-- trigger-funksjon + trigger
-- =========================
CREATE OR REPLACE FUNCTION cleanup_on_room_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM cleanup_old_game_data();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_cleanup_on_room_insert
AFTER INSERT ON rooms
FOR EACH STATEMENT
EXECUTE FUNCTION cleanup_on_room_insert();

-- =========================
-- AUTOMATIC CLEANUP (CRON) ikke sikkert det brukes
-- =========================
SELECT cron.schedule(
  'cleanup-old-game-rooms',
  '*/30 * * * *',
  $$SELECT cleanup_old_game_data();$$
);

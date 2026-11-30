-- OPTIONAL hardening for the Supabase project used by the OLD Expo app.
--
-- The old app (expo/) created tables whose Row Level Security policies allow
-- ANYONE with the public anon key to read, change and delete every room,
-- player and custom question ("USING (true)"). The new web app does not use
-- these tables at all — online rooms run purely on Realtime broadcast — so
-- once you stop using the old Expo app you can safely run this script in the
-- Supabase SQL editor.
--
-- WARNING: after running this, the old Expo app's online rooms stop working.

DROP POLICY IF EXISTS "public read rooms" ON rooms;
DROP POLICY IF EXISTS "public insert rooms" ON rooms;
DROP POLICY IF EXISTS "public update rooms" ON rooms;
DROP POLICY IF EXISTS "public delete rooms" ON rooms;

DROP POLICY IF EXISTS "public read room_players" ON room_players;
DROP POLICY IF EXISTS "public insert room_players" ON room_players;
DROP POLICY IF EXISTS "public update room_players" ON room_players;
DROP POLICY IF EXISTS "public delete room_players" ON room_players;

DROP POLICY IF EXISTS "public read custom_questions" ON custom_questions;
DROP POLICY IF EXISTS "public insert custom_questions" ON custom_questions;
DROP POLICY IF EXISTS "public update custom_questions" ON custom_questions;
DROP POLICY IF EXISTS "public delete custom_questions" ON custom_questions;

-- With RLS enabled and no policies, the anon key can no longer touch these
-- tables. To remove them completely instead:
-- DROP TABLE IF EXISTS custom_questions, room_players, rooms CASCADE;

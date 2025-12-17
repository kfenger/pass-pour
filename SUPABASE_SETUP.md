# Supabase Database Setup

To enable realtime synchronization between players, you need to set up the following tables in your Supabase database.

## Setup Instructions

1. Go to your Supabase project: https://cuzoomohtgxskfzuimot.supabase.co
2. Navigate to the SQL Editor
3. **IMPORTANT**: Run each SQL block separately in the order shown below

### Step 1: Clean up existing tables (if any)

```sql
-- Drop existing tables and policies
DROP TABLE IF EXISTS room_players CASCADE;
DROP TABLE IF EXISTS rooms CASCADE;
```

### Step 2: Create tables

```sql
-- Create rooms table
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

-- Create room_players table
CREATE TABLE room_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE NOT NULL,
  player_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  color_index INTEGER DEFAULT 0,
  is_host BOOLEAN DEFAULT FALSE,
  joined_at BIGINT NOT NULL,
  UNIQUE(room_id, player_id)
);

-- Create custom_questions table
CREATE TABLE custom_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE NOT NULL,
  question_text TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at BIGINT NOT NULL
);
```

### Step 3: Create indexes

```sql
-- Create indexes for better performance
CREATE INDEX idx_rooms_code ON rooms(code);
CREATE INDEX idx_room_players_room_id ON room_players(room_id);
CREATE INDEX idx_room_players_player_id ON room_players(player_id);
CREATE INDEX idx_custom_questions_room_id ON custom_questions(room_id);
```

### Step 4: Enable Row Level Security

```sql
-- Enable Row Level Security (RLS)
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_questions ENABLE ROW LEVEL SECURITY;
```

### Step 5: Create RLS Policies for rooms table

```sql
-- Policies for rooms table
CREATE POLICY "Allow public read access to rooms" ON rooms
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert to rooms" ON rooms
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update to rooms" ON rooms
  FOR UPDATE USING (true);

CREATE POLICY "Allow public delete to rooms" ON rooms
  FOR DELETE USING (true);
```

### Step 6: Create RLS Policies for room_players table

```sql
-- Policies for room_players table
CREATE POLICY "Allow public read access to room_players" ON room_players
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert to room_players" ON room_players
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update to room_players" ON room_players
  FOR UPDATE USING (true);

CREATE POLICY "Allow public delete to room_players" ON room_players
  FOR DELETE USING (true);
```

### Step 6b: Create RLS Policies for custom_questions table

```sql
-- Policies for custom_questions table
CREATE POLICY "Allow public read access to custom_questions" ON custom_questions
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert to custom_questions" ON custom_questions
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update to custom_questions" ON custom_questions
  FOR UPDATE USING (true);

CREATE POLICY "Allow public delete to custom_questions" ON custom_questions
  FOR DELETE USING (true);
```

### Step 7: Enable Realtime

```sql
-- Enable Realtime for all tables
ALTER PUBLICATION supabase_realtime ADD TABLE rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE room_players;
ALTER PUBLICATION supabase_realtime ADD TABLE custom_questions;
```

### Step 8: Verify Setup

Run this query to verify everything is set up correctly:

```sql
-- Check tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('rooms', 'room_players', 'custom_questions');

-- Check RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('rooms', 'room_players', 'custom_questions');

-- Check policies exist (should return 12 rows: 4 for each table)
SELECT schemaname, tablename, policyname 
FROM pg_policies 
WHERE tablename IN ('rooms', 'room_players', 'custom_questions')
ORDER BY tablename, policyname;
```

## Troubleshooting

### If data is not being stored:

1. **Check RLS Policies**: Make sure all policies are created correctly
   - Go to Authentication → Policies in Supabase dashboard
   - Verify that both tables have 4 policies each (SELECT, INSERT, UPDATE, DELETE)
   - Each policy should have `USING (true)` or `WITH CHECK (true)`

2. **Check API Key**: Ensure you're using the correct `anon` key in `lib/supabase.ts`
   - Go to Project Settings → API in Supabase dashboard
   - Copy the `anon public` key (not the service_role key)

3. **Test Database Connection**: In Supabase SQL Editor, run:
   ```sql
   -- Try inserting a test room
   INSERT INTO rooms (code, host_id, created_at) 
   VALUES ('TEST01', 'test-host', 1234567890) 
   RETURNING *;
   
   -- Copy the id from above and use it in the next query
   -- Try inserting a test player (replace 'YOUR-ROOM-ID' with actual UUID from above)
   INSERT INTO room_players (room_id, player_id, player_name, joined_at) 
   VALUES ('YOUR-ROOM-ID', 'test-player', 'Test Player', 1234567890) 
   RETURNING *;
   
   -- Clean up test data
   DELETE FROM rooms WHERE code = 'TEST01';
   ```

4. **Check Console Logs**: 
   - Open browser console (F12)
   - Create a room and look for logs starting with `=== CREATE ROOM START ===`
   - Join a room and look for logs starting with `=== JOIN ROOM START ===`
   - Look for any error messages and check what they say

5. **Verify Realtime is working**:
   ```sql
   -- Check if tables are in realtime publication
   SELECT tablename 
   FROM pg_publication_tables 
   WHERE pubname = 'supabase_realtime';
   ```
   Should return both `rooms` and `room_players`.

### Common Issues:

**Issue**: "Could not find the table in the schema cache"
- **Solution**: Make sure tables are created and RLS is enabled

**Issue**: Players not being stored (only hosts work)
- **Solution**: Check that room_players table has all 4 RLS policies
- **Solution**: Verify that the foreign key constraint on room_id is correct

**Issue**: Room not found when joining
- **Solution**: Make sure the room was created successfully (check console logs)
- **Solution**: Verify code is correct (codes are case-sensitive)

**Issue**: "new row violates row-level security policy"
- **Solution**: Check that INSERT policy exists with `WITH CHECK (true)`

## What Changed

### 1. Player Limits
- **Before**: Minimum 2 players required to start
- **After**: Host can start with 1-30 players (solo play enabled)

### 2. Real-time Synchronization
- **Before**: No database, only local state (players couldn't see each other)
- **After**: Supabase realtime syncs all players instantly

### 3. Room Management
- Rooms stored in database with unique codes
- Players automatically sync when joining
- Host controls persist across disconnects

## Testing

1. Create a room and note the code
2. Check console logs for `=== CREATE ROOM SUCCESS ===`
3. Check Supabase Table Editor to see if room and player were created
4. Join from another device/browser using the code
5. Check console logs for `=== JOIN ROOM SUCCESS ===`
6. Both players should see each other in the lobby in real-time
7. Host can start game with just 1 player or wait for up to 30 players

## Notes

- The app uses anonymous access (no user accounts)
- Rooms persist in the database until manually cleaned up
- Consider adding a cleanup job to delete old rooms after 24 hours
- All console logs use `===` markers for easy filtering

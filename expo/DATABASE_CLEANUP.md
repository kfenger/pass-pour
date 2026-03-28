# Database Auto-Cleanup Setup

This document explains how to set up automatic deletion of old game data (rooms, players, and questions) after 3 hours.

## SQL Function for Cleanup

Run this SQL in your Supabase SQL Editor to create the cleanup function:

```sql
-- Create function to clean up old game data (older than 3 hours)
CREATE OR REPLACE FUNCTION cleanup_old_game_data()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  deleted_rooms INTEGER;
  deleted_players INTEGER;
  deleted_questions INTEGER;
  cutoff_time BIGINT;
BEGIN
  -- Calculate cutoff time (3 hours ago in milliseconds)
  cutoff_time := EXTRACT(EPOCH FROM NOW())::BIGINT * 1000 - (3 * 60 * 60 * 1000);
  
  -- Delete old custom questions first (foreign key constraint)
  DELETE FROM custom_questions
  WHERE room_id IN (
    SELECT id FROM rooms WHERE created_at < cutoff_time
  );
  GET DIAGNOSTICS deleted_questions = ROW_COUNT;
  
  -- Delete old room players (foreign key constraint)
  DELETE FROM room_players
  WHERE room_id IN (
    SELECT id FROM rooms WHERE created_at < cutoff_time
  );
  GET DIAGNOSTICS deleted_players = ROW_COUNT;
  
  -- Delete old rooms
  DELETE FROM rooms
  WHERE created_at < cutoff_time;
  GET DIAGNOSTICS deleted_rooms = ROW_COUNT;
  
  -- Log the cleanup results
  RAISE NOTICE 'Cleanup completed: % rooms, % players, % questions deleted', 
    deleted_rooms, deleted_players, deleted_questions;
END;
$$;
```

## Manual Execution

You can manually run the cleanup function at any time:

```sql
SELECT cleanup_old_game_data();
```

## Automatic Execution Options

### Option 1: Supabase Database Webhooks (Recommended for Free Tier)

1. Create a Supabase Edge Function to call the cleanup function
2. Use Supabase's cron functionality to schedule it

Create an Edge Function (`supabase/functions/cleanup/index.ts`):

```typescript
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async (req) => {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabase = createClient(supabaseUrl, supabaseKey)
    
    const { error } = await supabase.rpc('cleanup_old_game_data')
    
    if (error) throw error
    
    return new Response(
      JSON.stringify({ success: true, message: 'Cleanup completed' }),
      { headers: { 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})
```

Then schedule it in Supabase Dashboard:
- Go to Edge Functions
- Deploy the function
- Set up a cron trigger to run every hour: `0 * * * *`

### Option 2: pg_cron Extension (Pro Plan and Above)

If you have a Supabase Pro plan or higher, you can use pg_cron:

```sql
-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule cleanup to run every hour
SELECT cron.schedule(
  'cleanup-old-game-data',
  '0 * * * *',  -- Run every hour at minute 0
  'SELECT cleanup_old_game_data();'
);
```

To view scheduled jobs:
```sql
SELECT * FROM cron.job;
```

To unschedule if needed:
```sql
SELECT cron.unschedule('cleanup-old-game-data');
```

### Option 3: External Cron Service

You can also use an external service like:
- Render Cron Jobs
- GitHub Actions with scheduled workflows
- Vercel Cron Jobs
- EasyCron

These services can make HTTP requests to your Edge Function endpoint hourly.

## Recommended Approach

For your use case (temporary game rooms):

1. **Create the cleanup function** (SQL above) ✅
2. **Set up hourly execution** using one of the options above
3. **Monitor the cleanup** by checking your database size regularly

## Testing the Cleanup

To test the cleanup works correctly:

```sql
-- 1. Check current data
SELECT COUNT(*) FROM rooms;
SELECT COUNT(*) FROM room_players;
SELECT COUNT(*) FROM custom_questions;

-- 2. Create test data with old timestamp (4 hours ago)
INSERT INTO rooms (code, host_id, created_at, max_players)
VALUES ('TEST01', 'test-host', EXTRACT(EPOCH FROM NOW() - INTERVAL '4 hours')::BIGINT * 1000, 30);

-- 3. Run cleanup
SELECT cleanup_old_game_data();

-- 4. Verify old data was deleted
SELECT COUNT(*) FROM rooms WHERE code = 'TEST01';  -- Should return 0
```

## Important Notes

- The cleanup runs every hour but only deletes data older than 3 hours
- Players will lose access to old rooms automatically
- Custom questions are deleted along with their rooms
- The function uses `SECURITY DEFINER` to run with elevated privileges
- All deletions happen in a transaction (all or nothing)

## Monitoring

You can monitor the cleanup by checking:

```sql
-- View rooms by age
SELECT 
  code,
  created_at,
  ROUND((EXTRACT(EPOCH FROM NOW())::BIGINT * 1000 - created_at) / (1000 * 60 * 60), 2) as age_hours
FROM rooms
ORDER BY created_at DESC;
```

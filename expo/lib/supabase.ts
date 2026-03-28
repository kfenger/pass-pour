import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://cuzoomohtgxskfzuimot.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN1em9vbW9odGd4c2tmenVpbW90Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5Nzk0NzgsImV4cCI6MjA4MTU1NTQ3OH0.ukblP_fy7uCj5k3gBaxLoPqGXIOnCR17mrRWcp3zTfs';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

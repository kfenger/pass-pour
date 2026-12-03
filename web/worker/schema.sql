-- Vorstid owner dashboard: anonymous visit statistics (Cloudflare D1, EU).
-- No IP addresses are stored. Rows are deleted after 90 days (events after 30).

-- one row per browser tab visit (random id, not kept when the tab closes)
CREATE TABLE IF NOT EXISTS sessions (
  sid TEXT PRIMARY KEY,
  first_ts INTEGER NOT NULL,
  last_ts INTEGER NOT NULL,
  hits INTEGER NOT NULL DEFAULT 1,
  fast INTEGER NOT NULL DEFAULT 0,
  country TEXT, region TEXT, city TEXT, as_org TEXT,
  device TEXT, os TEXT, browser TEXT,
  pwa INTEGER, lang TEXT, tz TEXT, screen_size TEXT, app_version TEXT,
  screen TEXT, game TEXT, mode TEXT, online INTEGER,
  flags TEXT
);
CREATE INDEX IF NOT EXISTS idx_sessions_last ON sessions(last_ts);
CREATE INDEX IF NOT EXISTS idx_sessions_first ON sessions(first_ts);

-- each time someone starts a game
CREATE TABLE IF NOT EXISTS game_starts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  game TEXT NOT NULL, mode TEXT, online INTEGER, country TEXT
);
CREATE INDEX IF NOT EXISTS idx_game_starts_ts ON game_starts(ts);

-- unusual activity: automated clients, floods, wrong origins, admin logins
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  kind TEXT NOT NULL,
  detail TEXT,
  country TEXT, city TEXT, as_org TEXT, device TEXT, os TEXT, browser TEXT
);
CREATE INDEX IF NOT EXISTS idx_events_ts ON events(ts);

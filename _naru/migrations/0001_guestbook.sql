CREATE TABLE guestbook (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  message TEXT NOT NULL,
  secret INTEGER NOT NULL DEFAULT 0,
  password TEXT,
  reply TEXT,
  created_at INTEGER NOT NULL
);

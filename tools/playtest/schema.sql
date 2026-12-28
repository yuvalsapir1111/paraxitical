-- the list of the films; their picture is in the bucket, in pieces
CREATE TABLE IF NOT EXISTS films (
  id TEXT PRIMARY KEY,
  began INTEGER NOT NULL,             -- when it began, ms
  name TEXT NOT NULL,                 -- what the player wrote
  secs INTEGER,                       -- how long it is; empty = it broke off
  pieces INTEGER NOT NULL DEFAULT 0,
  bytes INTEGER NOT NULL DEFAULT 0
);

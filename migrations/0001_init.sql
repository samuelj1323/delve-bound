-- Delve Bound — initial D1 stub. Extend with quests, transcripts, dice, etc.

CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

INSERT INTO meta (key, value)
VALUES ('schema_version', '0001_init')
ON CONFLICT(key) DO NOTHING;

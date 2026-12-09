-- British Woodwind Music Competition: jury database (Cloudflare D1)
-- Marks are stored in tenths: 87 means 8.7 out of 10.
CREATE TABLE IF NOT EXISTS jurors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  label TEXT NOT NULL,
  instrument TEXT NOT NULL,
  code_hash TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  instrument TEXT NOT NULL,
  age_group TEXT NOT NULL,
  programme TEXT NOT NULL DEFAULT '',
  video_url TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS scores (
  juror_id INTEGER NOT NULL,
  entry_id INTEGER NOT NULL,
  sound INTEGER,
  technique INTEGER,
  musicianship INTEGER,
  artistry INTEGER,
  comment TEXT NOT NULL DEFAULT '',
  submitted INTEGER NOT NULL DEFAULT 0,
  recused INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (juror_id, entry_id)
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS attempts (
  ip TEXT PRIMARY KEY,
  n INTEGER NOT NULL,
  t INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entry_id INTEGER UNIQUE,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  dob TEXT NOT NULL,
  country TEXT NOT NULL,
  email TEXT NOT NULL,
  parent_name TEXT NOT NULL DEFAULT '',
  teacher TEXT NOT NULL DEFAULT '',
  instrument TEXT NOT NULL,
  age_group TEXT NOT NULL,
  fee TEXT NOT NULL,
  waiver_reason TEXT NOT NULL DEFAULT '',
  waiver_status TEXT NOT NULL DEFAULT '',
  waiver_note TEXT NOT NULL DEFAULT '',
  paid INTEGER NOT NULL DEFAULT 0,
  test INTEGER NOT NULL DEFAULT 0,
  token TEXT NOT NULL DEFAULT '',
  publish_ok INTEGER NOT NULL DEFAULT 0,
  age_checked INTEGER NOT NULL DEFAULT 0,
  results_sent TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS proofs (application_id INTEGER PRIMARY KEY, mime TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', data BLOB NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS subscribers (email TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS email_log (id INTEGER PRIMARY KEY AUTOINCREMENT, to_addr TEXT NOT NULL, subject TEXT NOT NULL, kind TEXT NOT NULL DEFAULT '', ref TEXT NOT NULL DEFAULT '', status TEXT NOT NULL, error TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS admins (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, pass_hash TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')));

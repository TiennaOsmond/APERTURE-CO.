-- Aperture & Co. site content, photos, enquiries and the owner login.

-- Every editable piece of page copy, keyed like "home.hero_title".
CREATE TABLE content (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE photos (
  id TEXT PRIMARY KEY,
  key_full TEXT NOT NULL,      -- R2 key, ~2400 px long edge
  key_md TEXT NOT NULL,        -- R2 key, ~1200 px
  key_thumb TEXT NOT NULL,     -- R2 key, ~480 px
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  alt TEXT NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  focal_x INTEGER NOT NULL DEFAULT 50,
  focal_y INTEGER NOT NULL DEFAULT 50,
  in_gallery INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX photos_gallery ON photos (in_gallery, sort);

CREATE TABLE packages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL,            -- whole dollars
  coverage TEXT NOT NULL DEFAULT '', -- "3 hours of coverage"
  summary TEXT NOT NULL DEFAULT '',  -- home card: "500 print limit"
  features TEXT NOT NULL DEFAULT '', -- one per line
  badge TEXT NOT NULL DEFAULT '',    -- e.g. "Most popular"; non-empty = featured
  visible INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE addons (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price INTEGER NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  visible INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE faqs (
  id TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL DEFAULT '',   -- empty = hidden on the site
  on_home INTEGER NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE enquiries (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  event_type TEXT NOT NULL,
  event_date TEXT NOT NULL,
  venue TEXT NOT NULL,
  guests TEXT NOT NULL DEFAULT '',
  package TEXT NOT NULL DEFAULT '',
  addons TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new', -- new | replied | archived
  ip_hash TEXT NOT NULL DEFAULT ''
);
CREATE INDEX enquiries_recent ON enquiries (created_at DESC);
CREATE INDEX enquiries_ip ON enquiries (ip_hash, created_at);

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE login_attempts (
  ip_hash TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX login_attempts_ip ON login_attempts (ip_hash, at);

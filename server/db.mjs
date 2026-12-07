/**
 * The database: SQLite through node:sqlite (built into Node 22.5+, no native build). One file, WAL mode, foreign keys on.
 * Accounts (couples, vendors, admins), sessions, vendor profiles, enquiries and vendor calendar blocks live here.
 */
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PLACES } from "../src/planner/places.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
export const DB_PATH = process.env.LAGAN_DB || path.join(here, "data", "lagan.db");
if (DB_PATH !== ":memory:") mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  pass TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('client','vendor','admin')),
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  wedding_date TEXT NOT NULL DEFAULT '',
  tone INTEGER NOT NULL DEFAULT 0,
  prefs TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  last_login_at TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  ip TEXT NOT NULL DEFAULT '',
  ua TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS vendor_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  business_name TEXT NOT NULL,
  company_type TEXT NOT NULL DEFAULT 'individual',
  category TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  description_ne TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  price_from INTEGER NOT NULL DEFAULT 0,
  price_to INTEGER NOT NULL DEFAULT 0,
  price_type TEXT NOT NULL DEFAULT 'from',
  services TEXT NOT NULL DEFAULT '[]',
  languages TEXT NOT NULL DEFAULT '["Nepali","English"]',
  packages TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','rejected')),
  tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free','verified','featured')),
  review_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vendor_slug TEXT NOT NULL,
  vendor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  client_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  event_date TEXT NOT NULL DEFAULT '',
  guests INTEGER NOT NULL DEFAULT 0,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','replied','booked','closed')),
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS enquiries_vendor ON enquiries(vendor_user_id);
CREATE INDEX IF NOT EXISTS enquiries_client ON enquiries(client_user_id);
CREATE TABLE IF NOT EXISTS blocks (
  vendor_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('booked','blocked')),
  note TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (vendor_user_id, date)
);
`);

// the host's own invitation (chosen template and wedding details), kept per account
try {
  db.exec("ALTER TABLE users ADD COLUMN invitation TEXT NOT NULL DEFAULT ''");
} catch {
  /* the column already exists */
}
try {
  db.exec("ALTER TABLE users ADD COLUMN invitation_updated_at TEXT NOT NULL DEFAULT ''");
} catch {
  /* the column already exists */
}

export const now = () => new Date().toISOString();

/** run several statements as one transaction */
export function tx(fn) {
  db.exec("BEGIN");
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

/** the categories and cities a vendor may pick (category slugs as in src/data/seed.ts, cities from the planner's list) */
export const CATEGORIES = ["venues", "photographers", "caterers", "decorators", "makeup-artists", "mehendi-artists", "bands", "officiants", "planners"];
export const CITIES = Object.fromEntries(PLACES.map((p) => [p.slug, [p.lat, p.lng]]));

/**
 * The Lagan API: accounts, sessions and the three roles' data, over plain node:http and SQLite (no framework, no extra dependencies).
 *
 *   node server/index.mjs           the API on :8787 (Vite proxies /api to it in development)
 *   NODE_ENV=production node ...    also serves ./dist, marks cookies Secure, switches the demo accounts off unless LAGAN_DEMO=1,
 *                                   and refuses admin sign-up unless LAGAN_ADMIN_CODE is set
 *
 * Passwords are scrypt-hashed with a per-user salt; a session is a random 256-bit token kept only as a SHA-256 hash, sent in an HttpOnly,
 * SameSite=Lax cookie. Mutations must be JSON and, when the browser sends an Origin, from this host. Sign-in, sign-up and public enquiries
 * are rate limited. Every route checks the role it needs.
 */
import http from "node:http";
import crypto from "node:crypto";
import { promisify } from "node:util";
import { createReadStream, existsSync, readdirSync, readFile, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import { CATEGORIES, CITIES, DB_PATH, db, now, tx } from "./db.mjs";
import * as seo from "./seo.mjs";
import { heldPackages, registerPlanner, seedDemoWedding, venueAttributes, venueProfile } from "./planner.mjs";
import { cleanTerms, scaleTerms } from "../src/planner/packages.ts";
import { nepalTodayIso } from "../src/planner/generate.ts";
import { registerAssistant } from "./ai.mjs";
import { registerDocuments } from "./documents.mjs";
import { registerMarketplace } from "./marketplace.mjs";
import { registerQuotes } from "./quotes.mjs";

const scrypt = promisify(crypto.scrypt);
const here = path.dirname(fileURLToPath(import.meta.url));
const PROD = process.env.NODE_ENV === "production";
const PORT = Number(process.env.PORT || 8787);
const DEMO_ON = PROD ? process.env.LAGAN_DEMO === "1" : process.env.LAGAN_DEMO !== "0";
const ADMIN_CODE = process.env.LAGAN_ADMIN_CODE || (PROD ? "" : "lagan-admin-dev");
const DEMO_PASSWORD = "demo-lagan-2026";
const SESSION_DAYS = 14;
const COOKIE = "lagan_session";

/* ---------- small helpers ---------- */

class HttpError extends Error {
  constructor(status, code, message) {
    super(message ?? code);
    this.status = status;
    this.code = code;
  }
}
const bad = (code, message) => new HttpError(400, code, message);
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const str = (v, max, min = 0) => {
  const s = typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
  if (s.length > max) throw bad("too_long", `Keep it under ${max} characters.`);
  if (s.length < min) throw bad("required", "A required field is empty.");
  return s;
};
const long = (v, max) => {
  const s = typeof v === "string" ? v.trim() : "";
  if (s.length > max) throw bad("too_long", `Keep it under ${max} characters.`);
  return s;
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[\d\s-]{7,16}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const email = (v) => {
  const s = str(v, 120, 3).toLowerCase();
  if (!EMAIL.test(s)) throw bad("invalid_email", "That email address does not look right.");
  return s;
};
const phone = (v, required = false) => {
  const s = str(v, 20, required ? 1 : 0);
  if (s && !PHONE.test(s)) throw bad("invalid_phone", "That phone number does not look right.");
  return s;
};
const password = (v) => {
  if (typeof v !== "string" || v.length < 8) throw bad("weak_password", "Use at least 8 characters.");
  if (v.length > 128) throw bad("weak_password", "That password is too long.");
  return v;
};
const slugify = (s) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "vendor";

async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt.toString("base64")}$${key.toString("base64")}`;
}
async function verifyPassword(pw, stored) {
  const [alg, N, r, p, salt, hash] = String(stored).split("$");
  if (alg !== "scrypt") return false;
  const want = Buffer.from(hash, "base64");
  const got = await scrypt(pw, Buffer.from(salt, "base64"), want.length, { N: +N, r: +r, p: +p });
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}

/* in-memory rate limiter: `limit` hits per `windowMs` for a key */
const hits = new Map();
function limit(key, max, windowMs) {
  const t = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < t) {
    hits.set(key, { n: 1, reset: t + windowMs });
    return;
  }
  h.n++;
  if (h.n > max) throw new HttpError(429, "rate_limited", "Too many attempts. Please wait a few minutes and try again.");
}
setInterval(() => {
  const t = Date.now();
  for (const [k, v] of hits) if (v.reset < t) hits.delete(k);
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(now());
}, 10 * 60 * 1000).unref();

/* ---------- users and sessions ---------- */

const PREFS = { notifyReplies: true, notifyTasks: true, notifyProduct: false, showRsvpCount: true, compact: false, language: "en" };
const parse = (s, f) => {
  try {
    return JSON.parse(s);
  } catch {
    return f;
  }
};

function publicUser(u) {
  if (!u) return null;
  const out = {
    id: u.id,
    email: u.email,
    role: u.role,
    name: u.name,
    phone: u.phone,
    city: u.city,
    weddingDate: u.wedding_date,
    tone: u.tone,
    prefs: { ...PREFS, ...parse(u.prefs, {}) },
    status: u.status,
    isDemo: !!u.is_demo,
    since: u.created_at,
  };
  if (u.role === "vendor") {
    const v = db.prepare("SELECT slug, business_name, status, category, city FROM vendor_profiles WHERE user_id = ?").get(u.id);
    if (v) out.vendor = { slug: v.slug, businessName: v.business_name, status: v.status, category: v.category, city: v.city };
  }
  return out;
}

function createSession(res, req, userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  db.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at, ip, ua) VALUES (?,?,?,?,?,?)").run(sha(token), userId, now(), expires.toISOString(), ip(req), String(req.headers["user-agent"] ?? "").slice(0, 200));
  db.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").run(now(), userId);
  res.setHeader("Set-Cookie", `${COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}${PROD ? "; Secure" : ""}`);
}
const clearCookie = (res) => res.setHeader("Set-Cookie", `${COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${PROD ? "; Secure" : ""}`);
// behind a reverse proxy or CDN every request comes from the proxy's address, so rate limits would be shared by all visitors:
// with TRUST_PROXY=1 the client address is the first X-Forwarded-For entry (set it only when a proxy you control sets that header)
const TRUST_PROXY = process.env.TRUST_PROXY === "1";
const ip = (req) => (TRUST_PROXY && String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim()) || String(req.socket?.remoteAddress ?? "");

/* ---------- security headers (every response) ---------- */

const SUPABASE_ORIGIN = (() => {
  try {
    return process.env.VITE_SUPABASE_URL ? new URL(process.env.VITE_SUPABASE_URL).origin : "";
  } catch {
    return "";
  }
})();
const HTTPS_SITE = /^https:/.test(process.env.SITE_URL ?? "");
// built from what the app actually loads: its own files, Google Fonts, OpenStreetMap tiles (MapLibre fetches them),
// Supabase when configured, and Google Analytics, which the app loads only after the visitor consents (and only when configured)
const GA = ["https://www.googletagmanager.com", "https://www.google-analytics.com", "https://*.google-analytics.com", "https://*.analytics.google.com"];
const CSP = [
  "default-src 'self'",
  `script-src 'self' https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", // React and the animation libraries set inline styles
  "font-src 'self' data: https://fonts.gstatic.com",
  `img-src 'self' data: blob: https://tile.openstreetmap.org ${GA.join(" ")}`,
  `connect-src 'self' https://tile.openstreetmap.org ${GA.join(" ")}${SUPABASE_ORIGIN ? ` ${SUPABASE_ORIGIN} ${SUPABASE_ORIGIN.replace(/^https:/, "wss:")}` : ""}`,
  "media-src 'self' data: blob:", // data: is Howler's silent clip that unlocks audio on phones
  "worker-src 'self' blob:",
  "frame-src 'self'",
  "frame-ancestors 'self'", // the template editor previews the site's own pages in a frame
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(PROD && HTTPS_SITE ? ["upgrade-insecure-requests"] : []),
].join("; ");
function securityHeaders(req) {
  const h = {
    "Content-Security-Policy": CSP,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "SAMEORIGIN",
    "Permissions-Policy": "camera=(), microphone=(), payment=(), usb=(), geolocation=(self)", // geolocation: "near me" in search
    "Cross-Origin-Opener-Policy": "same-origin",
  };
  // HSTS only where the site is really served over HTTPS (never on a plain-http local or preview run)
  if (PROD && HTTPS_SITE && (req.headers["x-forwarded-proto"] === "https" || req.socket?.encrypted)) h["Strict-Transport-Security"] = "max-age=15552000";
  return h;
}

function cookieOf(req) {
  const m = new RegExp(`(?:^|; )${COOKIE}=([^;]+)`).exec(req.headers.cookie ?? "");
  return m ? m[1] : null;
}
function sessionUser(req) {
  const token = cookieOf(req);
  if (!token) return null;
  const row = db.prepare("SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?").get(sha(token), now());
  return row && row.status === "active" ? row : null;
}
function need(req, ...roles) {
  const u = sessionUser(req);
  if (!u) throw new HttpError(401, "signed_out", "Please sign in.");
  if (roles.length && !roles.includes(u.role)) throw new HttpError(403, "forbidden", "This page is not for your account type.");
  return u;
}

/* ---------- vendors: the public shape ---------- */

function toVendor(p) {
  const [lat, lng] = CITIES[p.city] ?? CITIES.kathmandu;
  const paisa = (n) => Math.round(n * 100);
  return {
    id: `vp_${p.user_id}`,
    slug: p.slug,
    business_name_en: p.business_name,
    business_name_ne: p.business_name,
    category_slugs: [p.category],
    city_slug: p.city,
    address_en: p.address,
    address_ne: p.address,
    lat,
    lng,
    service_area_city_slugs: [p.city],
    description_en: p.description_en,
    description_ne: p.description_ne || p.description_en,
    faiths_served: ["hindu", "buddhist", "kirat", "christian", "muslim", "neutral"],
    ceremonies_served: [],
    languages: parse(p.languages, []),
    price_from: paisa(p.price_from),
    price_to: paisa(p.price_to || p.price_from),
    price_type: p.price_type,
    attributes: p.category === "venues" ? venueAttributes(p.user_id) : {},
    ...(p.category === "venues" ? { venue_profile: venueProfile(p.user_id) } : {}),
    tier: p.tier,
    verification_status: p.status,
    rating_avg: 0,
    rating_count: 0,
    response_time_hours: 24,
    media_count: 0,
  };
}
function toPackages(p) {
  // a package the administrator is holding for review is not published
  const held = heldPackages(p.user_id);
  return parse(p.packages, []).flatMap((k, i) => {
    if (held.has(k.name)) return [];
    const terms = k.terms ? scaleTerms(k.terms, 100) : null;
    return [{
      id: `vp_${p.user_id}_pk${i}`,
      vendor_id: `vp_${p.user_id}`,
      name_en: k.name,
      name_ne: k.name,
      price: Math.round((Number(k.price) || 0) * 100),
      price_type: terms ? (terms.per === "plate" ? "per_plate" : "fixed") : p.price_type,
      inclusions_en: Array.isArray(k.inclusions) ? k.inclusions : [],
      inclusions_ne: Array.isArray(k.inclusions) ? k.inclusions : [],
      min_guests: terms?.minGuests || null,
      max_guests: null,
      // the deposit is shown only when the vendor states one
      advance_percent: terms?.advancePct ?? null,
      ...(terms ? { terms } : {}),
    }];
  });
}

function ownProfile(userId) {
  const p = db.prepare("SELECT * FROM vendor_profiles WHERE user_id = ?").get(userId);
  if (!p) return null;
  return {
    slug: p.slug,
    businessName: p.business_name,
    companyType: p.company_type,
    category: p.category,
    city: p.city,
    address: p.address,
    descriptionEn: p.description_en,
    descriptionNe: p.description_ne,
    phone: p.phone,
    whatsapp: p.whatsapp,
    website: p.website,
    priceFrom: p.price_from,
    priceTo: p.price_to,
    priceType: p.price_type,
    services: parse(p.services, []),
    languages: parse(p.languages, []),
    packages: parse(p.packages, []),
    status: p.status,
    tier: p.tier,
    reviewNote: p.review_note,
    updatedAt: p.updated_at,
    // packages an administrator has taken down for review, with the reason
    held: db.prepare("SELECT name, note FROM package_holds WHERE user_id = ?").all(p.user_id),
  };
}

const COMPANY = ["individual", "freelance", "vat_company", "pan_company", "partnership"];
const PRICE_TYPES = ["fixed", "from", "per_plate", "per_hour"];

function uniqueSlug(base) {
  let s = slugify(base);
  let i = 2;
  while (db.prepare("SELECT 1 FROM vendor_profiles WHERE slug = ?").get(s)) s = `${slugify(base).slice(0, 42)}-${i++}`;
  return s;
}

/* ---------- body, routing ---------- */

async function readJson(req) {
  if (req.method === "GET" || req.method === "HEAD") return {};
  if (!String(req.headers["content-type"] ?? "").startsWith("application/json")) {
    if (Number(req.headers["content-length"] ?? 0) === 0) return {};
    throw new HttpError(415, "json_only", "Send JSON.");
  }
  // refuse an announced oversize body before reading it, so the client still gets a proper 413 answer
  if (Number(req.headers["content-length"] ?? 0) > 100_000) throw new HttpError(413, "too_large", "That request is too large.");
  let size = 0;
  const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > 100_000) throw new HttpError(413, "too_large", "That request is too large.");
    chunks.push(c);
  }
  if (!size) return {};
  try {
    const v = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    return v && typeof v === "object" ? v : {};
  } catch {
    throw bad("bad_json", "Could not read the request.");
  }
}

/** a file upload: the bytes as sent. Only declared file types, which a cross-site form cannot send */
async function readRaw(req, max) {
  if (!/^(application\/(pdf|octet-stream)|image\/(jpeg|png|webp))\b/.test(String(req.headers["content-type"] ?? ""))) throw new HttpError(415, "file_type", "Only PDF, JPEG, PNG and WEBP files can be sent.");
  const tooLarge = () => new HttpError(413, "too_large", `The file is larger than ${Math.round(max / 1048576)} MB.`);
  if (Number(req.headers["content-length"] ?? 0) > max) throw tooLarge();
  let size = 0;
  const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > max) throw tooLarge();
    chunks.push(c);
  }
  return { bytes: Buffer.concat(chunks) };
}

const routes = [];
const route = (method, pattern, handler, { raw = 0 } = {}) => routes.push({ method, re: new RegExp(`^${pattern.replace(/:(\w+)/g, "(?<$1>[^/]+)")}$`), handler, raw });

const send = (res, status, body) => sendBody(res.req, res, status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, Buffer.from(JSON.stringify(body)));

/* ===================== auth ===================== */

route("GET", "/api/health", async (_req, res) => send(res, 200, { ok: true, demo: DEMO_ON, adminSignup: Boolean(ADMIN_CODE), db: DB_PATH === ":memory:" ? "memory" : "file" }));

route("GET", "/api/auth/me", async (req, res) => send(res, 200, { user: publicUser(sessionUser(req)) }));

route("POST", "/api/auth/signup", async (req, res, body) => {
  limit(`signup|${ip(req)}`, 10, 3600_000);
  const role = body.role;
  if (!["client", "vendor", "admin"].includes(role)) throw bad("invalid_role", "Choose how you will use Lagan.");
  const mail = email(body.email);
  const pw = password(body.password);
  const name = str(body.name, 80, 2);
  if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(mail)) throw new HttpError(409, "email_taken", "An account with this email already exists. Try signing in.");
  if (role === "admin") {
    if (!ADMIN_CODE) throw new HttpError(403, "admin_disabled", "Admin sign-up is switched off on this server.");
    const given = typeof body.adminCode === "string" ? body.adminCode : "";
    const a = Buffer.from(given);
    const b = Buffer.from(ADMIN_CODE);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new HttpError(403, "bad_admin_code", "That admin invitation code is not right.");
  }
  const tel = phone(body.phone, role === "vendor");
  let vendor = null;
  if (role === "vendor") {
    const category = CATEGORIES.includes(body.category) ? body.category : null;
    const city = Object.hasOwn(CITIES, body.city) ? body.city : null;
    if (!category) throw bad("invalid_category", "Choose what you offer.");
    if (!city) throw bad("invalid_city", "Choose your city.");
    vendor = { business: str(body.businessName, 80, 2), category, city, company: COMPANY.includes(body.companyType) ? body.companyType : "individual" };
    if (body.accept !== true) throw bad("terms", "Please accept the terms to list your business.");
  }
  const weddingDate = role === "client" && typeof body.weddingDate === "string" && DATE.test(body.weddingDate) ? body.weddingDate : "";
  const hash = await hashPassword(pw);
  const id = tx(() => {
    const r = db.prepare("INSERT INTO users (email, pass, role, name, phone, city, wedding_date, prefs, created_at) VALUES (?,?,?,?,?,?,?,?,?)").run(mail, hash, role, name, tel, role === "vendor" ? vendor.city : "", weddingDate, JSON.stringify(PREFS), now());
    const uid = Number(r.lastInsertRowid);
    if (vendor) {
      db.prepare("INSERT INTO vendor_profiles (user_id, slug, business_name, company_type, category, city, phone, whatsapp, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)").run(uid, uniqueSlug(vendor.business), vendor.business, vendor.company, vendor.category, vendor.city, tel, tel, now(), now());
    }
    return uid;
  });
  createSession(res, req, id);
  send(res, 201, { user: publicUser(db.prepare("SELECT * FROM users WHERE id = ?").get(id)) });
});

route("POST", "/api/auth/signin", async (req, res, body) => {
  const mail = email(body.email);
  limit(`signin|${ip(req)}|${mail}`, 8, 10 * 60_000);
  limit(`signin-ip|${ip(req)}`, 40, 10 * 60_000);
  const pw = typeof body.password === "string" ? body.password.slice(0, 128) : "";
  const u = db.prepare("SELECT * FROM users WHERE email = ?").get(mail);
  // the same work and the same message whether or not the email exists
  const ok = u ? await verifyPassword(pw, u.pass) : (await verifyPassword(pw, "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$" + Buffer.alloc(64).toString("base64")), false);
  if (!u || !ok) throw new HttpError(401, "bad_credentials", "That email and password do not match.");
  if (u.status !== "active") throw new HttpError(403, "suspended", "This account has been suspended. Contact support.");
  createSession(res, req, u.id);
  send(res, 200, { user: publicUser(u) });
});

route("POST", "/api/auth/demo", async (req, res, body) => {
  if (!DEMO_ON) throw new HttpError(404, "demo_off", "Demo accounts are switched off on this server.");
  limit(`demo|${ip(req)}`, 30, 600_000);
  if (!["client", "vendor", "admin"].includes(body.role)) throw bad("invalid_role", "Choose a role.");
  const u = db.prepare("SELECT * FROM users WHERE email = ? AND is_demo = 1").get(`demo.${body.role}@lagan.example`);
  if (!u) throw new HttpError(404, "demo_missing", "The demo account is not set up.");
  createSession(res, req, u.id);
  send(res, 200, { user: publicUser(u) });
});

route("POST", "/api/auth/signout", async (req, res) => {
  const token = cookieOf(req);
  if (token) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha(token));
  clearCookie(res);
  send(res, 200, { ok: true });
});

route("PATCH", "/api/me", async (req, res, body) => {
  const u = need(req);
  const sets = [];
  const vals = [];
  const add = (col, v) => (sets.push(`${col} = ?`), vals.push(v));
  if ("name" in body) add("name", str(body.name, 80, 1));
  if ("email" in body && body.email !== u.email) {
    if (u.is_demo) throw new HttpError(403, "demo_locked", "The demo account's sign-in details cannot be changed.");
    const m = email(body.email);
    if (db.prepare("SELECT 1 FROM users WHERE email = ? AND id <> ?").get(m, u.id)) throw new HttpError(409, "email_taken", "That email is used by another account.");
    add("email", m);
  }
  if ("phone" in body) add("phone", phone(body.phone));
  if ("city" in body) add("city", str(body.city, 60));
  if ("weddingDate" in body) add("wedding_date", body.weddingDate === "" ? "" : DATE.test(String(body.weddingDate)) ? body.weddingDate : (() => { throw bad("invalid_date", "Use a date like 2026-12-05."); })());
  if ("tone" in body && Number.isInteger(body.tone) && body.tone >= 0 && body.tone < 6) add("tone", body.tone);
  if (body.prefs && typeof body.prefs === "object") {
    const cur = { ...PREFS, ...parse(u.prefs, {}) };
    for (const k of Object.keys(PREFS)) if (k in body.prefs && typeof body.prefs[k] === typeof PREFS[k]) cur[k] = body.prefs[k];
    if (!["en", "ne", "hi"].includes(cur.language)) cur.language = "en";
    add("prefs", JSON.stringify(cur));
  }
  if (sets.length) db.prepare(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`).run(...vals, u.id);
  send(res, 200, { user: publicUser(db.prepare("SELECT * FROM users WHERE id = ?").get(u.id)) });
});

route("POST", "/api/me/password", async (req, res, body) => {
  const u = need(req);
  if (u.is_demo) throw new HttpError(403, "demo_locked", "The demo account's password cannot be changed.");
  limit(`pw|${u.id}`, 8, 10 * 60_000);
  if (!(await verifyPassword(String(body.current ?? ""), u.pass))) throw new HttpError(403, "bad_credentials", "Your current password is not right.");
  const next = password(body.next);
  db.prepare("UPDATE users SET pass = ? WHERE id = ?").run(await hashPassword(next), u.id);
  // other devices are signed out; this one stays
  db.prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?").run(u.id, sha(cookieOf(req)));
  send(res, 200, { ok: true });
});

route("DELETE", "/api/me", async (req, res, body) => {
  const u = need(req);
  if (u.is_demo) throw new HttpError(403, "demo_locked", "Demo accounts cannot be deleted.");
  if (!(await verifyPassword(String(body.password ?? ""), u.pass))) throw new HttpError(403, "bad_credentials", "Your password is not right.");
  if (u.role === "admin" && db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND status = 'active'").get().n <= 1) throw new HttpError(409, "last_admin", "You are the only admin. Make another admin first.");
  db.prepare("DELETE FROM users WHERE id = ?").run(u.id);
  clearCookie(res);
  send(res, 200, { ok: true });
});

/* ===================== the account's own invitation: chosen template and wedding details ===================== */

route("GET", "/api/me/invitation", async (req, res) => {
  const u = need(req);
  const row = db.prepare("SELECT invitation FROM users WHERE id = ?").get(u.id);
  send(res, 200, { invitation: row?.invitation ? parse(row.invitation, null) : null });
});

route("PUT", "/api/me/invitation", async (req, res, body) => {
  const u = need(req);
  const template = typeof body.template === "string" ? body.template.slice(0, 60) : "";
  const wedding = body.wedding && typeof body.wedding === "object" ? body.wedding : null;
  const text = JSON.stringify({ template, wedding });
  if (text.length > 60_000) throw new HttpError(413, "too_large", "That invitation is too large to save.");
  db.prepare("UPDATE users SET invitation = ?, invitation_updated_at = ? WHERE id = ?").run(text, now(), u.id);
  send(res, 200, { ok: true });
});

/* ===================== public: vendors and enquiries ===================== */

route("GET", "/api/vendors", async (_req, res) => {
  const rows = db.prepare("SELECT * FROM vendor_profiles WHERE status = 'verified' ORDER BY updated_at DESC").all();
  const blocks = db.prepare("SELECT date, status FROM blocks WHERE vendor_user_id = ? ORDER BY date");
  send(res, 200, { vendors: rows.map((p) => ({ vendor: toVendor(p), packages: toPackages(p), blocks: blocks.all(p.user_id) })) });
});

route("POST", "/api/enquiries", async (req, res, body) => {
  limit(`enq|${ip(req)}`, 10, 3600_000);
  // honeypot: a field people never see (the form hides it); bots that fill every field get a normal-looking answer and nothing is stored
  if (typeof body.website === "string" && body.website.trim()) return send(res, 201, { ok: true, id: 0, delivered: true });
  const slug = str(body.vendorSlug, 80, 1);
  const name = str(body.name, 80, 2);
  const tel = phone(body.phone);
  const mail = body.email ? email(body.email) : "";
  if (!tel && !mail) throw bad("contact", "Add a phone number or an email so the vendor can reply.");
  const message = long(body.message, 1500);
  if (message.length < 5) throw bad("required", "Write a short message.");
  const date = typeof body.eventDate === "string" && DATE.test(body.eventDate) ? body.eventDate : "";
  const guests = Number.isInteger(body.guests) && body.guests > 0 && body.guests < 20000 ? body.guests : 0;
  const owner = db.prepare("SELECT user_id FROM vendor_profiles WHERE slug = ? AND status = 'verified'").get(slug);
  // only listings the public can see: an approved account, or one of the built-in sample businesses (which no account receives)
  if (!owner && !seo.isSeedVendor(slug)) throw new HttpError(404, "vendor_not_found", "That vendor was not found.");
  const u = sessionUser(req);
  const r = db.prepare("INSERT INTO enquiries (vendor_slug, vendor_user_id, client_user_id, name, phone, email, event_date, guests, message, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)").run(slug, owner?.user_id ?? null, u?.role === "client" ? u.id : null, name, tel, mail, date, guests, message, now());
  send(res, 201, { ok: true, id: Number(r.lastInsertRowid), delivered: Boolean(owner) });
});

/* ===================== client ===================== */

route("GET", "/api/client/enquiries", async (req, res) => {
  const u = need(req, "client");
  const rows = db.prepare("SELECT id, vendor_slug, event_date, guests, message, status, created_at FROM enquiries WHERE client_user_id = ? ORDER BY created_at DESC LIMIT 200").all(u.id);
  send(res, 200, { enquiries: rows });
});

/* ===================== vendor ===================== */

route("GET", "/api/vendor/profile", async (req, res) => {
  const u = need(req, "vendor");
  send(res, 200, { profile: ownProfile(u.id) });
});

route("PUT", "/api/vendor/profile", async (req, res, body) => {
  const u = need(req, "vendor");
  const cur = db.prepare("SELECT * FROM vendor_profiles WHERE user_id = ?").get(u.id);
  if (!cur) throw new HttpError(404, "no_profile", "No business profile.");
  const category = CATEGORIES.includes(body.category) ? body.category : cur.category;
  const city = Object.hasOwn(CITIES, body.city) ? body.city : cur.city;
  const from = Math.max(0, Math.min(100_000_000, Math.round(Number(body.priceFrom ?? cur.price_from) || 0)));
  const to = Math.max(from, Math.min(100_000_000, Math.round(Number(body.priceTo ?? cur.price_to) || 0)));
  const list = (v, max, each) => (Array.isArray(v) ? v.slice(0, max).map((x) => str(x, each)).filter(Boolean) : []);
  const before = parse(cur.packages, []);
  const packages = Array.isArray(body.packages)
    ? body.packages.slice(0, 8).map((k) => {
        const name = str(k?.name, 60, 1);
        const price = Math.max(0, Math.round(Number(k?.price) || 0));
        let terms;
        try {
          terms = cleanTerms(k?.terms);
        } catch (e) {
          throw bad("invalid_field", e.message);
        }
        // the "price set on" date is the server's: it moves only when the price does
        const old = before.find((x) => x.name === name);
        if (terms) terms.priceDate = !price ? "" : old && old.price === price && old.terms?.priceDate ? old.terms.priceDate : nepalTodayIso();
        return { name, price, inclusions: list(k?.inclusions, 12, 100), ...(terms ? { terms } : {}) };
      })
    : before;
  // while a package is under review, a new or renamed one waits too, so a rename cannot lift the hold
  if (heldPackages(u.id).size) {
    const known = new Set(before.map((k) => k.name));
    for (const k of packages) if (!known.has(k.name)) db.prepare("INSERT OR IGNORE INTO package_holds (user_id, name, note, created_at) VALUES (?,?,?,?)").run(u.id, k.name, "Added while another package was under review.", now());
  }
  const status = cur.status === "rejected" ? "pending" : cur.status; // editing a rejected listing sends it back for review
  const web = typeof body.website === "string" ? body.website.trim() : cur.website;
  if (web && !/^https?:\/\/[^\s]+$/i.test(web)) throw bad("invalid_website", "The website must start with http:// or https://");
  db.prepare(
    `UPDATE vendor_profiles SET business_name=?, company_type=?, category=?, city=?, address=?, description_en=?, description_ne=?, phone=?, whatsapp=?, website=?, price_from=?, price_to=?, price_type=?, services=?, languages=?, packages=?, status=?, updated_at=? WHERE user_id=?`,
  ).run(
    str(body.businessName ?? cur.business_name, 80, 2),
    COMPANY.includes(body.companyType) ? body.companyType : cur.company_type,
    category,
    city,
    str(body.address ?? cur.address, 160),
    long(body.descriptionEn ?? cur.description_en, 1200),
    long(body.descriptionNe ?? cur.description_ne, 1200),
    phone(body.phone ?? cur.phone),
    phone(body.whatsapp ?? cur.whatsapp),
    web ?? "",
    from,
    to,
    PRICE_TYPES.includes(body.priceType) ? body.priceType : cur.price_type,
    JSON.stringify(list(body.services, 20, 60)),
    JSON.stringify(Array.isArray(body.languages) ? list(body.languages, 8, 30) : parse(cur.languages, [])),
    JSON.stringify(packages),
    status,
    now(),
    u.id,
  );
  send(res, 200, { profile: ownProfile(u.id) });
});

route("GET", "/api/vendor/enquiries", async (req, res) => {
  const u = need(req, "vendor");
  const rows = db.prepare("SELECT id, name, phone, email, event_date, guests, message, status, note, created_at FROM enquiries WHERE vendor_user_id = ? ORDER BY created_at DESC LIMIT 500").all(u.id);
  send(res, 200, { enquiries: rows });
});

route("PATCH", "/api/vendor/enquiries/:id", async (req, res, body, params) => {
  const u = need(req, "vendor");
  const e = db.prepare("SELECT id FROM enquiries WHERE id = ? AND vendor_user_id = ?").get(Number(params.id), u.id);
  if (!e) throw new HttpError(404, "not_found", "That enquiry was not found.");
  if ("status" in body) {
    if (!["new", "replied", "booked", "closed"].includes(body.status)) throw bad("invalid_status", "Unknown status.");
    db.prepare("UPDATE enquiries SET status = ? WHERE id = ?").run(body.status, e.id);
  }
  if ("note" in body) db.prepare("UPDATE enquiries SET note = ? WHERE id = ?").run(long(body.note, 600), e.id);
  send(res, 200, { enquiry: db.prepare("SELECT id, name, phone, email, event_date, guests, message, status, note, created_at FROM enquiries WHERE id = ?").get(e.id) });
});

route("GET", "/api/vendor/availability", async (req, res) => {
  const u = need(req, "vendor");
  send(res, 200, { blocks: db.prepare("SELECT date, status, note FROM blocks WHERE vendor_user_id = ? ORDER BY date").all(u.id) });
});

route("PUT", "/api/vendor/availability", async (req, res, body) => {
  const u = need(req, "vendor");
  if (typeof body.date !== "string" || !DATE.test(body.date)) throw bad("invalid_date", "Use a date like 2026-12-05.");
  if (body.status === "free") db.prepare("DELETE FROM blocks WHERE vendor_user_id = ? AND date = ?").run(u.id, body.date);
  else if (body.status === "booked" || body.status === "blocked") {
    db.prepare("INSERT INTO blocks (vendor_user_id, date, status, note) VALUES (?,?,?,?) ON CONFLICT(vendor_user_id, date) DO UPDATE SET status = excluded.status, note = excluded.note").run(u.id, body.date, body.status, long(body.note, 200));
  } else throw bad("invalid_status", "Unknown status.");
  send(res, 200, { blocks: db.prepare("SELECT date, status, note FROM blocks WHERE vendor_user_id = ? ORDER BY date").all(u.id) });
});

/* ===================== admin ===================== */

route("GET", "/api/admin/overview", async (req, res) => {
  need(req, "admin");
  const n = (sql, ...a) => db.prepare(sql).get(...a).n;
  const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString();
  const countBy = (col) => Object.fromEntries(db.prepare(`SELECT ${col} AS k, COUNT(*) AS n FROM vendor_profiles GROUP BY ${col}`).all().map((r) => [r.k, r.n]));
  send(res, 200, {
    users: { total: n("SELECT COUNT(*) AS n FROM users"), client: n("SELECT COUNT(*) AS n FROM users WHERE role='client'"), vendor: n("SELECT COUNT(*) AS n FROM users WHERE role='vendor'"), admin: n("SELECT COUNT(*) AS n FROM users WHERE role='admin'"), suspended: n("SELECT COUNT(*) AS n FROM users WHERE status='suspended'"), last7: n("SELECT COUNT(*) AS n FROM users WHERE created_at > ?", weekAgo) },
    vendors: {
      total: n("SELECT COUNT(*) AS n FROM vendor_profiles"),
      pending: n("SELECT COUNT(*) AS n FROM vendor_profiles WHERE status='pending'"),
      verified: n("SELECT COUNT(*) AS n FROM vendor_profiles WHERE status='verified'"),
      rejected: n("SELECT COUNT(*) AS n FROM vendor_profiles WHERE status='rejected'"),
      featured: n("SELECT COUNT(*) AS n FROM vendor_profiles WHERE tier='featured' AND status='verified'"),
      byCategory: countBy("category"),
      byCity: countBy("city"),
    },
    enquiries: { total: n("SELECT COUNT(*) AS n FROM enquiries"), new: n("SELECT COUNT(*) AS n FROM enquiries WHERE status='new'"), booked: n("SELECT COUNT(*) AS n FROM enquiries WHERE status='booked'"), last7: n("SELECT COUNT(*) AS n FROM enquiries WHERE created_at > ?", weekAgo) },
    invitations: { saved: n("SELECT COUNT(*) AS n FROM users WHERE invitation <> ''") },
    sessions: n("SELECT COUNT(*) AS n FROM sessions WHERE expires_at > ?", now()),
  });
});

route("GET", "/api/admin/users", async (req, res) => {
  need(req, "admin");
  const url = new URL(req.url, "http://x");
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 60);
  const role = url.searchParams.get("role");
  const rows = db.prepare("SELECT id, email, role, name, phone, city, status, is_demo, created_at, last_login_at FROM users ORDER BY created_at DESC LIMIT 500").all();
  send(res, 200, {
    users: rows
      .filter((u) => (!role || u.role === role) && (!q || `${u.email} ${u.name} ${u.phone}`.toLowerCase().includes(q)))
      .map((u) => ({ id: u.id, email: u.email, role: u.role, name: u.name, phone: u.phone, city: u.city, status: u.status, isDemo: !!u.is_demo, createdAt: u.created_at, lastLoginAt: u.last_login_at })),
  });
});

route("PATCH", "/api/admin/users/:id", async (req, res, body, params) => {
  const me = need(req, "admin");
  const id = Number(params.id);
  const u = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  if (!u) throw new HttpError(404, "not_found", "No such user.");
  if (id === me.id) throw new HttpError(409, "self", "You cannot change your own account here.");
  if (u.is_demo) throw new HttpError(409, "demo_locked", "Demo accounts cannot be changed.");
  if (body.status === "active" || body.status === "suspended") {
    db.prepare("UPDATE users SET status = ? WHERE id = ?").run(body.status, id);
    if (body.status === "suspended") db.prepare("DELETE FROM sessions WHERE user_id = ?").run(id);
  }
  send(res, 200, { ok: true });
});

route("DELETE", "/api/admin/users/:id", async (req, res, _body, params) => {
  const me = need(req, "admin");
  const id = Number(params.id);
  const u = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  if (!u) throw new HttpError(404, "not_found", "No such user.");
  if (id === me.id || u.is_demo) throw new HttpError(409, "protected", "That account cannot be deleted here.");
  db.prepare("DELETE FROM users WHERE id = ?").run(id);
  send(res, 200, { ok: true });
});

route("GET", "/api/admin/vendors", async (req, res) => {
  need(req, "admin");
  const rows = db
    .prepare(
      "SELECT p.*, u.email AS owner_email, u.name AS owner_name, (SELECT COUNT(*) FROM enquiries e WHERE e.vendor_user_id = p.user_id) AS enquiry_count FROM vendor_profiles p JOIN users u ON u.id = p.user_id ORDER BY CASE p.status WHEN 'pending' THEN 0 ELSE 1 END, p.updated_at DESC",
    )
    .all();
  send(res, 200, { vendors: rows.map((p) => ({ userId: p.user_id, slug: p.slug, businessName: p.business_name, companyType: p.company_type, category: p.category, city: p.city, phone: p.phone, status: p.status, tier: p.tier, reviewNote: p.review_note, ownerEmail: p.owner_email, ownerName: p.owner_name, description: p.description_en, priceFrom: p.price_from, enquiries: p.enquiry_count, createdAt: p.created_at, updatedAt: p.updated_at })) });
});

route("PATCH", "/api/admin/vendors/:userId", async (req, res, body, params) => {
  need(req, "admin");
  const id = Number(params.userId);
  if (!db.prepare("SELECT 1 FROM vendor_profiles WHERE user_id = ?").get(id)) throw new HttpError(404, "not_found", "No such vendor.");
  if ("status" in body) {
    if (!["pending", "verified", "rejected"].includes(body.status)) throw bad("invalid_status", "Unknown status.");
    db.prepare("UPDATE vendor_profiles SET status = ?, updated_at = ? WHERE user_id = ?").run(body.status, now(), id);
  }
  if ("tier" in body) {
    if (!["free", "verified", "featured"].includes(body.tier)) throw bad("invalid_tier", "Unknown tier.");
    db.prepare("UPDATE vendor_profiles SET tier = ? WHERE user_id = ?").run(body.tier, id);
  }
  if ("reviewNote" in body) db.prepare("UPDATE vendor_profiles SET review_note = ? WHERE user_id = ?").run(long(body.reviewNote, 400), id);
  send(res, 200, { ok: true });
});

/* the invitations accounts have saved (their chosen template and wedding details): a summary list, and one in full for a preview */
const mainEventOf = (w) => {
  const ev = Array.isArray(w?.events) ? w.events : [];
  return ev.find((e) => e?.id === "vivah") ?? ev[1] ?? ev[0] ?? null;
};
const nameOf = (p) => (typeof p?.shortName === "string" && p.shortName.trim() ? p.shortName.trim() : typeof p?.name === "string" ? p.name.trim() : "").slice(0, 80);

route("GET", "/api/admin/invitations", async (req, res) => {
  need(req, "admin");
  const rows = db.prepare("SELECT id, email, name, role, is_demo, invitation, invitation_updated_at FROM users WHERE invitation <> '' ORDER BY invitation_updated_at DESC LIMIT 500").all();
  const list = [];
  for (const r of rows) {
    const inv = parse(r.invitation, null);
    if (!inv || (!inv.template && !inv.wedding)) continue;
    const w = inv.wedding && typeof inv.wedding === "object" ? inv.wedding : null;
    const main = mainEventOf(w);
    list.push({
      userId: r.id,
      ownerName: r.name,
      ownerEmail: r.email,
      role: r.role,
      isDemo: !!r.is_demo,
      template: typeof inv.template === "string" ? inv.template : "",
      hasDetails: !!w,
      groom: nameOf(w?.groom),
      bride: nameOf(w?.bride),
      date: typeof main?.iso === "string" ? main.iso.slice(0, 10) : "",
      dateLabel: typeof main?.dateLabel === "string" ? main.dateLabel.slice(0, 60) : "",
      events: Array.isArray(w?.events) ? w.events.length : 0,
      updatedAt: r.invitation_updated_at,
    });
  }
  send(res, 200, { invitations: list });
});

route("GET", "/api/admin/invitations/:userId", async (req, res, _body, params) => {
  need(req, "admin");
  const r = db.prepare("SELECT invitation FROM users WHERE id = ?").get(Number(params.userId));
  const inv = r?.invitation ? parse(r.invitation, null) : null;
  if (!inv) throw new HttpError(404, "not_found", "That account has no saved invitation.");
  send(res, 200, { invitation: inv });
});

/* ===================== wedding planner and assistant ===================== */

registerPlanner({ route, send, need, HttpError, limit, ip, str, long });

/** approved listings with what the assistant needs to search them */
const liveVendors = () =>
  db
    .prepare("SELECT p.*, u.is_demo FROM vendor_profiles p JOIN users u ON u.id = p.user_id WHERE p.status = 'verified'")
    .all()
    .map((p) => ({ vendor: toVendor(p), packages: toPackages(p), sample: !!p.is_demo, blocks: db.prepare("SELECT date FROM blocks WHERE vendor_user_id = ?").all(p.user_id) }));

registerAssistant({ route, send, need, HttpError, limit, liveVendors });
registerDocuments({ route, send, sendBody, need, HttpError, limit });
registerMarketplace({ route, send, need, HttpError, limit, ip, str, long, sessionUser, isSeedVendor: (slug) => seo.isSeedVendor(slug) });
registerQuotes({ route, send, sendBody, need, HttpError, limit, ip, str, long, originOf: seo.originOf });

/* ---------- demo accounts (sample data, clearly labelled) ---------- */

async function seedDemo() {
  if (!DEMO_ON) return;
  const have = (m) => db.prepare("SELECT id FROM users WHERE email = ?").get(m);
  const mk = async (role, name, extra = {}) => {
    const mail = `demo.${role}@lagan.example`;
    if (have(mail)) return have(mail).id;
    const r = db.prepare("INSERT INTO users (email, pass, role, name, phone, city, wedding_date, prefs, is_demo, created_at, tone) VALUES (?,?,?,?,?,?,?,?,1,?,?)").run(mail, await hashPassword(DEMO_PASSWORD), role, name, extra.phone ?? "", extra.city ?? "", extra.weddingDate ?? "", JSON.stringify(PREFS), now(), extra.tone ?? 0);
    return Number(r.lastInsertRowid);
  };
  const client = await mk("client", "Demo Couple", { city: "Kathmandu", weddingDate: "2026-12-05", phone: "9800000001", tone: 0 });
  const vendor = await mk("vendor", "Demo Vendor", { city: "lalitpur", phone: "9800000002", tone: 2 });
  await mk("admin", "Demo Admin", { phone: "9800000003", tone: 3 });
  seedDemoWedding(client);
  if (!db.prepare("SELECT 1 FROM vendor_profiles WHERE user_id = ?").get(vendor)) {
    db.prepare(
      `INSERT INTO vendor_profiles (user_id, slug, business_name, company_type, category, city, address, description_en, description_ne, phone, whatsapp, price_from, price_to, price_type, services, packages, status, tier, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    ).run(vendor, "demo-studio-lalitpur", "Demo Studio Lalitpur (sample listing)", "pan_company", "photographers", "lalitpur", "Patan Dhoka, Lalitpur", "A sample photography listing created for the demo vendor account. Edit anything here and see it change on the public page.", "", "9800000002", "9800000002", 45000, 120000, "from", JSON.stringify(["Wedding day coverage", "Pre-wedding shoot", "Album design"]), JSON.stringify([{ name: "Wedding day", price: 65000, inclusions: ["One day, two photographers", "300 edited photos", "Online gallery"] }, { name: "Two days", price: 110000, inclusions: ["Haldi and wedding", "600 edited photos", "Printed album"] }]), "verified", "verified", now(), now(),
    );
    const add = (name, tel, date, guests, msg, status, note) => db.prepare("INSERT INTO enquiries (vendor_slug, vendor_user_id, client_user_id, name, phone, event_date, guests, message, status, note, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)").run("demo-studio-lalitpur", vendor, name === "Demo Couple" ? client : null, name, tel, date, guests, msg, status, note, now());
    add("Demo Couple", "9800000001", "2026-12-05", 250, "Sample enquiry: are you free on 5 December for the wedding day package?", "new", "");
    add("Sample guest A", "9800000010", "2027-01-18", 120, "Sample enquiry: do you cover pre-wedding shoots in Pokhara?", "replied", "Called back, sent the price list.");
    add("Sample guest B", "9800000011", "2027-02-02", 300, "Sample enquiry: quote for a two-day wedding please.", "booked", "Advance received.");
    db.prepare("INSERT OR IGNORE INTO blocks (vendor_user_id, date, status, note) VALUES (?,?,?,?)").run(vendor, "2027-02-02", "booked", "Sample booking");
    db.prepare("INSERT OR IGNORE INTO blocks (vendor_user_id, date, status, note) VALUES (?,?,?,?)").run(vendor, "2027-01-30", "blocked", "Family function");
  }
}

/* ---------- http server ---------- */

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", // MapLibre's worker: a module script must have a JavaScript type or the browser refuses it
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".ogg": "audio/ogg",
  ".mp3": "audio/mpeg",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};
const COMPRESSIBLE = /^(text\/|application\/(json|javascript|xml|manifest\+json)|image\/svg\+xml)/;
const DIST = path.resolve(here, "..", "dist");
const LANG_PATH = /^\/(en|ne|hi)(\/|$)/;

/* compressed copies of static files, keyed by file, change time and encoding (hashed assets never change) */
const zipCache = new Map();
function encodingFor(req, type, size) {
  if (size < 1024 || !COMPRESSIBLE.test(type)) return null;
  const accept = String(req.headers["accept-encoding"] ?? "");
  return /\bbr\b/.test(accept) ? "br" : /\bgzip\b/.test(accept) ? "gzip" : null;
}
/** the best compression of a static file, made off the request path and swapped into the cache when ready */
function cacheBest(file, st, enc) {
  const key = `${file}|${st.mtimeMs}|${enc}`;
  const done = (err, out) => !err && zipCache.set(key, out);
  readFile(file, (err, raw) => {
    if (err) return;
    if (enc === "br") zlib.brotliCompress(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }, done);
    else zlib.gzip(raw, { level: 9 }, done);
  });
}
/** after start: the bundles and styles are compressed ahead of the first visitor */
function warmCompression() {
  const dir = path.join(DIST, "assets");
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    if (!/\.(js|css)$/.test(name)) continue;
    const file = path.join(dir, name);
    const st = statSync(file);
    if (st.size < 1024) continue;
    cacheBest(file, st, "br");
    cacheBest(file, st, "gzip");
  }
}
const compress = (buf, enc, quality) => (enc === "br" ? zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: quality } }) : zlib.gzipSync(buf, { level: 9 }));

/** writes a response body with the security headers, compressed when the client allows it */
function sendBody(req, res, status, headers, buf, { quality = 5 } = {}) {
  if (res.destroyed || res.writableEnded) return; // the client went away (e.g. an oversize upload was cut off): nothing to answer
  const type = headers["Content-Type"] ?? "";
  const enc = encodingFor(req, type, buf.length);
  const out = enc ? compress(buf, enc, quality) : buf;
  res.writeHead(status, { ...securityHeaders(req), ...headers, ...(enc ? { "Content-Encoding": enc } : {}), Vary: [headers.Vary, "Accept-Encoding"].filter(Boolean).join(", "), "Content-Length": out.length });
  res.end(out);
}

function serveFile(req, res, file, st) {
  const type = MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream";
  const immutable = file.startsWith(path.join(DIST, "assets") + path.sep) && /-[A-Za-z0-9_-]{8,}\.\w+$/.test(file); // Vite's content-hashed bundles
  const headers = { "Content-Type": type, "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "public, max-age=3600", "Last-Modified": st.mtime.toUTCString(), "Accept-Ranges": "bytes" };
  const since = Date.parse(String(req.headers["if-modified-since"] ?? ""));
  if (!Number.isNaN(since) && Math.floor(st.mtimeMs / 1000) <= Math.floor(since / 1000)) {
    res.writeHead(304, { ...securityHeaders(req), ...headers });
    return res.end();
  }
  // video and audio: byte ranges, so Safari plays them and every browser can seek
  const range = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range ?? ""));
  if (range && !COMPRESSIBLE.test(type)) {
    let start = range[1] === "" ? Math.max(0, st.size - Number(range[2])) : Number(range[1]);
    let end = range[1] !== "" && range[2] !== "" ? Math.min(Number(range[2]), st.size - 1) : st.size - 1;
    if (start > end || start >= st.size) {
      res.writeHead(416, { ...securityHeaders(req), "Content-Range": `bytes */${st.size}` });
      return res.end();
    }
    res.writeHead(206, { ...securityHeaders(req), ...headers, "Content-Range": `bytes ${start}-${end}/${st.size}`, "Content-Length": end - start + 1 });
    return req.method === "HEAD" ? res.end() : createReadStream(file, { start, end }).pipe(res);
  }
  const enc = encodingFor(req, type, st.size);
  if (enc) {
    const key = `${file}|${st.mtimeMs}|${enc}`;
    let buf = zipCache.get(key);
    if (!buf) {
      // a fast compression for this response; the smallest one (brotli 11) replaces it in the cache in the background
      buf = compress(readFileSync(file), enc, 5);
      cacheBest(file, st, enc);
      if (zipCache.size > 500) zipCache.clear();
      zipCache.set(key, buf);
    }
    res.writeHead(200, { ...securityHeaders(req), ...headers, "Content-Encoding": enc, Vary: "Accept-Encoding", "Content-Length": buf.length });
    return res.end(buf);
  }
  res.writeHead(200, { ...securityHeaders(req), ...headers, "Content-Length": st.size });
  return req.method === "HEAD" ? res.end() : createReadStream(file).pipe(res);
}

/* the built index.html, re-read when a new build replaces it */
let shell = { mtime: 0, html: "" };
function shellHtml() {
  const f = path.join(DIST, "index.html");
  const m = statSync(f).mtimeMs;
  if (m !== shell.mtime) shell = { mtime: m, html: readFileSync(f, "utf8") };
  return shell.html;
}

/** the language to send a visitor to from a path without one: their saved choice, else the browser's */
function preferredLang(req) {
  const saved = /(?:^|;\s*)lang=(en|ne|hi)\b/.exec(String(req.headers.cookie ?? ""))?.[1];
  if (saved) return saved;
  const al = String(req.headers["accept-language"] ?? "").toLowerCase();
  return /\bhi\b|hi-in/.test(al) ? "hi" : /\bne\b|ne-np/.test(al) ? "ne" : "en";
}
const redirect = (req, res, status, location) => {
  res.writeHead(status, { ...securityHeaders(req), Location: location, "Cache-Control": status === 301 ? "public, max-age=3600" : "no-store", Vary: "Cookie, Accept-Language" });
  res.end();
};

function serveSite(req, res, url) {
  let rel;
  try {
    rel = decodeURIComponent(url.pathname);
  } catch {
    return send(res, 400, { error: "bad_request", message: "That address is not valid." }); // a malformed %-escape must not take the server down
  }
  if (rel === "/robots.txt") return sendBody(req, res, 200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" }, Buffer.from(seo.robotsTxt(seo.originOf(req))));
  if (rel === "/sitemap.xml") return sendBody(req, res, 200, { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" }, Buffer.from(seo.sitemapXml(seo.originOf(req))));
  const file = path.join(DIST, rel);
  if (file !== DIST && !file.startsWith(DIST + path.sep)) return send(res, 403, { error: "forbidden" });
  if (rel !== "/" && !/\/index\.html$/.test(rel) && existsSync(file)) {
    const st = statSync(file);
    if (st.isFile()) return serveFile(req, res, file, st);
  }
  if (!existsSync(path.join(DIST, "index.html"))) return send(res, 404, { error: "not_built", message: "Run npm run build first." });

  const lang = preferredLang(req);
  if (rel === "/") return redirect(req, res, 302, `/${lang}${url.search}`);
  // the first stationery addresses had no language (the browser keeps a shared link's #d= data across the redirect)
  if (rel === "/templates") return redirect(req, res, 301, `/${lang}/invitations/templates${url.search}`);
  if (rel === "/editor") return redirect(req, res, 301, `/${lang}/invitations/templates/editor${url.search}`);
  const legacy = /^\/invite\/([a-z0-9-]+)$/.exec(rel);
  if (legacy) {
    if (!seo.isTemplateSlug(legacy[1])) return renderPage(req, res, { status: 404, lang, title: "Page not found · Lagan", index: false }); // no redirect to a page that would 404
    return redirect(req, res, 301, `/${lang}/invitations/templates/${legacy[1]}${url.search}`);
  }
  if (rel.length > 1 && rel.endsWith("/")) return redirect(req, res, 301, `${rel.replace(/\/+$/, "")}${url.search}`); // one URL per page
  if (!LANG_PATH.test(rel)) {
    if (path.extname(rel)) return renderPage(req, res, { status: 404, lang, title: "Page not found · Lagan", index: false }); // a missing file is not an app route
    return redirect(req, res, 302, `/${lang}${rel}${url.search}`);
  }
  const alias = seo.venueAlias(rel);
  if (alias) return redirect(req, res, 301, `${alias}${url.search}`);
  return renderPage(req, res, seo.resolve(rel, url.search));
}

/** the app shell with this page's <head> (title, description, canonical, hreflang, social tags, JSON-LD) and its real status */
function renderPage(req, res, meta) {
  const html = shellHtml()
    .replace(/<html lang="[^"]*"/, `<html lang="${meta.lang}"`)
    .replace(/<title>[\s\S]*?<\/title>/, seo.headFor(meta, seo.originOf(req)));
  const headers = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" };
  if (!seo.INDEXABLE || !meta.index || meta.status !== 200) headers["X-Robots-Tag"] = "noindex, nofollow";
  sendBody(req, res, meta.status, headers, Buffer.from(html));
}

/** the request target as a URL, or null when it cannot be parsed (e.g. an absolute-form "http://[" target) */
const requestUrl = (req) => {
  try {
    return new URL(req.url ?? "/", "http://x");
  } catch {
    return null;
  }
};
/** the host a browser Origin header names, or null for "null" (sandboxed frames, some privacy modes) and anything unparsable */
const originHost = (origin) => {
  try {
    return new URL(origin).host;
  } catch {
    return null;
  }
};

async function handle(req, res) {
  const url = requestUrl(req);
  // nothing in this handler may throw outside a try: an unhandled rejection here would stop the whole process
  if (!url) return send(res, 400, { error: "bad_request", message: "That address is not valid." });
  if (!url.pathname.startsWith("/api/")) {
    if (PROD) {
      try {
        return serveSite(req, res, url);
      } catch (e) {
        console.error(e);
        return send(res, 500, { error: "server_error", message: "Something went wrong on our side." });
      }
    }
    return send(res, 404, { error: "not_found" });
  }
  try {
    if (req.method !== "GET" && req.method !== "HEAD") {
      const origin = req.headers.origin;
      if (origin) {
        // the proxy's X-Forwarded-Host is believed only behind a proxy we were told about (TRUST_PROXY=1)
        const host = (TRUST_PROXY && req.headers["x-forwarded-host"]) || req.headers.host;
        if (originHost(origin) !== host) throw new HttpError(403, "bad_origin", "Cross-site request refused.");
      }
    }
    const method = req.method === "HEAD" ? "GET" : req.method; // HEAD answers like GET; Node leaves the body out
    let found;
    let match;
    for (const r of routes) {
      if (r.method === method && (match = r.re.exec(url.pathname))) {
        found = r;
        break;
      }
    }
    // a file is only read for someone signed in
    if (found?.raw && !sessionUser(req)) {
      res.setHeader("Connection", "close"); // the unread body stays on the socket: do not reuse it
      throw new HttpError(401, "signed_out", "Please sign in.");
    }
    const body = found?.raw ? await readRaw(req, found.raw) : await readJson(req);
    if (found) return await found.handler(req, res, body, match.groups ?? {});
    throw new HttpError(404, "not_found", "No such endpoint.");
  } catch (e) {
    if (e instanceof HttpError) {
      if (e.status === 413 && !res.headersSent) res.setHeader("Connection", "close"); // the unread body stays on the socket: do not reuse it
      return send(res, e.status, { error: e.code, message: e.message, ...(e.field ? { field: e.field } : {}) });
    }
    console.error(e);
    send(res, 500, { error: "server_error", message: "Something went wrong on our side." });
  }
}

// last line of defence: whatever a request does, it can never become an unhandled rejection (which would stop the process)
const server = http.createServer((req, res) => {
  handle(req, res).catch((e) => {
    console.error("request failed:", e);
    try {
      if (!res.headersSent && !res.destroyed) {
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        res.end('{"error":"server_error","message":"Something went wrong on our side."}');
      } else res.destroy();
    } catch {
      /* the socket is already gone */
    }
  });
});

// the page metadata, sitemap and 404 decisions see approved database vendors (the same ones GET /api/vendors lists)
seo.setDbAccess({
  vendorBySlug: (slug) => {
    const p = db.prepare("SELECT * FROM vendor_profiles WHERE slug = ? AND status = 'verified'").get(slug);
    return p ? toVendor(p) : null;
  },
  approved: () => db.prepare("SELECT slug, category, city, updated_at FROM vendor_profiles WHERE status = 'verified'").all().map((p) => ({ slug: p.slug, category_slugs: [p.category], city_slug: p.city, updated_at: p.updated_at })),
});

await seedDemo();
server.listen(PORT, () => {
  console.log(`Lagan API on http://localhost:${PORT} (${PROD ? "production" : "development"}, database ${DB_PATH})`);
  if (DEMO_ON) console.log("Demo accounts: demo.client / demo.vendor / demo.admin @lagan.example, password " + DEMO_PASSWORD);
  if (ADMIN_CODE && !PROD) console.log(`Admin sign-up code (development): ${ADMIN_CODE}`);
  if (PROD) {
    if (!seo.SITE_URL) console.log("SITE_URL is not set: every page says noindex and robots.txt disallows crawling (set it on the live host).");
    setImmediate(warmCompression);
  }
});

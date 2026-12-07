/**
 * The marketplace around the planner: listing reports, package moderation, inquiry figures and data quality for the
 * administrator; payment notes for vendors. Quotations are in quotes.mjs.
 *
 * Lagan never moves money. A vendor's payment record is the vendor's own note of what they say they received.
 */
import "./planner-db.mjs";
import { db, now, tx } from "./db.mjs";
import { audit, venueAttributes } from "./planner.mjs";
import { nepalTodayIso } from "../src/planner/generate.ts";
import { duplicates, listingProblems } from "../src/planner/quality.ts";
import { clean, FieldError, isDate, MAX_MONEY, PAYMENT_METHODS } from "../src/planner/schema.ts";

export const REPORT_REASONS = ["wrong_info", "not_exist", "price", "offensive", "other"];

const parse = (s, f) => {
  try {
    return JSON.parse(s);
  } catch {
    return f;
  }
};

export function registerMarketplace({ route, send, need, HttpError, limit, ip, str, long, sessionUser, isSeedVendor }) {
  const bad = (code, message) => new HttpError(400, code, message);
  const notFound = (what) => new HttpError(404, "not_found", `That ${what} was not found.`);

  /* ----- reports about a listing ----- */

  route("POST", "/api/listings/report", async (req, res, body) => {
    limit(`report|${ip(req)}`, 5, 3600_000);
    // honeypot: a field people never see
    if (typeof body.website === "string" && body.website.trim()) return send(res, 201, { ok: true });
    const slug = str(body.slug, 80, 1);
    if (!db.prepare("SELECT 1 FROM vendor_profiles WHERE slug = ? AND status = 'verified'").get(slug) && !isSeedVendor(slug)) throw notFound("listing");
    if (!REPORT_REASONS.includes(body.reason)) throw bad("invalid_field", "Choose what is wrong.");
    const detail = long(body.detail, 600);
    if (body.reason === "other" && detail.length < 5) throw bad("required", "Say what is wrong.");
    const u = sessionUser(req);
    db.prepare("INSERT INTO listing_reports (vendor_slug, reason, detail, contact, reporter_user_id, created_at) VALUES (?,?,?,?,?,?)").run(slug, body.reason, detail, str(body.contact ?? "", 120), u?.id ?? null, now());
    send(res, 201, { ok: true });
  });

  route("GET", "/api/admin/reports", async (req, res) => {
    need(req, "admin");
    send(res, 200, { reports: db.prepare("SELECT id, vendor_slug AS slug, reason, detail, contact, status, resolution, created_at AS createdAt FROM listing_reports ORDER BY status = 'open' DESC, id DESC LIMIT 200").all() });
  });

  route("PATCH", "/api/admin/reports/:id", async (req, res, body, params) => {
    const u = need(req, "admin");
    if (!["open", "resolved", "dismissed"].includes(body.status)) throw bad("invalid_status", "Unknown status.");
    const r = db.prepare("UPDATE listing_reports SET status = ?, resolution = ?, resolved_at = ? WHERE id = ?").run(body.status, long(body.resolution, 300), body.status === "open" ? "" : now(), Number(params.id));
    if (!r.changes) throw notFound("report");
    audit(u.id, null, "report.review", `${params.id} ${body.status}`);
    send(res, 200, { ok: true });
  });

  /* ----- package moderation ----- */

  route("GET", "/api/admin/packages", async (req, res) => {
    need(req, "admin");
    const holds = new Map(db.prepare("SELECT user_id, name, note FROM package_holds").all().map((h) => [`${h.user_id}|${h.name}`, h.note]));
    const rows = db.prepare("SELECT user_id, business_name, category, packages FROM vendor_profiles WHERE status = 'verified' ORDER BY updated_at DESC LIMIT 300").all();
    send(res, 200, {
      packages: rows.flatMap((p) =>
        parse(p.packages, []).map((k) => ({
          userId: p.user_id, business: p.business_name, category: p.category, name: k.name, price: Math.round((Number(k.price) || 0) * 100), inclusions: k.inclusions ?? [],
          priceDate: k.terms?.priceDate ?? "", held: holds.has(`${p.user_id}|${k.name}`), note: holds.get(`${p.user_id}|${k.name}`) ?? "",
        })),
      ),
    });
  });

  route("PUT", "/api/admin/packages/hold", async (req, res, body) => {
    const u = need(req, "admin");
    const userId = Number(body.userId);
    const name = str(body.name, 60, 1);
    if (!db.prepare("SELECT 1 FROM vendor_profiles WHERE user_id = ?").get(userId)) throw notFound("vendor");
    if (body.hold === true) {
      const note = long(body.note, 300);
      if (note.length < 3) throw bad("required", "Write why, so the vendor can put it right.");
      db.prepare("INSERT INTO package_holds (user_id, name, note, created_at) VALUES (?,?,?,?) ON CONFLICT(user_id, name) DO UPDATE SET note = excluded.note").run(userId, name, note, now());
    } else db.prepare("DELETE FROM package_holds WHERE user_id = ? AND name = ?").run(userId, name);
    audit(u.id, null, body.hold === true ? "package.hold" : "package.release", `${userId} ${name}`);
    send(res, 200, { ok: true });
  });

  /* ----- figures: counts only, no names or messages of the people who asked ----- */

  route("GET", "/api/admin/inquiry-stats", async (req, res) => {
    need(req, "admin");
    const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString();
    const all = (sql, ...args) => db.prepare(sql).all(...args);
    send(res, 200, {
      byStatus: all("SELECT status, COUNT(*) AS n FROM enquiries GROUP BY status"),
      byMonth: all("SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS n, SUM(status = 'booked') AS booked FROM enquiries GROUP BY month ORDER BY month DESC LIMIT 6"),
      byCategory: all("SELECT COALESCE(p.category, '') AS category, COUNT(*) AS n FROM enquiries e LEFT JOIN vendor_profiles p ON p.user_id = e.vendor_user_id GROUP BY category ORDER BY n DESC"),
      waiting: all("SELECT COALESCE(p.business_name, e.vendor_slug) AS business, COUNT(*) AS n, MIN(e.created_at) AS oldest FROM enquiries e LEFT JOIN vendor_profiles p ON p.user_id = e.vendor_user_id WHERE e.status = 'new' AND e.vendor_user_id IS NOT NULL AND e.created_at < ? GROUP BY e.vendor_user_id ORDER BY n DESC LIMIT 20", weekAgo),
      undelivered: db.prepare("SELECT COUNT(*) AS n FROM enquiries WHERE vendor_user_id IS NULL").get().n,
    });
  });

  route("GET", "/api/admin/data-quality", async (req, res) => {
    need(req, "admin");
    const today = nepalTodayIso();
    const listings = db
      .prepare("SELECT * FROM vendor_profiles WHERE status IN ('verified','pending') LIMIT 2000")
      .all()
      .map((p) => {
        const a = p.category === "venues" ? venueAttributes(p.user_id) : {};
        const stated = String(a.price_updated ?? "").replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3");
        const packageDate = parse(p.packages, []).map((k) => k.terms?.priceDate ?? "").sort().at(-1) ?? "";
        return {
          id: String(p.user_id), name: p.business_name, source: "listing", category: p.category, status: p.status, phone: p.phone, description: p.description_en, address: p.address,
          priceFrom: p.price_from, priceDate: stated > packageDate ? stated : packageDate, capacity: a.capacity ?? null, perPlate: a.per_plate_from ?? null,
          facilities: Object.values(a).filter((v) => typeof v === "boolean").length,
        };
      });
    const research = db
      .prepare("SELECT id, name, phone, category, status FROM research_businesses WHERE status <> 'archived' LIMIT 2000")
      .all()
      .map((r) => ({ id: `r${r.id}`, name: r.name, source: "research", category: r.category, status: r.status, phone: r.phone, description: "", address: "", priceFrom: 0, priceDate: "", capacity: null, perPlate: null, facilities: 0 }));
    send(res, 200, {
      listings: listings.map((r) => ({ id: r.id, name: r.name, category: r.category, status: r.status, problems: listingProblems(r, today) })).filter((r) => r.problems.length),
      total: listings.length,
      duplicates: duplicates([...listings, ...research]),
      expiredPrices: db.prepare("SELECT id, title, valid_until AS validUntil FROM price_records WHERE published = 1 AND valid_until <> '' AND valid_until < ? ORDER BY valid_until").all(today),
    });
  });

  const ownEnquiry = (userId, id) => {
    const e = db.prepare("SELECT * FROM enquiries WHERE id = ? AND vendor_user_id = ?").get(Number(id), userId);
    if (!e) throw notFound("enquiry");
    return e;
  };

  /* ----- a vendor's own note of money received ----- */

  const paymentColumns = "id, enquiry_id AS enquiryId, amount, method, date, note, created_at AS createdAt";

  route("GET", "/api/vendor/payments", async (req, res) => {
    const u = need(req, "vendor");
    send(res, 200, { payments: db.prepare(`SELECT ${paymentColumns} FROM vendor_payments WHERE vendor_user_id = ? ORDER BY date DESC, id DESC LIMIT 500`).all(u.id) });
  });

  route("POST", "/api/vendor/payments", async (req, res, body) => {
    const u = need(req, "vendor");
    limit(`vpay|${u.id}`, 120, 3600_000);
    if (!Number.isInteger(body.amount) || body.amount <= 0 || body.amount > MAX_MONEY) throw bad("invalid_field", "Enter the amount received.");
    if (!PAYMENT_METHODS.includes(body.method)) throw bad("invalid_field", "Choose how it was paid.");
    if (!isDate(body.date)) throw bad("invalid_field", "Enter the date it was received.");
    const enquiryId = body.enquiryId ? ownEnquiry(u.id, body.enquiryId).id : null;
    db.prepare("INSERT INTO vendor_payments (vendor_user_id, enquiry_id, amount, method, date, note, created_at) VALUES (?,?,?,?,?,?,?)").run(u.id, enquiryId, body.amount, body.method, body.date, long(body.note, 300), now());
    send(res, 201, { ok: true });
  });

  route("DELETE", "/api/vendor/payments/:id", async (req, res, _body, params) => {
    const u = need(req, "vendor");
    const r = db.prepare("DELETE FROM vendor_payments WHERE id = ? AND vendor_user_id = ?").run(Number(params.id), u.id);
    if (!r.changes) throw notFound("record");
    send(res, 200, { ok: true });
  });
}

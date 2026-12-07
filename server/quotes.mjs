/**
 * Vendor quotations from draft to acceptance, the letterhead settings behind them, their PDFs and the public
 * "is this document real?" check.
 *
 * A draft belongs to the vendor alone. Issuing one gives it a number from the database and freezes a version, with a
 * copy of the letterhead as it stood; later changes make a new version and never rewrite an old one. An accepted
 * quotation cannot change at all. Accepting is not a booking.
 */
import crypto from "node:crypto";
import "./planner-db.mjs";
import { db, now, tx } from "./db.mjs";
import { audit } from "./planner.mjs";
import { quotationFileName, quotationHtml } from "./doc-html.mjs";
import { fontFaces, htmlToPdf, PdfUnavailable } from "./pdf.mjs";
import { categories } from "../src/data/seed.ts";
import { quotationTotals } from "../src/planner/finance.ts";
import { nepalTodayIso } from "../src/planner/generate.ts";
import { clean, FieldError } from "../src/planner/schema.ts";

db.exec(`
CREATE TABLE IF NOT EXISTS platform_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  data TEXT NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS vendor_document_settings (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data TEXT NOT NULL,
  identity TEXT NOT NULL DEFAULT '{}',
  identity_pending TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS quotation_versions (
  quote_id INTEGER NOT NULL REFERENCES vendor_quotes(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  data TEXT NOT NULL,
  snapshot TEXT NOT NULL,
  issued_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  issued_at TEXT NOT NULL,
  PRIMARY KEY (quote_id, version)
);
CREATE TABLE IF NOT EXISTS quotation_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quote_id INTEGER NOT NULL REFERENCES vendor_quotes(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS quotation_events_quote ON quotation_events(quote_id);
CREATE TABLE IF NOT EXISTS quotation_counters (year INTEGER PRIMARY KEY, last INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS document_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  kind TEXT NOT NULL,
  ref TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 0,
  lang TEXT NOT NULL DEFAULT 'en',
  created_at TEXT NOT NULL
);
`);
// columns added to the original quotations table; each fails once the column is there
for (const column of ["ref TEXT", "token TEXT", "draft TEXT", "version INTEGER NOT NULL DEFAULT 0", "valid_until TEXT NOT NULL DEFAULT ''"]) {
  try {
    db.exec(`ALTER TABLE vendor_quotes ADD COLUMN ${column}`);
  } catch {
    /* already added */
  }
}
db.exec("CREATE UNIQUE INDEX IF NOT EXISTS vendor_quotes_ref ON vendor_quotes(ref); CREATE UNIQUE INDEX IF NOT EXISTS vendor_quotes_token ON vendor_quotes(token);");

const parse = (s, f) => {
  try {
    return JSON.parse(s) ?? f;
  } catch {
    return f;
  }
};

export const PLATFORM_FIELDS = { brandName: 40, tagline: 80, motto: 60, legalName: 100, phone: 30, phone2: 30, email: 120, website: 120, address: 160, pan: 30, vat: 30, footerNote: 120, disclaimer: 600 };
export const PLATFORM_DEFAULTS = { brandName: "Lagan", tagline: "Wedding Marketplace & AI Planner", motto: "Find. Plan. Celebrate." };
/** what a published document ought to carry, and an administrator is warned about when missing */
const PLATFORM_WANTED = ["phone", "email", "website", "address"];
const IDENTITY_FIELDS = { legalName: 100, pan: 30, vat: 30 };
const PLACEHOLDER = /\{\{|\}\}|\[(insert|your|add|enter|todo)\b[^\]]*\]|\bx{4,}\b|lorem ipsum/i;

export function platformSettings() {
  const row = db.prepare("SELECT data FROM platform_settings ORDER BY id DESC LIMIT 1").get();
  return { ...PLATFORM_DEFAULTS, ...parse(row?.data, {}) };
}

const vendorSettingsRow = (userId) => db.prepare("SELECT * FROM vendor_document_settings WHERE user_id = ?").get(userId);

const EFFECTIVE_OPEN = ["sent", "viewed", "revision_requested"];
const effective = (q, today = nepalTodayIso()) => (EFFECTIVE_OPEN.includes(q.status) && q.valid_until && q.valid_until < today ? "expired" : q.status);

const event = (quoteId, userId, action, version = 0, note = "") => db.prepare("INSERT INTO quotation_events (quote_id, user_id, action, version, note, created_at) VALUES (?,?,?,?,?,?)").run(quoteId, userId, action, version, note, now());

const newToken = () => crypto.randomBytes(18).toString("base64url");

function nextReference() {
  const year = Number(nepalTodayIso().slice(0, 4));
  const { last } = db.prepare("INSERT INTO quotation_counters (year, last) VALUES (?, 1) ON CONFLICT(year) DO UPDATE SET last = last + 1 RETURNING last").get(year);
  return `LAG-QTN-${year}-${String(last).padStart(6, "0")}`;
}

const categoryName = (slug, lang) => {
  const c = categories.find((x) => x.slug === slug);
  return c ? (c[`name_${lang}`] ?? c.name_en) : (slug ?? "");
};

/** who is quoting, as of now: the listing, the vendor's document settings and the identity an administrator approved */
function issuerOf(userId, lang) {
  const p = db.prepare("SELECT * FROM vendor_profiles WHERE user_id = ?").get(userId);
  const row = vendorSettingsRow(userId);
  const s = parse(row?.data, {});
  const id = parse(row?.identity, {});
  return {
    name: p?.business_name ?? "",
    category: categoryName(p?.category, lang),
    address: s.address || [p?.address, p?.city && p.city[0].toUpperCase() + p.city.slice(1)].filter(Boolean).join(", "),
    phone: s.phone || p?.phone || "",
    email: s.email || "",
    intro: s.intro || "",
    legalName: id.legalName || "",
    pan: id.pan || "",
    vat: id.vat || "",
  };
}

const customerOf = (enquiryId) => {
  const e = db.prepare("SELECT name, phone, email FROM enquiries WHERE id = ?").get(enquiryId);
  return { name: e?.name ?? "", phone: e?.phone ?? "", email: e?.email ?? "" };
};

/* quotations made before versions existed become version 1, with the letterhead as it is at this start */
function backfill() {
  const old = db.prepare("SELECT * FROM vendor_quotes WHERE version = 0 AND draft IS NULL AND status <> 'draft'").all();
  if (!old.length) return;
  tx(() => {
    for (const q of old) {
      const data = parse(q.data, {});
      const snapshot = { platform: platformSettings(), issuer: issuerOf(q.vendor_user_id, "en"), customer: customerOf(q.enquiry_id) };
      db.prepare("UPDATE vendor_quotes SET ref = ?, token = ?, version = 1, valid_until = ? WHERE id = ?").run(nextReference(), newToken(), data.validUntil ?? "", q.id);
      db.prepare("INSERT OR IGNORE INTO quotation_versions (quote_id, version, data, snapshot, issued_by, issued_at) VALUES (?,?,?,?,?,?)").run(q.id, 1, q.data, JSON.stringify(snapshot), q.vendor_user_id, q.created_at);
    }
  });
}

export function registerQuotes({ route, send, sendBody, need, HttpError, limit, ip, str, long, originOf }) {
  backfill();
  const bad = (code, message) => new HttpError(400, code, message);
  const notFound = () => new HttpError(404, "not_found", "That quotation was not found.");
  const conflict = (message) => new HttpError(409, "wrong_state", message);
  const langOf = (req) => {
    const l = new URL(req.url, "http://x").searchParams.get("lang");
    return ["en", "ne", "hi"].includes(l) ? l : "en";
  };

  const verified = (u) => {
    const p = db.prepare("SELECT business_name, slug, status FROM vendor_profiles WHERE user_id = ?").get(u.id);
    if (p?.status !== "verified") throw new HttpError(403, "not_listed", "Quotations can be sent once your listing is approved.");
    return p;
  };
  const ownEnquiry = (u, id) => {
    const e = db.prepare("SELECT * FROM enquiries WHERE id = ? AND vendor_user_id = ?").get(Number(id), u.id);
    if (!e) throw new HttpError(404, "not_found", "That enquiry was not found.");
    return e;
  };
  const ownQuote = (u, id) => {
    const q = db.prepare("SELECT * FROM vendor_quotes WHERE id = ? AND vendor_user_id = ?").get(Number(id), u.id);
    if (!q) throw notFound();
    return q;
  };
  /** the couple sees a quotation for their own enquiry, once it has been issued */
  const theirQuote = (u, id) => {
    const q = db.prepare("SELECT q.* FROM vendor_quotes q JOIN enquiries e ON e.id = q.enquiry_id WHERE q.id = ? AND e.client_user_id = ? AND q.version > 0").get(Number(id), u.id);
    if (!q) throw notFound();
    return q;
  };
  const anyQuote = (req, id) => {
    const u = need(req, "vendor", "client");
    return { u, q: u.role === "vendor" ? ownQuote(u, id) : theirQuote(u, id) };
  };

  /** the stored shape of a quotation, from untrusted input; who it is from is the server's to say */
  function quoteData(vendor, input) {
    let data;
    try {
      data = clean("quotation", { ...(input && typeof input === "object" ? input : {}), vendor: vendor.business_name, vendorSlug: vendor.slug, status: "received" });
    } catch (e) {
      if (e instanceof FieldError) throw bad("invalid_field", e.message);
      throw e;
    }
    return data;
  }

  /** everything that must be right before a customer is shown a figure */
  function checkIssuable(data) {
    if (!data.items.some((x) => !x.optional)) throw bad("required", "Add at least one line that is part of the total.");
    for (const x of data.items) if ((x.discount ?? 0) > x.qty * x.unitPrice) throw bad("invalid_field", `The discount on "${x.name}" is more than the line itself.`);
    const t = quotationTotals(data);
    if (data.discount > t.subtotal - t.lineDiscounts) throw bad("invalid_field", "The discount is more than the amount it comes off.");
    if (data.taxMode === "rate" && !data.taxPct) throw bad("invalid_field", "Enter the tax rate, or choose another tax treatment.");
    if (data.deposit > t.total) throw bad("invalid_field", "The advance is more than the total.");
    const steps = data.paymentSteps ?? [];
    if (steps.reduce((a, s) => a + s.pct, 0) > 100) throw bad("invalid_field", "The payment percentages add up to more than 100.");
    if (steps.reduce((a, s) => a + s.amount, 0) > t.total) throw bad("invalid_field", "The payment amounts add up to more than the total.");
    if (data.validUntil && data.validUntil < nepalTodayIso()) throw bad("invalid_field", "The validity date has already passed.");
    if (PLACEHOLDER.test(JSON.stringify(data))) throw bad("placeholder", "Something still reads like a placeholder, such as {{name}} or [insert …]. Fill it in before issuing.");
  }

  function insertDraft(u, enquiryId, data) {
    const r = db.prepare("INSERT INTO vendor_quotes (enquiry_id, vendor_user_id, data, draft, status, created_at, updated_at) VALUES (?,?,?,?,'draft',?,?)").run(enquiryId, u.id, JSON.stringify(data), JSON.stringify(data), now(), now());
    const id = Number(r.lastInsertRowid);
    event(id, u.id, "draft");
    return id;
  }

  function issue(u, q) {
    if (q.status === "accepted") throw conflict("An accepted quotation cannot be changed. Make a new one.");
    if (q.status === "withdrawn") throw conflict("This quotation was withdrawn. Duplicate it instead.");
    const draft = parse(q.draft, null);
    if (!draft) throw conflict("There are no changes to issue.");
    // a draft saved long ago is checked again as it goes out
    const data = quoteData(verified(u), draft);
    if (data.taxMode === "") data.taxMode = data.taxPct > 0 ? "rate" : "pending";
    checkIssuable(data);
    const snapshot = { platform: platformSettings(), issuer: issuerOf(u.id, "en"), customer: customerOf(q.enquiry_id) };
    tx(() => {
      const version = q.version + 1;
      const json = JSON.stringify(data);
      db.prepare("INSERT INTO quotation_versions (quote_id, version, data, snapshot, issued_by, issued_at) VALUES (?,?,?,?,?,?)").run(q.id, version, json, JSON.stringify(snapshot), u.id, now());
      db.prepare("UPDATE vendor_quotes SET data = ?, draft = NULL, status = 'sent', version = ?, ref = COALESCE(ref, ?), token = COALESCE(token, ?), valid_until = ?, updated_at = ? WHERE id = ?").run(json, version, q.ref ?? nextReference(), newToken(), data.validUntil, now(), q.id);
      db.prepare("UPDATE enquiries SET status = 'replied' WHERE id = ? AND status = 'new'").run(q.enquiry_id);
      event(q.id, u.id, version === 1 ? "issued" : "revised", version);
    });
    audit(u.id, null, "quotation.issue", `${q.id}`);
  }

  const versionsOf = (id) => db.prepare("SELECT version, issued_at AS issuedAt, data FROM quotation_versions WHERE quote_id = ? ORDER BY version DESC").all(id).map((v) => ({ version: v.version, issuedAt: v.issuedAt, total: quotationTotals(parse(v.data, { items: [] })).total }));

  function shape(q, role) {
    const draft = parse(q.draft, null);
    const data = q.version ? parse(q.data, {}) : (draft ?? parse(q.data, {}));
    const note = db.prepare("SELECT note FROM quotation_events WHERE quote_id = ? AND action IN ('revision_requested','declined') ORDER BY id DESC LIMIT 1").get(q.id)?.note ?? "";
    const e = db.prepare("SELECT name, phone, email, event_date, guests FROM enquiries WHERE id = ?").get(q.enquiry_id);
    return {
      id: q.id,
      enquiryId: q.enquiry_id,
      ref: q.ref ?? "",
      version: q.version,
      // the old two words are kept for what the browser already understands
      status: effective(q),
      createdAt: q.created_at,
      updatedAt: q.updated_at,
      validUntil: q.valid_until,
      quotation: data,
      total: quotationTotals(data).total,
      note,
      verifyToken: q.token ?? "",
      ...(role === "vendor" ? { draft, customer: { name: e?.name ?? "", phone: e?.phone ?? "", email: e?.email ?? "", eventDate: e?.event_date ?? "", guests: e?.guests ?? 0 } } : {}),
    };
  }
  const one = (id, role) => shape(db.prepare("SELECT * FROM vendor_quotes WHERE id = ?").get(id), role);

  /* ----- the vendor ----- */

  route("GET", "/api/vendor/quotes", async (req, res) => {
    const u = need(req, "vendor");
    send(res, 200, { quotes: db.prepare("SELECT * FROM vendor_quotes WHERE vendor_user_id = ? ORDER BY id DESC LIMIT 500").all(u.id).map((q) => shape(q, "vendor")) });
  });

  route("POST", "/api/vendor/enquiries/:id/quotations", async (req, res, body, params) => {
    const u = need(req, "vendor");
    limit(`quote|${u.id}`, 120, 3600_000);
    const enquiry = ownEnquiry(u, params.id);
    const data = quoteData(verified(u), body.data);
    const id = tx(() => insertDraft(u, enquiry.id, data));
    send(res, 201, { quote: one(id, "vendor") });
  });

  /* make and issue in one step */
  route("POST", "/api/vendor/enquiries/:id/quote", async (req, res, body, params) => {
    const u = need(req, "vendor");
    limit(`quote|${u.id}`, 120, 3600_000);
    const enquiry = ownEnquiry(u, params.id);
    const data = quoteData(verified(u), body.data);
    if (!data.items.length) throw bad("required", "Add at least one line.");
    checkIssuable(data);
    const id = tx(() => insertDraft(u, enquiry.id, data));
    issue(u, ownQuote(u, id));
    // only someone who asked while signed in can see it here
    send(res, 201, { quote: one(id, "vendor"), visibleToClient: Boolean(enquiry.client_user_id) });
  });

  route("PUT", "/api/vendor/quotes/:id", async (req, res, body, params) => {
    const u = need(req, "vendor");
    limit(`quotesave|${u.id}`, 600, 3600_000);
    const q = ownQuote(u, params.id);
    if (q.status === "accepted") throw conflict("An accepted quotation cannot be changed. Make a new one.");
    if (q.status === "withdrawn") throw conflict("This quotation was withdrawn. Duplicate it instead.");
    const data = quoteData(verified(u), body.data);
    const json = JSON.stringify(data);
    db.prepare(`UPDATE vendor_quotes SET draft = ?, ${q.version ? "" : "data = ?, "}updated_at = ? WHERE id = ?`).run(...[json, ...(q.version ? [] : [json]), now(), q.id]);
    send(res, 200, { quote: one(q.id, "vendor") });
  });

  route("DELETE", "/api/vendor/quotes/:id/draft", async (req, res, _body, params) => {
    const u = need(req, "vendor");
    const q = ownQuote(u, params.id);
    if (!q.version) db.prepare("DELETE FROM vendor_quotes WHERE id = ?").run(q.id);
    else db.prepare("UPDATE vendor_quotes SET draft = NULL, updated_at = ? WHERE id = ?").run(now(), q.id);
    send(res, 200, { ok: true });
  });

  route("POST", "/api/vendor/quotes/:id/issue", async (req, res, _body, params) => {
    const u = need(req, "vendor");
    limit(`quote|${u.id}`, 120, 3600_000);
    const q = ownQuote(u, params.id);
    issue(u, q);
    send(res, 200, { quote: one(q.id, "vendor"), visibleToClient: Boolean(db.prepare("SELECT client_user_id FROM enquiries WHERE id = ?").get(q.enquiry_id)?.client_user_id) });
  });

  route("POST", "/api/vendor/quotes/:id/duplicate", async (req, res, body, params) => {
    const u = need(req, "vendor");
    limit(`quote|${u.id}`, 120, 3600_000);
    const q = ownQuote(u, params.id);
    const enquiry = ownEnquiry(u, body.enquiryId ?? q.enquiry_id);
    const data = quoteData(verified(u), { ...parse(q.draft ?? q.data, {}), validUntil: "" });
    const id = tx(() => insertDraft(u, enquiry.id, data));
    send(res, 201, { quote: one(id, "vendor") });
  });

  /* withdrawn, not erased: the couple may already have read it. A draft nobody has seen is simply removed */
  route("DELETE", "/api/vendor/quotes/:id", async (req, res, _body, params) => {
    const u = need(req, "vendor");
    const q = ownQuote(u, params.id);
    if (!q.version) db.prepare("DELETE FROM vendor_quotes WHERE id = ?").run(q.id);
    else {
      if (q.status === "accepted") throw conflict("The customer has accepted this quotation. Speak with them about cancelling.");
      db.prepare("UPDATE vendor_quotes SET status = 'withdrawn', draft = NULL, updated_at = ? WHERE id = ?").run(now(), q.id);
      event(q.id, u.id, "withdrawn", q.version);
    }
    send(res, 200, { ok: true });
  });

  /* a new check link; the one printed on earlier copies stops working */
  route("POST", "/api/vendor/quotes/:id/link", async (req, res, _body, params) => {
    const u = need(req, "vendor");
    const q = ownQuote(u, params.id);
    if (!q.version) throw conflict("A draft has no link yet.");
    db.prepare("UPDATE vendor_quotes SET token = ? WHERE id = ?").run(newToken(), q.id);
    event(q.id, u.id, "link_renewed", q.version);
    send(res, 200, { quote: one(q.id, "vendor") });
  });

  /* ----- the couple ----- */

  route("GET", "/api/client/quotes", async (req, res) => {
    const u = need(req, "client");
    send(res, 200, { quotes: db.prepare("SELECT q.* FROM vendor_quotes q JOIN enquiries e ON e.id = q.enquiry_id WHERE e.client_user_id = ? AND q.version > 0 ORDER BY q.id DESC LIMIT 200").all(u.id).map((q) => shape(q, "client")) });
  });

  route("POST", "/api/client/quotes/:id/view", async (req, res, _body, params) => {
    const u = need(req, "client");
    const q = theirQuote(u, params.id);
    if (q.status === "sent") {
      db.prepare("UPDATE vendor_quotes SET status = 'viewed' WHERE id = ?").run(q.id);
      event(q.id, u.id, "viewed", q.version);
    }
    send(res, 200, { quote: one(q.id, "client") });
  });

  route("POST", "/api/client/quotes/:id/respond", async (req, res, body, params) => {
    const u = need(req, "client");
    limit(`respond|${u.id}`, 40, 3600_000);
    const q = theirQuote(u, params.id);
    const state = effective(q);
    if (state === "expired") throw conflict("This quotation has expired. Ask the vendor for a new one.");
    if (!EFFECTIVE_OPEN.includes(state)) throw conflict("This quotation is no longer open.");
    // the answer must be about the version on the screen, not one issued since
    if (Number(body.version) !== q.version) throw conflict("The vendor has issued a newer version. Open it before you answer.");
    const note = long(body.note, 500);
    let status;
    if (body.action === "accept") {
      if (body.confirm !== true) throw bad("required", "Confirm that you accept this quotation.");
      status = "accepted";
    } else if (body.action === "decline") status = "declined";
    else if (body.action === "changes") {
      if (note.length < 3) throw bad("required", "Say what should change.");
      status = "revision_requested";
    } else throw bad("invalid_field", "Choose what to do.");
    tx(() => {
      db.prepare(`UPDATE vendor_quotes SET status = ?, ${status === "accepted" ? "draft = NULL, " : ""}updated_at = ? WHERE id = ?`).run(status, now(), q.id);
      event(q.id, u.id, status, q.version, note);
    });
    send(res, 200, { quote: one(q.id, "client") });
  });

  /* ----- reading, previewing and downloading ----- */

  route("GET", "/api/quotes/:id", async (req, res, _body, params) => {
    const { u, q } = anyQuote(req, params.id);
    const events = db.prepare("SELECT action, version, note, created_at AS at FROM quotation_events WHERE quote_id = ? ORDER BY id").all(q.id);
    send(res, 200, { quote: shape(q, u.role), versions: versionsOf(q.id), events: u.role === "vendor" ? events : events.filter((e) => e.action !== "draft") });
  });

  /** the page for one version; version 0 is the vendor's unissued draft */
  function page(req, q, role, wanted, lang, { fonts = "" } = {}) {
    const draft = parse(q.draft, null);
    let version = wanted ?? (q.version || 0);
    if (version === 0) {
      if (role !== "vendor" || !draft) throw notFound();
      return {
        reference: q.ref ?? "",
        version: 0,
        html: quotationHtml({ lang, q: draft, platform: platformSettings(), issuer: issuerOf(q.vendor_user_id, lang), customer: customerOf(q.enquiry_id), reference: q.ref ?? "", version: q.version + 1, issuedAt: "", issuedBy: "", state: "draft", fonts }),
      };
    }
    const v = db.prepare("SELECT * FROM quotation_versions WHERE quote_id = ? AND version = ?").get(q.id, version);
    if (!v) throw notFound();
    const snap = parse(v.snapshot, {});
    const latest = version === q.version;
    const state = !latest ? "superseded" : q.status === "withdrawn" ? "withdrawn" : effective(q) === "expired" ? "expired" : "";
    const accepted = latest && q.status === "accepted" ? db.prepare("SELECT created_at AS at FROM quotation_events WHERE quote_id = ? AND action = 'accepted' ORDER BY id DESC LIMIT 1").get(q.id)?.at : "";
    return {
      reference: q.ref,
      version,
      html: quotationHtml({
        lang,
        q: parse(v.data, {}),
        platform: snap.platform ?? platformSettings(),
        issuer: { ...snap.issuer, category: categoryName(db.prepare("SELECT category FROM vendor_profiles WHERE user_id = ?").get(q.vendor_user_id)?.category, lang) },
        customer: snap.customer ?? {},
        reference: q.ref,
        version,
        issuedAt: v.issued_at,
        issuedBy: snap.issuer?.name ?? "",
        state,
        acceptedAt: accepted ?? "",
        verifyUrl: `${originOf(req)}/${lang}/quotation/verify/${q.token}`,
        fonts,
      }),
    };
  }

  const wantedVersion = (req) => {
    const v = new URL(req.url, "http://x").searchParams.get("version");
    return v === null ? undefined : Number(v);
  };

  route("GET", "/api/quotes/:id/html", async (req, res, _body, params) => {
    const { u, q } = anyQuote(req, params.id);
    limit(`preview|${u.id}`, 600, 3600_000);
    send(res, 200, { html: page(req, q, u.role, wantedVersion(req), langOf(req)).html });
  });

  /* what a quotation not yet saved would look like */
  route("POST", "/api/vendor/quotation-preview", async (req, res, body) => {
    const u = need(req, "vendor");
    limit(`preview|${u.id}`, 600, 3600_000);
    const enquiry = ownEnquiry(u, body.enquiryId);
    const lang = ["en", "ne", "hi"].includes(body.lang) ? body.lang : "en";
    const data = quoteData(verified(u), body.data);
    send(res, 200, { html: quotationHtml({ lang, q: data, platform: platformSettings(), issuer: issuerOf(u.id, lang), customer: customerOf(enquiry.id), reference: "", version: 1, issuedAt: "", issuedBy: "", state: "draft" }) });
  });

  async function sendPdf(req, res, html, name) {
    let pdf;
    try {
      pdf = await htmlToPdf(html);
    } catch (e) {
      if (e instanceof PdfUnavailable) {
        console.error("PDF:", e.message);
        throw new HttpError(503, "pdf_unavailable", "The PDF could not be made just now. Use Print on the preview and choose “Save as PDF”.");
      }
      throw e;
    }
    sendBody(req, res, 200, { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${name}.pdf"`, "Cache-Control": "private, no-store" }, pdf);
  }

  route("GET", "/api/quotes/:id/pdf", async (req, res, _body, params) => {
    const { u, q } = anyQuote(req, params.id);
    limit(`pdf|${u.id}`, 60, 3600_000);
    const lang = langOf(req);
    const made = page(req, q, u.role, wantedVersion(req), lang, { fonts: fontFaces() });
    const name = made.version ? quotationFileName(made.reference, made.version) : `Lagan_Quotation_Draft_${q.id}`;
    await sendPdf(req, res, made.html, name);
    db.prepare("INSERT INTO document_log (user_id, kind, ref, version, lang, created_at) VALUES (?,?,?,?,?,?)").run(u.id, "quotation", made.reference || `draft-${q.id}`, made.version, lang, now());
  });

  /* ----- anyone holding the link on a printed copy: no names, amounts or contacts of the customer ----- */

  route("GET", "/api/quotation-verification/:token", async (req, res, _body, params) => {
    limit(`verify|${ip(req)}`, 60, 3600_000);
    const q = /^[\w-]{20,40}$/.test(params.token) ? db.prepare("SELECT * FROM vendor_quotes WHERE token = ? AND version > 0").get(params.token) : null;
    if (!q) throw new HttpError(404, "not_found", "No document matches this link. It may have been withdrawn from checking.");
    const v = db.prepare("SELECT issued_at, snapshot FROM quotation_versions WHERE quote_id = ? AND version = ?").get(q.id, q.version);
    send(res, 200, { reference: q.ref, vendor: parse(v.snapshot, {}).issuer?.name ?? "", issuedAt: v.issued_at, version: q.version, validUntil: q.valid_until, status: effective(q) === "viewed" ? "sent" : effective(q), type: "vendor_quotation" });
  });

  /* ----- the letterhead ----- */

  const platformMissing = (s) => PLATFORM_WANTED.filter((f) => !s[f]);

  route("GET", "/api/admin/document-settings", async (req, res) => {
    need(req, "admin");
    const settings = platformSettings();
    send(res, 200, {
      settings,
      missing: platformMissing(settings),
      history: db.prepare("SELECT s.id, s.created_at AS at, u.name AS by FROM platform_settings s LEFT JOIN users u ON u.id = s.user_id ORDER BY s.id DESC LIMIT 20").all(),
      pending: db
        .prepare("SELECT d.user_id AS userId, d.identity, d.identity_pending AS pending, p.business_name AS business FROM vendor_document_settings d LEFT JOIN vendor_profiles p ON p.user_id = d.user_id WHERE d.identity_pending <> '' ORDER BY d.updated_at")
        .all()
        .map((r) => ({ userId: r.userId, business: r.business ?? "", current: parse(r.identity, {}), wanted: parse(r.pending, {}) })),
    });
  });

  route("PUT", "/api/admin/document-settings", async (req, res, body) => {
    const u = need(req, "admin");
    const next = {};
    for (const [field, max] of Object.entries(PLATFORM_FIELDS)) next[field] = field === "disclaimer" ? long(body[field], max) : str(body[field] ?? "", max);
    if (PLACEHOLDER.test(JSON.stringify(next))) throw bad("placeholder", "Something still reads like a placeholder. Enter the real detail or leave it empty.");
    db.prepare("INSERT INTO platform_settings (data, user_id, created_at) VALUES (?,?,?)").run(JSON.stringify(next), u.id, now());
    audit(u.id, null, "documents.settings", "platform");
    const settings = platformSettings();
    send(res, 200, { settings, missing: platformMissing(settings) });
  });

  route("POST", "/api/admin/document-identity/:userId", async (req, res, body, params) => {
    const u = need(req, "admin");
    const row = vendorSettingsRow(Number(params.userId));
    if (!row?.identity_pending) throw new HttpError(404, "not_found", "Nothing is waiting for that vendor.");
    db.prepare("UPDATE vendor_document_settings SET identity = ?, identity_pending = '' WHERE user_id = ?").run(body.approve === true ? row.identity_pending : row.identity, row.user_id);
    audit(u.id, null, body.approve === true ? "documents.identity_approve" : "documents.identity_reject", `${row.user_id}`);
    send(res, 200, { ok: true });
  });

  const vendorSettings = (userId) => {
    const row = vendorSettingsRow(userId);
    return { settings: parse(row?.data, {}), identity: parse(row?.identity, {}), pending: parse(row?.identity_pending, null) };
  };

  route("GET", "/api/vendor/document-settings", async (req, res) => {
    const u = need(req, "vendor");
    send(res, 200, vendorSettings(u.id));
  });

  route("PUT", "/api/vendor/document-settings", async (req, res, body) => {
    const u = need(req, "vendor");
    limit(`docset|${u.id}`, 60, 3600_000);
    let checked;
    try {
      // the same limits as a quotation's own fields
      checked = clean("quotation", { vendor: "-", terms: body.terms, cancellation: body.cancellation, inclusions: body.inclusions, exclusions: body.exclusions, paymentSteps: body.paymentSteps, taxMode: body.taxMode, taxPct: body.taxPct, taxLabel: body.taxLabel, representative: body.representative, representativeRole: body.representativeRole });
    } catch (e) {
      if (e instanceof FieldError) throw bad("invalid_field", e.message);
      throw e;
    }
    const validityDays = body.validityDays === "" || body.validityDays === undefined ? 0 : Number(body.validityDays);
    if (!Number.isInteger(validityDays) || validityDays < 0 || validityDays > 365) throw bad("invalid_field", "Validity must be between 0 and 365 days.");
    const data = {
      intro: long(body.intro, 600), phone: str(body.phone ?? "", 30), email: str(body.email ?? "", 120), address: str(body.address ?? "", 160), validityDays,
      terms: checked.terms, cancellation: checked.cancellation, inclusions: checked.inclusions, exclusions: checked.exclusions, paymentSteps: checked.paymentSteps,
      taxMode: checked.taxMode, taxPct: checked.taxPct, taxLabel: checked.taxLabel, representative: checked.representative, representativeRole: checked.representativeRole,
    };
    const identity = {};
    for (const [field, max] of Object.entries(IDENTITY_FIELDS)) identity[field] = str(body[field] ?? "", max);
    const row = vendorSettingsRow(u.id);
    const current = parse(row?.identity, {});
    // legal name and tax numbers appear on documents only after an administrator has looked at them; removing them needs no check
    const empty = Object.values(identity).every((v) => !v);
    const changed = Object.keys(IDENTITY_FIELDS).some((f) => (current[f] ?? "") !== identity[f]);
    db.prepare("INSERT INTO vendor_document_settings (user_id, data, identity, identity_pending, updated_at) VALUES (?,?,'{}',?,?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, identity_pending = excluded.identity_pending, updated_at = excluded.updated_at").run(u.id, JSON.stringify(data), changed && !empty ? JSON.stringify(identity) : "", now());
    if (changed && empty) db.prepare("UPDATE vendor_document_settings SET identity = '{}' WHERE user_id = ?").run(u.id);
    send(res, 200, vendorSettings(u.id));
  });

  return { sendPdf };
}

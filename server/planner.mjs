/**
 * The wedding planner API: the couple's wedding and its records, family access, guest RSVP links, venue details,
 * the price guide's verified records and the admin research queue.
 *
 * Every wedding route resolves the signed-in user's role in that wedding first; what a role may read or write comes
 * from src/planner/permissions.ts. Every stored field goes through src/planner/schema.ts. All money is integer paisa.
 */
import crypto from "node:crypto";
import "./planner-db.mjs";
import { documentsFor } from "./documents.mjs";
import { CATEGORIES, db, now, tx } from "./db.mjs";
import { BUSINESS_COLUMNS, GUEST_COLUMNS, guestKey } from "../src/planner/csv.ts";
import { generatePlan, nepalTodayIso, planningDate } from "../src/planner/generate.ts";
import { cleanVenueProfile } from "../src/planner/packages.ts";
import { COMMENTABLE, canEditWedding, canManageMembers, canRead, canSeeContacts, canSeeFinance, canWrite, redactGuest } from "../src/planner/permissions.ts";
import { clean, cleanAllocation, cleanAnswers, DIETS, FieldError, isDate, MAX_MONEY } from "../src/planner/schema.ts";
import { KINDS, MEMBER_ROLES, VENUE_TYPES } from "../src/planner/types.ts";
import { FACILITIES } from "../src/planner/venues.ts";

export const LIMITS = { guest: 3000, other: 1000, importRows: 500, members: 20, inviteDays: 7 };
export const PRICE_STATUSES = ["draft", "research_pending", "source_located", "confirmation_pending", "vendor_confirmed", "published_source", "expired", "archived"];
export const RESEARCH_STATUSES = ["draft", "research_pending", "source_located", "confirmation_pending", "vendor_confirmed", "expired", "archived"];
/** the only price records the public sees: published, with a checked basis, not past their validity date */
const PUBLIC_PRICE_STATUSES = ["vendor_confirmed", "published_source"];
const TAX_STATUSES = ["unknown", "included", "excluded"];
export const PRICE_UNITS = ["per_plate", "per_guest", "per_package", "per_event", "per_hour", "per_night", "rental", "from"];

const parse = (s, f) => {
  try {
    return JSON.parse(s);
  } catch {
    return f;
  }
};
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const secret = () => crypto.randomBytes(18).toString("base64url");

export function audit(userId, weddingId, action, detail = "") {
  db.prepare("INSERT INTO audit_logs (user_id, wedding_id, action, detail, created_at) VALUES (?,?,?,?,?)").run(userId ?? null, weddingId ?? null, action, String(detail).slice(0, 300), now());
}

/* ---------- venue details ---------- */

/** a venue vendor's own facts, in the shape the public Vendor record's `attributes` carries */
export function venueAttributes(userId) {
  const row = db.prepare("SELECT data, price_updated_at FROM venue_details WHERE user_id = ?").get(userId);
  if (!row) return {};
  const { profile: _profile, ...out } = parse(row.data, {});
  if (row.price_updated_at) out.price_updated = Number(row.price_updated_at.slice(0, 10).replace(/-/g, ""));
  return out;
}

/** the venue's halls, menus and landmark, which are lists and words rather than searchable figures */
export function venueProfile(userId) {
  const row = db.prepare("SELECT data FROM venue_details WHERE user_id = ?").get(userId);
  return cleanVenueProfile(row ? parse(row.data, {}).profile : null);
}

const PRICE_KEYS = ["per_plate_from", "per_plate_to", "rental"];

function cleanVenueDetails(body, HttpError) {
  const out = {};
  const number = (key, max) => {
    const v = body[key];
    if (v === undefined || v === null || v === "" || v === 0) return;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0 || n > max) throw new HttpError(400, "invalid_field", `${key} must be a whole number between 0 and ${max}.`);
    out[key] = n;
  };
  number("capacity", 20_000);
  number("floating", 30_000);
  for (const k of PRICE_KEYS) number(k, MAX_MONEY);
  if (out.per_plate_to && out.per_plate_from && out.per_plate_to < out.per_plate_from) throw new HttpError(400, "invalid_field", "The highest plate price is lower than the lowest.");
  // a facility is yes, no, or left unsaid (absent): never assumed
  for (const f of FACILITIES) if (typeof body.facilities?.[f] === "boolean") out[f] = body.facilities[f];
  for (const t of VENUE_TYPES) if (Array.isArray(body.types) && body.types.includes(t)) out[`type_${t}`] = true;
  try {
    out.profile = cleanVenueProfile(body.profile);
  } catch (e) {
    throw new HttpError(400, "invalid_field", e.message);
  }
  return out;
}

/** names of this vendor's packages an administrator has taken down for review */
export const heldPackages = (userId) => new Set(db.prepare("SELECT name FROM package_holds WHERE user_id = ?").all(userId).map((r) => r.name));

/* ---------- wedding records ---------- */

const rowToItem = (r) => ({ ...parse(r.data, {}), id: String(r.id), ...(r.kind === "guest" && r.token ? { rsvpToken: r.token } : {}) });
const itemsOf = (weddingId, kind) => db.prepare("SELECT * FROM wedding_items WHERE wedding_id = ? AND kind = ? ORDER BY id").all(weddingId, kind).map(rowToItem);

function insertItem(weddingId, kind, data) {
  const token = kind === "guest" ? secret() : null;
  const r = db.prepare("INSERT INTO wedding_items (wedding_id, kind, data, token, created_at, updated_at) VALUES (?,?,?,?,?,?)").run(weddingId, kind, JSON.stringify(data), token, now(), now());
  return rowToItem({ id: r.lastInsertRowid, kind, data: JSON.stringify(data), token });
}

const saveItem = (id, data) => db.prepare("UPDATE wedding_items SET data = ?, updated_at = ? WHERE id = ?").run(JSON.stringify(data), now(), id);

const touch = (weddingId) => db.prepare("UPDATE weddings SET updated_at = ? WHERE id = ?").run(now(), weddingId);

export const weddingShape = (w) => ({ id: w.id, answers: cleanAnswers(parse(w.answers, {})), allocation: parse(w.allocation, {}), sample: !!w.is_sample, updatedAt: w.updated_at });

/** the weddings this user belongs to, their own first */
export function membershipsOf(userId) {
  return db
    .prepare(
      `SELECT w.*, 'owner' AS member_role FROM weddings w WHERE w.owner_id = ?
       UNION ALL
       SELECT w.*, m.role AS member_role FROM wedding_members m JOIN weddings w ON w.id = m.wedding_id WHERE m.user_id = ?`,
    )
    .all(userId, userId);
}

/* money and private numbers inside records that every role may otherwise read */
const MONEY_FIELDS = { stay: ["nightly"], trip: ["price"], menu: ["perPlate"] };
function redact(role, kind, item) {
  let out = kind === "guest" ? redactGuest(role, item) : item;
  if (!canSeeFinance(role)) for (const f of MONEY_FIELDS[kind] ?? []) out = { ...out, [f]: 0 };
  if (kind === "trip" && !canSeeContacts(role)) out = { ...out, driverPhone: "" };
  return out;
}

/** the wedding's records this role may see */
export function collectionsFor(weddingId, role) {
  const out = {};
  for (const kind of KINDS) {
    if (!canRead(role, kind)) out[kind] = [];
    else out[kind] = itemsOf(weddingId, kind).map((x) => redact(role, kind, x));
  }
  // a comment shows only to someone who can read the record it is on
  const readable = new Set(COMMENTABLE.flatMap((k) => out[k].map((x) => x.id)));
  out.comment = out.comment.filter((c) => readable.has(c.itemId));
  return out;
}

/** creates the wedding with the deterministic plan's events, checklist and budget split */
export function createWedding(ownerId, answers, lang, { sample = false } = {}) {
  const plan = generatePlan(answers, lang, nepalTodayIso());
  return tx(() => {
    const r = db.prepare("INSERT INTO weddings (owner_id, answers, allocation, is_sample, created_at, updated_at) VALUES (?,?,?,?,?,?)").run(ownerId, JSON.stringify(answers), JSON.stringify(plan.allocation), sample ? 1 : 0, now(), now());
    const id = Number(r.lastInsertRowid);
    for (const e of plan.events) insertItem(id, "event", clean("event", e));
    for (const t of plan.checklist) insertItem(id, "task", clean("task", t));
    return id;
  });
}

/** keeps the account's wedding date (used by the existing dashboard and enquiry forms) in step with the planner */
function syncAccountDate(ownerId, answers) {
  if (answers.dateMode === "exact" && answers.date) db.prepare("UPDATE users SET wedding_date = ? WHERE id = ?").run(answers.date, ownerId);
}

export function registerPlanner({ route, send, need, HttpError, limit, ip, str, long }) {
  const bad = (code, message) => new HttpError(400, code, message);

  /** runs validation from the shared schema, turning its errors into a 400 the form can show */
  const valid = (fn) => {
    try {
      return fn();
    } catch (e) {
      if (e instanceof FieldError) {
        const err = bad("invalid_field", e.message);
        err.field = e.field;
        throw err;
      }
      throw e;
    }
  };

  const lang = (v) => (["en", "ne", "hi"].includes(v) ? v : "en");

  /** the signed-in client's role in a wedding; a wedding they do not belong to does not exist for them */
  function access(req, wid) {
    const u = need(req, "client");
    const w = membershipsOf(u.id).find((x) => x.id === Number(wid));
    if (!w) throw new HttpError(404, "not_found", "That wedding was not found.");
    return { u, w, role: w.member_role };
  }

  const kindOf = (k) => {
    if (!KINDS.includes(k)) throw new HttpError(404, "not_found", "No such record type.");
    return k;
  };

  const findItem = (weddingId, kind, id) => {
    const row = db.prepare("SELECT * FROM wedding_items WHERE id = ? AND wedding_id = ? AND kind = ?").get(Number(id), weddingId, kind);
    if (!row) throw new HttpError(404, "not_found", "That record was not found.");
    return row;
  };

  /** every reference a record makes must point at a record of this same wedding */
  function checkRefs(weddingId, kind, data) {
    const exists = (refKind, id) => !id || Boolean(db.prepare("SELECT 1 FROM wedding_items WHERE id = ? AND wedding_id = ? AND kind = ?").get(Number(id), weddingId, refKind));
    const need_ = (refKind, id) => {
      if (!exists(refKind, id)) throw bad("invalid_reference", `That ${refKind} is not part of this wedding.`);
    };
    if (kind === "expense") {
      need_("event", data.eventId);
      need_("expense", data.includedIn);
    }
    if (kind === "payment") need_("expense", data.expenseId);
    if (kind === "task" || kind === "menu") need_("event", data.eventId);
    if (kind === "guest") {
      need_("table", data.tableId);
      for (const id of data.events) need_("event", id);
    }
  }

  /** the commented record must be one of this wedding's that this role can read; anything else reads as not there */
  function commentTarget(weddingId, role, itemId) {
    const row = db.prepare("SELECT kind FROM wedding_items WHERE id = ? AND wedding_id = ?").get(Number(itemId), weddingId);
    if (!row || !COMMENTABLE.includes(row.kind) || !canRead(role, row.kind)) throw bad("invalid_reference", "That record is not part of this wedding.");
  }

  /** a comment is changed or removed by the person who wrote it, or by the couple and their planner */
  function ownComment(u, role, weddingId, comment) {
    commentTarget(weddingId, role, comment.itemId);
    if (comment.authorId !== u.id && !canEditWedding(role)) throw new HttpError(403, "forbidden", "Only the person who wrote it can change this comment.");
  }

  const decided = (d) => d === "approved" || d === "rejected";

  function checkRules(kind, data) {
    if (kind === "payment" && data.refunded > data.amount) throw bad("invalid_field", "The refund is larger than the payment.");
    if (kind === "stay" && data.checkIn && data.checkOut && data.checkOut < data.checkIn) throw bad("invalid_field", "Check-out is before check-in.");
    if (kind === "guest" && data.attending > data.party) data.attending = data.party;
  }

  /* ----- the wedding ----- */

  route("GET", "/api/wedding", async (req, res) => {
    const u = need(req, "client");
    const list = membershipsOf(u.id);
    const wanted = Number(new URL(req.url, "http://x").searchParams.get("id"));
    const w = list.find((x) => x.id === wanted) ?? list[0];
    const memberships = list.map((x) => {
      const a = parse(x.answers, {});
      return { id: x.id, role: x.member_role, title: [a.brideName, a.groomName].filter(Boolean).join(" & ") };
    });
    if (!w) return send(res, 200, { wedding: null, role: null, members: [], items: null, memberships });
    const role = w.member_role;
    const owner = db.prepare("SELECT id, name FROM users WHERE id = ?").get(w.owner_id);
    const members = [
      { userId: owner.id, name: owner.name, role: "owner", you: owner.id === u.id },
      ...db.prepare("SELECT u.id, u.name, m.role FROM wedding_members m JOIN users u ON u.id = m.user_id WHERE m.wedding_id = ? ORDER BY m.created_at").all(w.id).map((m) => ({ userId: m.id, name: m.name, role: m.role, you: m.id === u.id })),
    ];
    const wedding = weddingShape(w);
    // money is private to the roles that handle it, including the total budget
    if (!canRead(role, "expense")) {
      wedding.allocation = {};
      wedding.answers = { ...wedding.answers, budget: 0, brideContribution: 0, groomContribution: 0 };
    }
    send(res, 200, { wedding, role, members, items: collectionsFor(w.id, role), documents: documentsFor(w.id, role), memberships });
  });

  route("POST", "/api/wedding", async (req, res, body) => {
    const u = need(req, "client");
    limit(`wedding-create|${u.id}`, 10, 3600_000);
    if (db.prepare("SELECT 1 FROM weddings WHERE owner_id = ?").get(u.id)) throw new HttpError(409, "wedding_exists", "You already have a wedding plan. Open it to make changes.");
    const answers = valid(() => cleanAnswers(body.answers));
    const id = createWedding(u.id, answers, lang(body.lang));
    syncAccountDate(u.id, answers);
    audit(u.id, id, "wedding.create");
    send(res, 201, { id });
  });

  route("PATCH", "/api/wedding/:wid", async (req, res, body, params) => {
    const { u, w, role } = access(req, params.wid);
    if (!canEditWedding(role)) throw new HttpError(403, "forbidden", "Your role cannot change the wedding details.");
    const current = parse(w.answers, {});
    const answers = body.answers ? valid(() => cleanAnswers({ ...current, ...body.answers })) : current;
    const allocation = body.allocation ? valid(() => cleanAllocation(body.allocation)) : parse(w.allocation, {});
    db.prepare("UPDATE weddings SET answers = ?, allocation = ?, updated_at = ? WHERE id = ?").run(JSON.stringify(answers), JSON.stringify(allocation), now(), w.id);
    if (body.answers) syncAccountDate(w.owner_id, answers);
    audit(u.id, w.id, "wedding.update", Object.keys(body.answers ?? {}).join(",") || "allocation");
    send(res, 200, { ok: true });
  });

  route("DELETE", "/api/wedding/:wid", async (req, res, body, params) => {
    const { u, w, role } = access(req, params.wid);
    if (role !== "owner") throw new HttpError(403, "forbidden", "Only the owner can delete this wedding plan.");
    if (body.confirm !== "delete") throw bad("confirm", "Confirm that you want to delete the whole plan.");
    db.prepare("DELETE FROM weddings WHERE id = ?").run(w.id);
    audit(u.id, w.id, "wedding.delete");
    send(res, 200, { ok: true });
  });

  /* ----- records ----- */

  route("POST", "/api/wedding/:wid/items/:kind", async (req, res, body, params) => {
    const { u, w, role } = access(req, params.wid);
    const kind = kindOf(params.kind);
    if (!canWrite(role, kind)) throw new HttpError(403, "forbidden", "Your role cannot add this.");
    limit(`items|${u.id}`, 600, 600_000);
    const count = db.prepare("SELECT COUNT(*) AS n FROM wedding_items WHERE wedding_id = ? AND kind = ?").get(w.id, kind).n;
    if (count >= (kind === "guest" ? LIMITS.guest : LIMITS.other)) throw new HttpError(409, "limit", "This wedding has reached the limit for that list.");
    // a role that cannot see an amount cannot set it either
    const input = { ...(body.data && typeof body.data === "object" ? body.data : {}) };
    if (!canSeeFinance(role)) for (const f of MONEY_FIELDS[kind] ?? []) delete input[f];
    const data = valid(() => clean(kind, input));
    if (kind === "comment") {
      commentTarget(w.id, role, data.itemId);
      data.author = u.name;
      data.authorId = u.id;
    }
    if (kind === "shortlist" && decided(data.decision)) {
      if (!canEditWedding(role)) throw new HttpError(403, "forbidden", "Only the couple or their planner can approve or reject.");
      data.decidedBy = u.name;
    }
    checkRefs(w.id, kind, data);
    checkRules(kind, data);
    const item = insertItem(w.id, kind, data);
    touch(w.id);
    if (kind === "payment" || kind === "booking") audit(u.id, w.id, `${kind}.create`, item.id);
    send(res, 201, { item: redact(role, kind, item) });
  });

  route("PATCH", "/api/wedding/:wid/items/:kind/:itemId", async (req, res, body, params) => {
    const { u, w, role } = access(req, params.wid);
    const kind = kindOf(params.kind);
    if (!canWrite(role, kind)) throw new HttpError(403, "forbidden", "Your role cannot change this.");
    const row = findItem(w.id, kind, params.itemId);
    const current = parse(row.data, {});
    // a member who cannot see contact details cannot blank them by saving what they were shown
    const input = { ...(body.data && typeof body.data === "object" ? body.data : {}) };
    if (kind === "comment") {
      ownComment(u, role, w.id, current);
      delete input.author;
      delete input.itemId;
    }
    if (!canSeeFinance(role)) for (const f of MONEY_FIELDS[kind] ?? []) delete input[f];
    if (!canSeeContacts(role)) delete input.driverPhone;
    const data = valid(() => clean(kind, input, current));
    if (kind === "expense" && data.includedIn === String(row.id)) data.includedIn = "";
    // set by the server only, so cleaning the record does not lose them
    if (kind === "comment") data.authorId = current.authorId;
    if (kind === "shortlist") {
      const changed = data.decision !== (current.decision ?? "");
      if (changed && (decided(data.decision) || decided(current.decision)) && !canEditWedding(role)) throw new HttpError(403, "forbidden", "Only the couple or their planner can approve or reject.");
      data.decidedBy = !changed ? current.decidedBy : decided(data.decision) ? u.name : "";
    }
    checkRefs(w.id, kind, data);
    checkRules(kind, data);
    saveItem(row.id, data);
    touch(w.id);
    if (kind === "payment" || kind === "booking") audit(u.id, w.id, `${kind}.update`, row.id);
    const item = rowToItem({ ...row, data: JSON.stringify(data) });
    send(res, 200, { item: redact(role, kind, item) });
  });

  route("DELETE", "/api/wedding/:wid/items/:kind/:itemId", async (req, res, _body, params) => {
    const { u, w, role } = access(req, params.wid);
    const kind = kindOf(params.kind);
    if (!canWrite(role, kind)) throw new HttpError(403, "forbidden", "Your role cannot remove this.");
    const row = findItem(w.id, kind, params.itemId);
    const id = String(row.id);
    if (kind === "comment") ownComment(u, role, w.id, parse(row.data, {}));
    if (kind === "expense" && itemsOf(w.id, "payment").some((p) => p.expenseId === id && (p.status === "successful" || p.status === "partial_refund"))) {
      throw new HttpError(409, "has_payments", "Money has been paid against this expense, so it cannot be deleted. Mark it cancelled instead.");
    }
    tx(() => {
      db.prepare("DELETE FROM wedding_items WHERE id = ?").run(row.id);
      // records that pointed at it are cleared, not left dangling
      const unlink = (refKind, change) => {
        for (const r of db.prepare("SELECT * FROM wedding_items WHERE wedding_id = ? AND kind = ?").all(w.id, refKind)) {
          const d = parse(r.data, {});
          if (change(d)) saveItem(r.id, d);
        }
      };
      const blank = (field) => (d) => (d[field] === id ? ((d[field] = ""), true) : false);
      const dropComments = (target) => db.prepare("DELETE FROM wedding_items WHERE wedding_id = ? AND kind = 'comment' AND json_extract(data, '$.itemId') = ?").run(w.id, target);
      if (COMMENTABLE.includes(kind)) dropComments(id);
      // files are kept: they only lose the link, which never widens who can see them
      db.prepare("UPDATE wedding_documents SET item_id = NULL WHERE wedding_id = ? AND item_id = ?").run(w.id, row.id);
      if (kind === "event") {
        unlink("expense", blank("eventId"));
        unlink("task", blank("eventId"));
        unlink("menu", blank("eventId"));
        unlink("guest", (d) => (d.events?.includes(id) ? ((d.events = d.events.filter((x) => x !== id)), true) : false));
      }
      if (kind === "table") unlink("guest", blank("tableId"));
      if (kind === "expense") {
        unlink("expense", blank("includedIn"));
        db.prepare("UPDATE wedding_documents SET item_id = NULL WHERE item_id IN (SELECT id FROM wedding_items WHERE wedding_id = ? AND kind = 'payment' AND json_extract(data, '$.expenseId') = ?)").run(w.id, id);
        db.prepare("DELETE FROM wedding_items WHERE wedding_id = ? AND kind = 'payment' AND json_extract(data, '$.expenseId') = ?").run(w.id, id);
      }
    });
    touch(w.id);
    audit(u.id, w.id, `${kind}.delete`, id);
    send(res, 200, { ok: true });
  });

  route("POST", "/api/wedding/:wid/guests/import", async (req, res, body, params) => {
    const { u, w, role } = access(req, params.wid);
    if (!canWrite(role, "guest")) throw new HttpError(403, "forbidden", "Your role cannot add guests.");
    limit(`import|${u.id}`, 60, 600_000);
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (!rows.length || rows.length > LIMITS.importRows) throw bad("invalid_field", `Send between 1 and ${LIMITS.importRows} rows at a time.`);
    const seen = new Set(itemsOf(w.id, "guest").map(guestKey));
    let room = LIMITS.guest - seen.size;
    const result = { added: 0, duplicates: 0, errors: [] };
    tx(() => {
      rows.forEach((raw, i) => {
        const input = Object.fromEntries(Object.keys(GUEST_COLUMNS).map((k) => [k, raw?.[k]]));
        const side = String(input.side ?? "").trim().toLowerCase();
        input.side = /^(bride|दुलही|दुल्हन|वधू)/.test(side) ? "bride" : /^(groom|दुलहा|दूल्हा|वर)/.test(side) ? "groom" : "both";
        // an unreadable or out-of-range party size is reported on its row, never quietly changed; an empty one means 1
        input.party = String(input.party ?? "").trim();
        const meal = String(input.meal ?? "").trim().toLowerCase().replace(/[^a-z]/g, "");
        input.meal = DIETS.includes(meal) ? meal : "";
        try {
          const data = clean("guest", input);
          const key = guestKey(data);
          if (seen.has(key)) return void result.duplicates++;
          if (room <= 0) return void result.errors.push({ row: i + 1, message: "The guest list is full." });
          insertItem(w.id, "guest", data);
          seen.add(key);
          room--;
          result.added++;
        } catch (e) {
          if (!(e instanceof FieldError)) throw e;
          result.errors.push({ row: i + 1, message: e.message });
        }
      });
    });
    touch(w.id);
    audit(u.id, w.id, "guest.import", `${result.added} added`);
    send(res, 200, result);
  });

  /* ----- family members ----- */

  route("POST", "/api/wedding/:wid/invites", async (req, res, body, params) => {
    const { u, w, role } = access(req, params.wid);
    if (!canManageMembers(role)) throw new HttpError(403, "forbidden", "Only the owner can invite family members.");
    limit(`invite|${u.id}`, 30, 3600_000);
    const as = body.role;
    if (!MEMBER_ROLES.includes(as) || as === "owner") throw bad("invalid_role", "Choose a role for this person.");
    const token = secret();
    const expires = new Date(Date.now() + LIMITS.inviteDays * 86400_000).toISOString();
    db.prepare("INSERT INTO wedding_invites (token_hash, wedding_id, role, created_at, expires_at) VALUES (?,?,?,?,?)").run(sha(token), w.id, as, now(), expires);
    audit(u.id, w.id, "member.invite", as);
    send(res, 201, { token, role: as, expiresAt: expires });
  });

  route("POST", "/api/wedding/join", async (req, res, body) => {
    const u = need(req, "client");
    limit(`join|${ip(req)}`, 20, 600_000);
    const token = typeof body.token === "string" ? body.token.slice(0, 80) : "";
    const inv = db.prepare("SELECT * FROM wedding_invites WHERE token_hash = ? AND expires_at > ?").get(sha(token), now());
    if (!inv) throw new HttpError(404, "invite_invalid", "That invitation link has expired or was already used.");
    const w = db.prepare("SELECT * FROM weddings WHERE id = ?").get(inv.wedding_id);
    if (w.owner_id === u.id) throw new HttpError(409, "already_member", "This is your own wedding plan.");
    if (db.prepare("SELECT COUNT(*) AS n FROM wedding_members WHERE wedding_id = ?").get(w.id).n >= LIMITS.members) throw new HttpError(409, "limit", "This wedding already has the most members allowed.");
    tx(() => {
      db.prepare("INSERT INTO wedding_members (wedding_id, user_id, role, created_at) VALUES (?,?,?,?) ON CONFLICT(wedding_id, user_id) DO UPDATE SET role = excluded.role").run(w.id, u.id, inv.role, now());
      db.prepare("DELETE FROM wedding_invites WHERE token_hash = ?").run(inv.token_hash); // one use
    });
    audit(u.id, w.id, "member.join", inv.role);
    send(res, 200, { id: w.id, role: inv.role });
  });

  route("DELETE", "/api/wedding/:wid/members/:userId", async (req, res, _body, params) => {
    const { u, w, role } = access(req, params.wid);
    const target = Number(params.userId);
    if (!canManageMembers(role) && target !== u.id) throw new HttpError(403, "forbidden", "Only the owner can remove other members.");
    const r = db.prepare("DELETE FROM wedding_members WHERE wedding_id = ? AND user_id = ?").run(w.id, target);
    if (!r.changes) throw new HttpError(404, "not_found", "That person is not a member.");
    audit(u.id, w.id, "member.remove", target);
    send(res, 200, { ok: true });
  });

  /* ----- guest RSVP (public, by the guest's own secret link) ----- */

  const rsvpRow = (req, token) => {
    limit(`rsvp|${ip(req)}`, 60, 600_000);
    const row = db.prepare("SELECT * FROM wedding_items WHERE token = ? AND kind = 'guest'").get(String(token).slice(0, 60));
    if (!row) throw new HttpError(404, "not_found", "That invitation link is not valid.");
    return row;
  };

  /** only what the guest needs: their own reply, the couple's names and the ceremonies they are invited to */
  function rsvpView(row) {
    const g = parse(row.data, {});
    const w = db.prepare("SELECT * FROM weddings WHERE id = ?").get(row.wedding_id);
    const a = parse(w.answers, {});
    const events = itemsOf(row.wedding_id, "event")
      .filter((e) => !g.events?.length || g.events.includes(e.id))
      .map((e) => ({ name: e.name, date: e.date, start: e.start, venue: e.venue }));
    return {
      guest: { name: g.name, party: g.party, status: g.status, attending: g.attending, meal: g.meal, accommodation: g.accommodation, transport: g.transport },
      wedding: { brideName: a.brideName ?? "", groomName: a.groomName ?? "", date: planningDate({ dateMode: a.dateMode, date: a.date, month: "" }), city: a.city ?? "", language: a.language ?? "en", sample: !!w.is_sample },
      events,
    };
  }

  route("GET", "/api/rsvp/:token", async (req, res, _body, params) => send(res, 200, rsvpView(rsvpRow(req, params.token))));

  route("PUT", "/api/rsvp/:token", async (req, res, body, params) => {
    const row = rsvpRow(req, params.token);
    const current = parse(row.data, {});
    if (!["attending", "declined", "maybe"].includes(body.status)) throw bad("invalid_field", "Choose whether you are coming.");
    const attending = body.status === "attending" ? Math.max(1, Math.min(current.party, Math.trunc(Number(body.attending)) || 1)) : 0;
    // a guest may answer only about themselves; every other field stays as the family set it
    const data = valid(() => clean("guest", { status: body.status, attending, meal: body.meal ?? current.meal, accommodation: body.accommodation === true, transport: body.transport === true }, current));
    saveItem(row.id, data);
    touch(row.wedding_id);
    send(res, 200, rsvpView({ ...row, data: JSON.stringify(data) }));
  });

  /* ----- venue details (the vendor's own) ----- */

  const venueVendor = (req) => {
    const u = need(req, "vendor");
    const p = db.prepare("SELECT category FROM vendor_profiles WHERE user_id = ?").get(u.id);
    if (!p || p.category !== "venues") throw new HttpError(409, "not_a_venue", "Venue details are for listings in the venue category.");
    return u;
  };

  route("GET", "/api/vendor/venue", async (req, res) => {
    const u = venueVendor(req);
    const row = db.prepare("SELECT data, price_updated_at, updated_at FROM venue_details WHERE user_id = ?").get(u.id);
    send(res, 200, { details: row ? parse(row.data, {}) : {}, priceUpdatedAt: row?.price_updated_at ?? "", updatedAt: row?.updated_at ?? "" });
  });

  route("PUT", "/api/vendor/venue", async (req, res, body) => {
    const u = venueVendor(req);
    const data = cleanVenueDetails(body, HttpError);
    const prev = db.prepare("SELECT data, price_updated_at FROM venue_details WHERE user_id = ?").get(u.id);
    const old = prev ? parse(prev.data, {}) : {};
    const hasPrice = PRICE_KEYS.some((k) => data[k]);
    // the "prices updated" date moves only when a price changes, or the vendor confirms the prices still hold
    const changed = PRICE_KEYS.some((k) => (old[k] ?? 0) !== (data[k] ?? 0));
    const priced = !hasPrice ? "" : changed || body.confirmPrices === true || !prev?.price_updated_at ? nepalTodayIso() : prev.price_updated_at;
    db.prepare("INSERT INTO venue_details (user_id, data, price_updated_at, updated_at) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, price_updated_at = excluded.price_updated_at, updated_at = excluded.updated_at").run(u.id, JSON.stringify(data), priced, now());
    send(res, 200, { details: data, priceUpdatedAt: priced, updatedAt: now() });
  });

  /* ----- price guide ----- */

  route("GET", "/api/price-records", async (_req, res) => send(res, 200, { records: publicPriceRecords() }));

  const priceShape = (r) => ({
    id: r.id, service: r.service, title: r.title, city: r.city, unit: r.unit, min: r.min_paisa, max: r.max_paisa, currency: r.currency, guests: r.guests, level: r.level,
    inclusions: r.inclusions, exclusions: r.exclusions, taxStatus: r.tax_status, sourceName: r.source_name, sourceUrl: r.source_url, vendorSlug: r.vendor_slug,
    status: r.status, published: !!r.published, validUntil: r.valid_until, updatedAt: r.updated_at,
  });

  function cleanPrice(body) {
    const url = long(body.sourceUrl, 400);
    if (url && !/^https?:\/\/[^\s]+$/i.test(url)) throw bad("invalid_field", "The source link must start with http:// or https://");
    const money = (v) => {
      const n = Number(v);
      if (!Number.isInteger(n) || n < 0 || n > MAX_MONEY) throw bad("invalid_field", "Prices must be zero or more.");
      return n;
    };
    const min = money(body.min);
    const max = body.max === undefined || body.max === "" || body.max === 0 ? min : money(body.max);
    if (max < min) throw bad("invalid_field", "The highest price is lower than the lowest.");
    if (!PRICE_UNITS.includes(body.unit)) throw bad("invalid_field", "Choose what the price is per.");
    const status = PRICE_STATUSES.includes(body.status) ? body.status : "draft";
    const validUntil = body.validUntil ? (isDate(body.validUntil) ? body.validUntil : null) : "";
    if (validUntil === null) throw bad("invalid_field", "The valid-until date is not a date.");
    const published = body.published === true;
    if (published && !PUBLIC_PRICE_STATUSES.includes(status)) throw new HttpError(409, "not_verified", "Only a vendor-confirmed price or a checked published source can be published.");
    if (published && status === "published_source" && (!url || !long(body.sourceName, 120))) throw new HttpError(409, "no_source", "Add the source name and link before publishing.");
    if (published && !min) throw new HttpError(409, "no_price", "A published record needs a price.");
    return {
      service: str(body.service, 40, 1), title: str(body.title, 160, 1), city: str(body.city, 40, 1).toLowerCase(), unit: body.unit, min_paisa: min, max_paisa: max,
      guests: Math.max(0, Math.min(20_000, Math.trunc(Number(body.guests)) || 0)), level: str(body.level, 20), inclusions: long(body.inclusions, 600), exclusions: long(body.exclusions, 600),
      tax_status: TAX_STATUSES.includes(body.taxStatus) ? body.taxStatus : "unknown", source_name: str(body.sourceName, 120), source_url: url, vendor_slug: str(body.vendorSlug, 80),
      status, published: published ? 1 : 0, valid_until: validUntil,
    };
  }

  const history = (id, d) => db.prepare("INSERT INTO price_history (record_id, min_paisa, max_paisa, status, recorded_at) VALUES (?,?,?,?,?)").run(id, d.min_paisa, d.max_paisa, d.status, now());

  route("GET", "/api/admin/price-records", async (req, res) => {
    need(req, "admin");
    const today = nepalTodayIso();
    send(res, 200, {
      records: db.prepare("SELECT * FROM price_records ORDER BY updated_at DESC LIMIT 1000").all().map((r) => ({
        ...priceShape(r),
        expired: Boolean(r.valid_until && r.valid_until < today),
        history: db.prepare("SELECT min_paisa AS min, max_paisa AS max, status, recorded_at AS at FROM price_history WHERE record_id = ? ORDER BY id DESC LIMIT 20").all(r.id),
      })),
    });
  });

  route("POST", "/api/admin/price-records", async (req, res, body) => {
    const u = need(req, "admin");
    const d = cleanPrice(body);
    const cols = Object.keys(d);
    const id = tx(() => {
      const r = db.prepare(`INSERT INTO price_records (${cols.join(",")}, created_at, updated_at) VALUES (${cols.map(() => "?").join(",")},?,?)`).run(...cols.map((c) => d[c]), now(), now());
      history(Number(r.lastInsertRowid), d);
      return Number(r.lastInsertRowid);
    });
    audit(u.id, null, "price.create", id);
    send(res, 201, { record: priceShape(db.prepare("SELECT * FROM price_records WHERE id = ?").get(id)) });
  });

  route("PATCH", "/api/admin/price-records/:id", async (req, res, body, params) => {
    const u = need(req, "admin");
    const row = db.prepare("SELECT * FROM price_records WHERE id = ?").get(Number(params.id));
    if (!row) throw new HttpError(404, "not_found", "No such price record.");
    const d = cleanPrice({ ...priceShape(row), ...body });
    const cols = Object.keys(d);
    tx(() => {
      db.prepare(`UPDATE price_records SET ${cols.map((c) => `${c} = ?`).join(", ")}, updated_at = ? WHERE id = ?`).run(...cols.map((c) => d[c]), now(), row.id);
      if (d.min_paisa !== row.min_paisa || d.max_paisa !== row.max_paisa || d.status !== row.status) history(row.id, d);
    });
    audit(u.id, null, "price.update", row.id);
    send(res, 200, { record: priceShape(db.prepare("SELECT * FROM price_records WHERE id = ?").get(row.id)) });
  });

  route("DELETE", "/api/admin/price-records/:id", async (req, res, _body, params) => {
    const u = need(req, "admin");
    if (!db.prepare("DELETE FROM price_records WHERE id = ?").run(Number(params.id)).changes) throw new HttpError(404, "not_found", "No such price record.");
    audit(u.id, null, "price.delete", params.id);
    send(res, 200, { ok: true });
  });

  /* ----- research queue (businesses not yet verified; never public) ----- */

  const researchShape = (r) => ({
    id: r.id, name: r.name, category: r.category, province: r.province, district: r.district, city: r.city, address: r.address, capacity: r.capacity, phone: r.phone, email: r.email,
    website: r.website, priceMin: r.price_min, priceMax: r.price_max, unit: r.unit, sourceUrl: r.source_url, status: r.status, note: r.note, updatedAt: r.updated_at,
    missing: [["phone", r.phone || r.email], ["source", r.source_url], ["address", r.address]].filter(([, v]) => !v).map(([k]) => k),
  });

  route("GET", "/api/admin/research", async (req, res) => {
    need(req, "admin");
    send(res, 200, { businesses: db.prepare("SELECT * FROM research_businesses ORDER BY updated_at DESC, id DESC LIMIT 1000").all().map(researchShape) });
  });

  route("POST", "/api/admin/research/import", async (req, res, body) => {
    const u = need(req, "admin");
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (!rows.length || rows.length > 200) throw bad("invalid_field", "Send between 1 and 200 rows at a time.");
    const result = { added: 0, duplicates: 0, errors: [] };
    tx(() => {
      rows.forEach((raw, i) => {
        const get = (k, max = 200) => String(raw?.[k] ?? "").trim().slice(0, max);
        const fail = (message) => result.errors.push({ row: i + 1, message });
        const d = Object.fromEntries(Object.keys(BUSINESS_COLUMNS).map((k) => [k, get(k, k === "sourceUrl" || k === "website" ? 400 : 160)]));
        d.category = d.category.toLowerCase().replace(/\s+/g, "-");
        if (!d.name || !d.city || !d.category) return void fail("Name, category and city are required.");
        if (!CATEGORIES.includes(d.category)) return void fail(`Unknown category "${d.category}". Use one of: ${CATEGORIES.join(", ")}.`);
        for (const k of ["website", "sourceUrl"]) if (d[k] && !/^https?:\/\/[^\s]+$/i.test(d[k])) return void fail(`${k} must start with http:// or https://`);
        const whole = (k) => {
          const n = Number(d[k].replace(/,/g, ""));
          return d[k] === "" ? 0 : Number.isInteger(n) && n >= 0 && n <= 1_000_000_000 ? n : null;
        };
        const [capacity, priceMin, priceMax] = [whole("capacity"), whole("priceMin"), whole("priceMax")];
        if (capacity === null || priceMin === null || priceMax === null) return void fail("Capacity and prices must be whole numbers.");
        if (db.prepare("SELECT 1 FROM research_businesses WHERE name = ? AND city = ?").get(d.name, d.city)) return void result.duplicates++;
        // an import can never claim confirmation: it starts as unverified research
        const status = ["draft", "research_pending", "source_located"].includes(d.status) ? d.status : d.sourceUrl ? "source_located" : "research_pending";
        db.prepare("INSERT INTO research_businesses (name, category, province, district, city, address, capacity, phone, email, website, price_min, price_max, unit, source_url, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
          .run(d.name, d.category, d.province, d.district, d.city, d.address, capacity, d.phone, d.email, d.website, priceMin, priceMax, d.unit, d.sourceUrl, status, now(), now());
        result.added++;
      });
    });
    audit(u.id, null, "research.import", `${result.added} added`);
    send(res, 200, result);
  });

  route("PATCH", "/api/admin/research/:id", async (req, res, body, params) => {
    const u = need(req, "admin");
    const row = db.prepare("SELECT * FROM research_businesses WHERE id = ?").get(Number(params.id));
    if (!row) throw new HttpError(404, "not_found", "No such record.");
    const status = body.status ?? row.status;
    if (!RESEARCH_STATUSES.includes(status)) throw bad("invalid_field", "Unknown status.");
    const phone = body.phone === undefined ? row.phone : str(body.phone, 40);
    const mail = body.email === undefined ? row.email : str(body.email, 120);
    const source = body.sourceUrl === undefined ? row.source_url : long(body.sourceUrl, 400);
    if (status === "vendor_confirmed" && !(phone || mail)) throw new HttpError(409, "no_contact", "Record the phone or email you confirmed with first.");
    if (status === "source_located" && !source) throw new HttpError(409, "no_source", "Add the source link first.");
    db.prepare("UPDATE research_businesses SET status = ?, phone = ?, email = ?, source_url = ?, note = ?, updated_at = ? WHERE id = ?").run(status, phone, mail, source, body.note === undefined ? row.note : long(body.note, 600), now(), row.id);
    audit(u.id, null, "research.update", `${row.id} ${status}`);
    send(res, 200, { business: researchShape(db.prepare("SELECT * FROM research_businesses WHERE id = ?").get(row.id)) });
  });

  route("DELETE", "/api/admin/research/:id", async (req, res, _body, params) => {
    const u = need(req, "admin");
    if (!db.prepare("DELETE FROM research_businesses WHERE id = ?").run(Number(params.id)).changes) throw new HttpError(404, "not_found", "No such record.");
    audit(u.id, null, "research.delete", params.id);
    send(res, 200, { ok: true });
  });

  route("GET", "/api/admin/audit", async (req, res) => {
    need(req, "admin");
    send(res, 200, { entries: db.prepare("SELECT a.id, a.action, a.detail, a.wedding_id AS weddingId, a.created_at AS at, u.name AS user FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT 200").all() });
  });
}

export function publicPriceRecords() {
  const today = nepalTodayIso();
  return db
    .prepare(`SELECT * FROM price_records WHERE published = 1 AND status IN ('vendor_confirmed','published_source') AND (valid_until = '' OR valid_until >= ?) ORDER BY service, city, min_paisa LIMIT 1000`)
    .all(today)
    .map((r) => ({
      id: r.id, service: r.service, title: r.title, city: r.city, unit: r.unit, min: r.min_paisa, max: r.max_paisa, currency: r.currency, guests: r.guests, level: r.level,
      inclusions: r.inclusions, exclusions: r.exclusions, taxStatus: r.tax_status, sourceName: r.source_name, sourceUrl: r.source_url, vendorSlug: r.vendor_slug,
      status: r.status, validUntil: r.valid_until, updatedAt: r.updated_at,
    }));
}

/* ---------- the demonstration workspace ---------- */

/**
 * A fictional sample wedding for the demo couple, so the workspace can be explored. Estimates only: no payments, no
 * bookings, no vendor names. Never overwrites a wedding that already exists.
 */
export function seedDemoWedding(clientId) {
  if (db.prepare("SELECT 1 FROM weddings WHERE owner_id = ?").get(clientId)) return;
  const answers = cleanAnswers({
    brideName: "Anisha", groomName: "Aarav", stage: "date_set", dateMode: "exact", date: "2027-02-19", city: "kathmandu", district: "Kathmandu", province: "bagmati",
    guests: 300, brideSide: 150, groomSide: 150, budget: 150_000_000, level: "standard", traditions: ["hindu"],
    events: [{ key: "mehendi" }, { key: "janti" }, { key: "wedding" }, { key: "reception" }], venueTypes: ["party_palace"], priorities: ["budget", "food", "photography"],
  });
  const id = createWedding(clientId, answers, "en", { sample: true });
  const rupees = (n) => n * 100;
  const plan = {
    venue_catering: 550_000, decoration: 150_000, photography: 120_000, makeup: 50_000, clothing: 100_000, jewellery: 200_000,
    music: 50_000, transport: 40_000, ritual: 30_000, invitations: 30_000, contingency: 80_000,
  };
  const titles = {
    venue_catering: "Venue and catering", decoration: "Decoration", photography: "Photography and video", makeup: "Makeup and styling", clothing: "Clothing", jewellery: "Jewellery",
    music: "Music", transport: "Transport", ritual: "Ritual items", invitations: "Invitations and gifts", contingency: "Contingency",
  };
  tx(() => {
    db.prepare("UPDATE weddings SET allocation = ? WHERE id = ?").run(JSON.stringify(Object.fromEntries(Object.entries(plan).map(([k, v]) => [k, rupees(v)]))), id);
    for (const [category, amount] of Object.entries(plan)) insertItem(id, "expense", clean("expense", { title: titles[category], category, estimated: rupees(amount), notes: "Sample estimate" }));
    const tables = ["Family table", "Friends table"].map((name) => insertItem(id, "table", clean("table", { name, size: 10 })));
    insertItem(id, "guest", clean("guest", { name: "Sample guest: Sharma family", group: "Sharma family", side: "bride", party: 4, status: "attending", attending: 4, meal: "veg", tableId: tables[0].id }));
    insertItem(id, "guest", clean("guest", { name: "Sample guest: Thapa family", group: "Thapa family", side: "groom", party: 3 }));
    insertItem(id, "guest", clean("guest", { name: "Sample guest: college friends", group: "Friends", side: "both", party: 6, status: "maybe" }));
  });
}

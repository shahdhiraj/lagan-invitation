/**
 * Files a family keeps with its wedding: quotations, receipts, contracts. Kept in the database, served only to
 * members who may see them, and only ever as a download.
 *
 * Who may see a file follows what it is: a money document needs finance access, and a file attached to a record is
 * only as visible as that record. A file attached to nothing is the couple's (and their planner's), unless it is a
 * money document, which whoever keeps the quotations may handle.
 */
import "./planner-db.mjs";
import { db, now } from "./db.mjs";
import { audit, membershipsOf } from "./planner.mjs";
import { canEditWedding, canRead, canSeeFinance, canWrite } from "../src/planner/permissions.ts";
import { ATTACHABLE, DOCUMENT_CATEGORIES, DOCUMENT_LIMITS, MONEY_DOCUMENTS, sniffType, safeName } from "../src/planner/documents.ts";

const columns = "id, item_id, category, filename, mime, size, uploaded_by, created_at";

const itemKind = (weddingId, itemId) => db.prepare("SELECT kind FROM wedding_items WHERE id = ? AND wedding_id = ?").get(itemId, weddingId)?.kind;

function allowed(weddingId, role, category, itemId, write) {
  const money = MONEY_DOCUMENTS.includes(category);
  if (money && !canSeeFinance(role)) return false;
  if (itemId) {
    const kind = itemKind(weddingId, itemId);
    return Boolean(kind) && (write ? canWrite(role, kind) : canRead(role, kind));
  }
  return money ? !write || canWrite(role, "quotation") : canEditWedding(role);
}

const shape = (d, weddingId, role) => ({
  id: String(d.id), itemId: d.item_id ? String(d.item_id) : "", category: d.category, filename: d.filename, mime: d.mime, size: d.size, createdAt: d.created_at,
  canDelete: allowed(weddingId, role, d.category, d.item_id, true),
});

/** the files this role may see, without their contents */
export function documentsFor(weddingId, role) {
  return db
    .prepare(`SELECT ${columns} FROM wedding_documents WHERE wedding_id = ? ORDER BY id DESC`)
    .all(weddingId)
    .filter((d) => allowed(weddingId, role, d.category, d.item_id, false))
    .map((d) => shape(d, weddingId, role));
}

/** one file with its contents, or undefined when there is none this role may see */
export function readableDocument(weddingId, role, id) {
  const d = db.prepare("SELECT * FROM wedding_documents WHERE id = ? AND wedding_id = ?").get(Number(id), weddingId);
  return d && allowed(weddingId, role, d.category, d.item_id, false) ? d : undefined;
}

export function registerDocuments({ route, send, sendBody, need, HttpError, limit }) {
  const bad = (code, message) => new HttpError(400, code, message);

  function access(req, wid) {
    const u = need(req, "client");
    const w = membershipsOf(u.id).find((x) => x.id === Number(wid));
    if (!w) throw new HttpError(404, "not_found", "That wedding was not found.");
    return { u, w, role: w.member_role };
  }
  const find = (w, role, id) => {
    const d = readableDocument(w.id, role, id);
    if (!d) throw new HttpError(404, "not_found", "That file was not found.");
    return d;
  };

  route(
    "POST",
    "/api/wedding/:wid/documents",
    async (req, res, body, params) => {
      const { u, w, role } = access(req, params.wid);
      limit(`upload|${u.id}`, 40, 3600_000);
      const query = new URL(req.url, "http://x").searchParams;
      const category = query.get("category") ?? "";
      if (!DOCUMENT_CATEGORIES.includes(category)) throw bad("invalid_field", "Choose what kind of file this is.");
      const itemId = Number(query.get("itemId")) || null;
      if (query.get("itemId") && (!itemId || !ATTACHABLE.includes(itemKind(w.id, itemId)) || !canRead(role, itemKind(w.id, itemId)))) throw bad("invalid_reference", "That record is not part of this wedding.");
      if (!allowed(w.id, role, category, itemId, true)) throw new HttpError(403, "forbidden", "Your role cannot add this file.");
      const bytes = body.bytes;
      if (!bytes?.length) throw bad("required", "Choose a file.");
      // the contents decide the type, not the name or what the browser said
      const mime = sniffType(bytes);
      if (!mime) throw new HttpError(415, "file_type", "Only PDF, JPEG, PNG and WEBP files can be kept.");
      const used = db.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(size), 0) AS bytes FROM wedding_documents WHERE wedding_id = ?").get(w.id);
      if (used.n >= DOCUMENT_LIMITS.count || used.bytes + bytes.length > DOCUMENT_LIMITS.totalBytes) throw new HttpError(409, "limit", "This wedding has no room for more files. Delete one first.");
      const id = Number(
        db.prepare("INSERT INTO wedding_documents (wedding_id, item_id, category, filename, mime, size, data, uploaded_by, created_at) VALUES (?,?,?,?,?,?,?,?,?)").run(w.id, itemId, category, safeName(query.get("name"), mime), mime, bytes.length, bytes, u.id, now()).lastInsertRowid,
      );
      audit(u.id, w.id, "document.upload", `${id} ${category}`);
      send(res, 201, { document: shape(db.prepare(`SELECT ${columns} FROM wedding_documents WHERE id = ?`).get(id), w.id, role) });
    },
    { raw: DOCUMENT_LIMITS.fileBytes },
  );

  route("GET", "/api/wedding/:wid/documents/:id", async (req, res, _body, params) => {
    const { w, role } = access(req, params.wid);
    const d = find(w, role, params.id);
    const ascii = d.filename.replace(/[^\x20-\x7e]|["\\]/g, "_");
    sendBody(
      req,
      res,
      200,
      {
        "Content-Type": d.mime,
        "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(d.filename)}`,
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cache-Control": "private, no-store",
      },
      Buffer.from(d.data),
    );
  });

  // attaches a file to a record, e.g. to the quotation that was entered from it
  route("PATCH", "/api/wedding/:wid/documents/:id", async (req, res, body, params) => {
    const { u, w, role } = access(req, params.wid);
    const d = find(w, role, params.id);
    const itemId = Number(body.itemId) || null;
    if (!itemId || !ATTACHABLE.includes(itemKind(w.id, itemId))) throw bad("invalid_reference", "That record is not part of this wedding.");
    if (!allowed(w.id, role, d.category, d.item_id, true) || !allowed(w.id, role, d.category, itemId, true)) throw new HttpError(403, "forbidden", "Your role cannot change this file.");
    db.prepare("UPDATE wedding_documents SET item_id = ? WHERE id = ?").run(itemId, d.id);
    audit(u.id, w.id, "document.attach", `${d.id} ${itemId}`);
    send(res, 200, { ok: true });
  });

  route("DELETE", "/api/wedding/:wid/documents/:id", async (req, res, _body, params) => {
    const { u, w, role } = access(req, params.wid);
    const d = find(w, role, params.id);
    if (!allowed(w.id, role, d.category, d.item_id, true)) throw new HttpError(403, "forbidden", "Your role cannot remove this file.");
    db.prepare("DELETE FROM wedding_documents WHERE id = ?").run(d.id);
    audit(u.id, w.id, "document.delete", `${d.id} ${d.category}`);
    send(res, 200, { ok: true });
  });
}

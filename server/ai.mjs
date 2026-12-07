/**
 * The assistant's HTTP routes, conversation history, limits and cost record. The answering itself is assistant.mjs.
 *
 * The provider is used only when it is switched on for this server: ANTHROPIC_API_KEY or ANTHROPIC_AUTH_TOKEN is set,
 * or LAGAN_AI=1 (to use an `ant auth login` profile). So a developer's own sign-in is never billed by accident.
 * LAGAN_AI=0 switches it off. The key stays on the server.
 *
 *   LAGAN_AI_MODEL   default claude-opus-5-5
 *   LAGAN_AI_HOURLY  questions per user per hour sent to the provider (default 20)
 *   LAGAN_AI_DAILY   questions per user per day sent to the provider (default 50)
 */
import "./planner-db.mjs";
import { db, now, tx } from "./db.mjs";
import { askModel, AssistantError, basicAnswer, extractQuotation } from "./assistant.mjs";
import { readableDocument } from "./documents.mjs";
import { collectionsFor, membershipsOf, publicPriceRecords, weddingShape } from "./planner.mjs";
import { nepalTodayIso } from "../src/planner/generate.ts";
import { canSeeFinance, canWrite } from "../src/planner/permissions.ts";
import { venueFacts } from "../src/planner/venues.ts";
import { availability, packages as seedPackages, vendors as seedVendors } from "../src/data/seed.ts";

export const MODEL = process.env.LAGAN_AI_MODEL || "claude-opus-5-5";
export const AI_ON = process.env.LAGAN_AI !== "0" && Boolean(process.env.LAGAN_AI === "1" || process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
const HOURLY = Number(process.env.LAGAN_AI_HOURLY) || 20;
const DAILY = Number(process.env.LAGAN_AI_DAILY) || 50;
const HISTORY_TURNS = 10;

let client;
async function provider() {
  if (!client) {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    client = { api: new Anthropic({ timeout: 90_000, maxRetries: 2 }), isApiError: (e) => e instanceof Anthropic.APIError };
  }
  return client;
}

const seedSlug = new Map(seedVendors.map((v) => [v.id, v.slug]));

/** the marketplace as the assistant sees it: the same sample and approved listings the public pages show */
export function catalogue(live) {
  const all = [
    ...seedVendors.map((v) => ({ vendor: v, sample: true, packages: seedPackages.filter((p) => p.vendor_id === v.id) })),
    ...live.map((x) => ({ vendor: x.vendor, sample: x.sample, packages: x.packages })),
  ];
  const blocked = new Set([
    ...availability.filter((a) => a.status === "booked" || a.status === "blocked").map((a) => `${seedSlug.get(a.vendor_id)}|${a.date}`),
    ...live.flatMap((x) => x.blocks.map((b) => `${x.vendor.slug}|${b.date}`)),
  ]);
  const packagesBySlug = new Map(all.map((x) => [x.vendor.slug, x.packages]));
  return {
    venues: all.filter((x) => x.vendor.category_slugs.includes("venues")).map((x) => venueFacts(x.vendor, x.sample)),
    vendors: all.map(({ vendor: v, sample }) => ({
      slug: v.slug, name: v.business_name_en, nameNe: v.business_name_ne, category: v.category_slugs[0], city: v.city_slug, serviceCities: v.service_area_city_slugs,
      priceFrom: v.price_from || 0, priceType: v.price_type, sample, verified: !sample && v.verification_status === "verified",
    })),
    blocked,
    packagesOf: (slug) => (packagesBySlug.get(slug) ?? []).map((p) => ({ name: p.name_en, price_rs: p.price ? p.price / 100 : "Price on request", per: p.price_type, includes: p.inclusions_en })),
  };
}

/** the wedding being asked about: the one named, if this user belongs to it, otherwise their first */
function contextFor(userId, lang, live, weddingId) {
  const list = membershipsOf(userId);
  const mine = list.find((x) => x.id === Number(weddingId)) ?? list[0];
  const role = mine?.member_role;
  return {
    lang,
    today: nepalTodayIso(),
    wedding: mine ? weddingShape(mine) : null,
    items: mine ? collectionsFor(mine.id, role) : null,
    canSeeFinance: mine ? canSeeFinance(role) : false,
    priceRecords: publicPriceRecords(),
    ...catalogue(live),
  };
}

const parse = (s) => {
  try {
    return JSON.parse(s);
  } catch {
    return { text: "" };
  }
};
const messagesOf = (conversationId) => db.prepare("SELECT id, role, content, created_at FROM ai_messages WHERE conversation_id = ? ORDER BY id").all(conversationId).map((m) => ({ id: m.id, role: m.role, at: m.created_at, ...parse(m.content) }));

const usedToday = (userId) => db.prepare("SELECT COUNT(*) AS n FROM ai_usage WHERE user_id = ? AND mode = 'ai' AND created_at > ?").get(userId, new Date(Date.now() - 86400_000).toISOString()).n;

function record(userId, mode, model, usage, ok) {
  db.prepare("INSERT INTO ai_usage (user_id, mode, model, input_tokens, output_tokens, cache_read_tokens, ok, created_at) VALUES (?,?,?,?,?,?,?,?)").run(userId, mode, model, usage?.input ?? 0, usage?.output ?? 0, usage?.cacheRead ?? 0, ok ? 1 : 0, now());
}

export function registerAssistant({ route, send, need, HttpError, limit, liveVendors }) {
  const own = (userId, id) => {
    const c = db.prepare("SELECT * FROM ai_conversations WHERE id = ? AND user_id = ?").get(Number(id), userId);
    if (!c) throw new HttpError(404, "not_found", "That conversation was not found.");
    return c;
  };

  route("GET", "/api/ai/status", async (_req, res) => send(res, 200, { configured: AI_ON, model: AI_ON ? MODEL : "" }));

  route("GET", "/api/ai/conversations", async (req, res) => {
    const u = need(req, "client");
    send(res, 200, { conversations: db.prepare("SELECT id, title, updated_at AS updatedAt FROM ai_conversations WHERE user_id = ? ORDER BY updated_at DESC LIMIT 50").all(u.id) });
  });

  route("GET", "/api/ai/conversations/:id", async (req, res, _body, params) => {
    const u = need(req, "client");
    const c = own(u.id, params.id);
    send(res, 200, { id: c.id, title: c.title, messages: messagesOf(c.id) });
  });

  route("DELETE", "/api/ai/conversations/:id", async (req, res, _body, params) => {
    const u = need(req, "client");
    db.prepare("DELETE FROM ai_conversations WHERE id = ?").run(own(u.id, params.id).id);
    send(res, 200, { ok: true });
  });

  route("POST", "/api/ai/chat", async (req, res, body) => {
    const u = need(req, "client");
    limit(`ai-any|${u.id}`, 120, 3600_000);
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (message.length < 2) throw new HttpError(400, "required", "Write your question.");
    if (message.length > 1500) throw new HttpError(400, "too_long", "Keep it under 1500 characters.");
    const lang = ["en", "ne", "hi"].includes(body.lang) ? body.lang : "en";
    const conversation = body.conversationId ? own(u.id, body.conversationId) : null;
    const history = conversation ? messagesOf(conversation.id).slice(-HISTORY_TURNS).map((m) => ({ role: m.role, content: m.text || "…" })) : [];
    // the provider expects the first turn to be the user's
    while (history.length && history[0].role !== "user") history.shift();
    const ctx = contextFor(u.id, lang, liveVendors(), body.weddingId);

    let answer = null;
    let notice = "";
    if (AI_ON) {
      if (usedToday(u.id) >= DAILY) notice = "daily_limit";
      else {
        limit(`ai|${u.id}`, HOURLY, 3600_000);
        try {
          const p = await provider();
          const out = await askModel({ client: p.api, model: MODEL, history, message, ctx, isApiError: p.isApiError });
          record(u.id, "ai", out.model, out.usage, true);
          answer = { text: out.text, blocks: out.blocks, mode: "ai", model: out.model };
        } catch (e) {
          const code = e instanceof AssistantError ? e.code : "provider_error";
          record(u.id, "ai", MODEL, e.usage, false);
          console.error("assistant failed:", code, e instanceof AssistantError ? "" : e.message);
          notice = code === "refused" ? "refused" : "unavailable";
        }
      }
    }
    if (!answer) {
      const out = basicAnswer(message, ctx);
      record(u.id, "basic", "", null, true);
      answer = { ...out, mode: "basic", model: "", ...(notice ? { notice } : {}) };
    }

    const id = tx(() => {
      let cid = conversation?.id;
      if (!cid) cid = Number(db.prepare("INSERT INTO ai_conversations (user_id, title, created_at, updated_at) VALUES (?,?,?,?)").run(u.id, message.replace(/\s+/g, " ").slice(0, 70), now(), now()).lastInsertRowid);
      const add = db.prepare("INSERT INTO ai_messages (conversation_id, role, content, created_at) VALUES (?,?,?,?)");
      add.run(cid, "user", JSON.stringify({ text: message }), now());
      add.run(cid, "assistant", JSON.stringify(answer), now());
      db.prepare("UPDATE ai_conversations SET updated_at = ? WHERE id = ?").run(now(), cid);
      return cid;
    });
    send(res, 200, { conversationId: id, message: { role: "assistant", ...answer } });
  });

  // reads a quotation file for the family to check; nothing is saved here
  route("POST", "/api/wedding/:wid/documents/:id/extract", async (req, res, body, params) => {
    const u = need(req, "client");
    const w = membershipsOf(u.id).find((x) => x.id === Number(params.wid));
    if (!w) throw new HttpError(404, "not_found", "That wedding was not found.");
    if (!canSeeFinance(w.member_role) || !canWrite(w.member_role, "quotation")) throw new HttpError(403, "forbidden", "Your role cannot add quotations.");
    const doc = readableDocument(w.id, w.member_role, params.id);
    if (!doc) throw new HttpError(404, "not_found", "That file was not found.");
    if (doc.category !== "quotation") throw new HttpError(400, "invalid_field", "Only a quotation file can be read.");
    if (!AI_ON) throw new HttpError(409, "ai_off", "AI reading is not switched on for this server. Enter the quotation by hand.");
    // the family has to say yes to sending the file out, every time
    if (body.consent !== true) throw new HttpError(400, "consent", "Confirm that this file may be sent to the AI provider.");
    if (usedToday(u.id) >= DAILY) throw new HttpError(429, "daily_limit", "You have reached today's AI limit. Enter the quotation by hand.");
    limit(`ai|${u.id}`, HOURLY, 3600_000);
    try {
      const p = await provider();
      const out = await extractQuotation({ client: p.api, model: MODEL, mime: doc.mime, data: Buffer.from(doc.data).toString("base64"), isApiError: p.isApiError });
      record(u.id, "ai", out.model, out.usage, true);
      send(res, 200, { quotation: out.quotation, statedTotal: out.statedTotal, unread: out.unread });
    } catch (e) {
      const code = e instanceof AssistantError ? e.code : "provider_error";
      record(u.id, "ai", MODEL, e.usage, false);
      console.error("quotation reading failed:", code, e instanceof AssistantError ? "" : e.message);
      throw new HttpError(502, "unreadable", "The file could not be read. Enter the quotation by hand.");
    }
  });

  route("GET", "/api/admin/ai-usage", async (req, res) => {
    need(req, "admin");
    const since = new Date(Date.now() - 30 * 86400_000).toISOString();
    send(res, 200, {
      configured: AI_ON,
      model: AI_ON ? MODEL : "",
      limits: { hourly: HOURLY, daily: DAILY },
      byDay: db.prepare("SELECT substr(created_at, 1, 10) AS day, mode, model, COUNT(*) AS questions, SUM(input_tokens) AS input, SUM(output_tokens) AS output, SUM(cache_read_tokens) AS cacheRead, SUM(1 - ok) AS failed FROM ai_usage WHERE created_at > ? GROUP BY day, mode, model ORDER BY day DESC").all(since),
    });
  });
}

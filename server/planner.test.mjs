// @vitest-environment node
/**
 * The wedding planner API end to end: ownership and family roles, record validation, money safety, guest RSVP links,
 * venue details, the price guide, the research queue and the assistant without a provider. Runs the real server on a
 * throwaway SQLite file.
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let proc;
let base;
let dir;
let stderr = "";

const freePort = () =>
  new Promise((resolve) => {
    const s = net.createServer();
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });

/** a browser-like visitor: keeps its session cookie */
function visitor() {
  let cookie = "";
  const call = async (method, url, body) => {
    const r = await fetch(`${base}${url}`, { method, headers: { ...(body ? { "content-type": "application/json" } : {}), ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const set = r.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  return { call, get: (u) => call("GET", u), post: (u, b = {}) => call("POST", u, b), put: (u, b) => call("PUT", u, b), patch: (u, b) => call("PATCH", u, b), del: (u, b) => call("DELETE", u, b) };
}

const signUp = async (email, extra = {}) => {
  const v = visitor();
  const r = await v.post("/api/auth/signup", { role: "client", email, password: "planner-test-1", name: email.split("@")[0], ...extra });
  expect(r.status).toBe(201);
  return v;
};
const demo = async (role) => {
  const v = visitor();
  expect((await v.post("/api/auth/demo", { role })).status).toBe(200);
  return v;
};

let owner;
let stranger;
let wid;

beforeAll(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "lagan-planner-test-"));
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  proc = spawn(process.execPath, ["server/index.mjs"], {
    cwd: ROOT,
    env: { ...process.env, NODE_ENV: "production", PORT: String(port), LAGAN_DB: path.join(dir, "t.db"), LAGAN_DEMO: "1", LAGAN_AI: "0", SITE_URL: "", TRUST_PROXY: "" },
    stdio: ["ignore", "ignore", "pipe"],
  });
  proc.stderr.on("data", (d) => (stderr += d));
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`${base}/api/health`)).ok) break;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  owner = await signUp("owner@example.test");
  stranger = await signUp("stranger@example.test");
  const made = await owner.post("/api/wedding", { lang: "en", answers: { brideName: "Test Bride", groomName: "Test Groom", city: "pokhara", guests: 200, budget: 100_000_000, dateMode: "exact", date: "2027-05-01", events: [{ key: "wedding" }, { key: "reception" }] } });
  expect(made.status).toBe(201);
  wid = made.body.id;
}, 30_000);

afterAll(() => {
  proc?.kill();
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    /* Windows may still hold the WAL file for a moment */
  }
});

const items = async (v, kind) => (await v.get("/api/wedding")).body.items[kind];
const add = async (v, kind, data) => v.post(`/api/wedding/${wid}/items/${kind}`, { data });

describe("a couple's wedding", () => {
  it("is created with events, a checklist and a budget split, once", async () => {
    const r = await owner.get("/api/wedding");
    expect(r.body.role).toBe("owner");
    expect(r.body.items.event.map((e) => e.key)).toEqual(["wedding", "reception"]);
    expect(r.body.items.event[0].date).toBe("2027-05-01");
    expect(r.body.items.task.length).toBeGreaterThan(10);
    expect(r.body.wedding.allocation.venue_catering).toBeGreaterThan(0);
    expect((await owner.post("/api/wedding", { answers: {} })).status).toBe(409);
  });

  it("needs a signed-in client, and is invisible to everyone else", async () => {
    expect((await visitor().get("/api/wedding")).status).toBe(401);
    expect((await (await demo("admin")).get("/api/wedding")).status).toBe(403);
    expect((await stranger.get("/api/wedding")).body.wedding).toBeNull();
    expect((await stranger.get(`/api/wedding?id=${wid}`)).body.wedding).toBeNull();
    expect((await add(stranger, "task", { title: "x" })).status).toBe(404);
    expect((await stranger.patch(`/api/wedding/${wid}`, { answers: { guests: 1 } })).status).toBe(404);
    expect((await stranger.del(`/api/wedding/${wid}`, { confirm: "delete" })).status).toBe(404);
  });

  it("stores only known, valid fields", async () => {
    const bad = await add(owner, "expense", { title: "Hall", estimated: -5 });
    expect(bad.status).toBe(400);
    expect(bad.body.field).toBe("estimated");
    expect((await add(owner, "expense", { title: "" })).status).toBe(400);
    const ok = await add(owner, "task", { title: "Visit venue", owner_id: 999, __proto__x: 1 });
    expect(ok.status).toBe(201);
    expect(ok.body.item.owner_id).toBeUndefined();
    expect((await add(owner, "nonsense", {})).status).toBe(404);
  });

  it("keeps paid money safe and refuses references to other records", async () => {
    const expense = (await add(owner, "expense", { title: "Hall", category: "venue_catering", confirmed: 30_000_000 })).body.item;
    expect((await add(owner, "payment", { expenseId: "999999", amount: 100 })).status).toBe(400);
    expect((await add(owner, "payment", { expenseId: expense.id, amount: 100, refunded: 200 })).status).toBe(400);
    const paid = await add(owner, "payment", { expenseId: expense.id, amount: 5_000_000, status: "successful", method: "bank" });
    expect(paid.status).toBe(201);
    const refused = await owner.del(`/api/wedding/${wid}/items/expense/${expense.id}`);
    expect(refused.status).toBe(409);
    expect(refused.body.error).toBe("has_payments");
    // cancelling is the way out
    expect((await owner.patch(`/api/wedding/${wid}/items/expense/${expense.id}`, { data: { cancelled: true } })).body.item).toMatchObject({ cancelled: true, title: "Hall" });
  });

  it("clears references when an event or table is removed", async () => {
    const table = (await add(owner, "table", { name: "One" })).body.item;
    const event = (await add(owner, "event", { name: "Haldi", key: "haldi" })).body.item;
    const guest = (await add(owner, "guest", { name: "Seated Person", tableId: table.id, events: [event.id] })).body.item;
    await owner.del(`/api/wedding/${wid}/items/table/${table.id}`);
    await owner.del(`/api/wedding/${wid}/items/event/${event.id}`);
    expect((await items(owner, "guest")).find((g) => g.id === guest.id)).toMatchObject({ tableId: "", events: [] });
  });

  it("imports guests, skipping duplicates", async () => {
    const rows = [{ name: "Ram Sharma", phone: "9812345678", side: "Groom", party: "3" }, { name: "Ram S.", phone: "+977 9812345678" }, { name: "" }, { name: "Sita Rai", meal: "Veg" }];
    const r = await owner.post(`/api/wedding/${wid}/guests/import`, { rows });
    expect(r.body).toMatchObject({ added: 2, duplicates: 1 });
    expect(r.body.errors).toHaveLength(1);
    const ram = (await items(owner, "guest")).find((g) => g.name === "Ram Sharma");
    expect(ram).toMatchObject({ side: "groom", party: 3 });
    // a party size that cannot be right is reported on its row, not changed to something else
    const wrong = await owner.post(`/api/wedding/${wid}/guests/import`, { rows: [{ name: "Too Many", party: "999" }, { name: "Words", party: "3 people" }] });
    expect(wrong.body).toMatchObject({ added: 0 });
    expect(wrong.body.errors.map((x) => x.row)).toEqual([1, 2]);
    expect((await owner.post(`/api/wedding/${wid}/guests/import`, { rows: [] })).status).toBe(400);
  });
});

describe("family access", () => {
  it("gives each role only what it may see and change", async () => {
    const invite = await owner.post(`/api/wedding/${wid}/invites`, { role: "viewer" });
    expect(invite.status).toBe(201);
    expect((await stranger.post("/api/wedding/join", { token: "wrong" })).status).toBe(404);
    const joined = await stranger.post("/api/wedding/join", { token: invite.body.token });
    expect(joined.body.role).toBe("viewer");
    expect((await stranger.post("/api/wedding/join", { token: invite.body.token })).status).toBe(404); // one use

    const seen = (await stranger.get("/api/wedding")).body;
    expect(seen.items.expense).toEqual([]);
    expect(seen.items.payment).toEqual([]);
    expect(seen.wedding.answers.budget).toBe(0);
    expect(seen.wedding.allocation).toEqual({});
    const guest = seen.items.guest.find((g) => g.name === "Ram Sharma");
    expect(guest.phone).toBe("");
    expect(guest.rsvpToken).toBeUndefined();
    expect((await add(stranger, "task", { title: "x" })).status).toBe(403);
    expect((await stranger.patch(`/api/wedding/${wid}`, { answers: { guests: 1 } })).status).toBe(403);
    expect((await stranger.post(`/api/wedding/${wid}/invites`, { role: "bride" })).status).toBe(403);

    const me = seen.members.find((m) => m.you);
    expect((await owner.del(`/api/wedding/${wid}/members/${me.userId}`)).status).toBe(200);
    expect((await stranger.get("/api/wedding")).body.wedding).toBeNull();
  });

  it("lets a coordinator edit a trip without seeing or wiping its price", async () => {
    const trip = (await add(owner, "trip", { type: "janti_bus", price: 2_500_000, driverPhone: "9800000123" })).body.item;
    const invite = await owner.post(`/api/wedding/${wid}/invites`, { role: "coordinator" });
    const helper = await signUp("helper@example.test");
    await helper.post("/api/wedding/join", { token: invite.body.token });
    expect((await items(helper, "trip"))[0].price).toBe(0);
    await helper.patch(`/api/wedding/${wid}/items/trip/${trip.id}`, { data: { passengers: 40, price: 0 } });
    expect((await items(owner, "trip"))[0]).toMatchObject({ passengers: 40, price: 2_500_000 });
  });
});

describe("comments and approvals", () => {
  let parent;
  let helper;
  const member = async (email, role) => {
    const v = await signUp(email);
    const invite = await owner.post(`/api/wedding/${wid}/invites`, { role });
    expect((await v.post("/api/wedding/join", { token: invite.body.token })).status).toBe(200);
    return v;
  };
  const seen = async (v) => (await v.get(`/api/wedding?id=${wid}`)).body.items.comment.map((c) => c.text);

  it("keeps comments on money records away from family without finance access", async () => {
    parent = await member("cm-parent@example.test", "parent");
    helper = await member("cm-helper@example.test", "coordinator");
    const expense = (await add(owner, "expense", { title: "Commented expense", category: "venue_catering", estimated: 100_000 })).body.item;
    const event = (await items(owner, "event"))[0];
    expect((await add(parent, "comment", { itemId: expense.id, text: "too dear" })).status).toBe(201);
    expect((await add(helper, "comment", { itemId: event.id, text: "start earlier" })).status).toBe(201);
    expect((await add(helper, "comment", { itemId: expense.id, text: "sneaky" })).status).toBe(400);
    expect((await add(owner, "comment", { itemId: "999999", text: "nowhere" })).status).toBe(400);
    expect(await seen(owner)).toEqual(expect.arrayContaining(["too dear", "start earlier"]));
    expect(await seen(helper)).toContain("start earlier");
    expect(await seen(helper)).not.toContain("too dear");

    const mine = (await items(owner, "comment")).find((c) => c.text === "too dear");
    expect((await helper.patch(`/api/wedding/${wid}/items/comment/${mine.id}`, { data: { text: "rewritten" } })).status).toBe(400);
    expect((await helper.del(`/api/wedding/${wid}/items/comment/${mine.id}`)).status).toBe(400);
    const eventNote = (await items(owner, "comment")).find((c) => c.text === "start earlier");
    expect((await parent.patch(`/api/wedding/${wid}/items/comment/${eventNote.id}`, { data: { text: "rewritten" } })).status).toBe(403);
    expect((await helper.patch(`/api/wedding/${wid}/items/comment/${eventNote.id}`, { data: { text: "start much earlier", itemId: expense.id } })).body.item.itemId).toBe(event.id);

    expect((await owner.del(`/api/wedding/${wid}/items/expense/${expense.id}`)).status).toBe(200);
    expect(await seen(owner)).not.toContain("too dear");
  });

  it("lets family propose a vendor and only the couple decide", async () => {
    const entry = (await add(parent, "shortlist", { vendorSlug: "some-hall", name: "Some Hall", decision: "proposed" })).body.item;
    const url = `/api/wedding/${wid}/items/shortlist/${entry.id}`;
    expect((await parent.patch(url, { data: { decision: "approved" } })).status).toBe(403);
    expect((await add(parent, "shortlist", { vendorSlug: "other-hall", name: "Other", decision: "approved" })).status).toBe(403);
    const approved = await owner.patch(url, { data: { decision: "approved", decidedBy: "someone else" } });
    expect(approved.body.item).toMatchObject({ decision: "approved", decidedBy: "owner" });
    expect((await parent.patch(url, { data: { decision: "proposed" } })).status).toBe(403);
    expect((await parent.patch(url, { data: { notes: "good parking" } })).body.item).toMatchObject({ decision: "approved", decidedBy: "owner" });
  });

  it("records when a guest was sent the invitation, and does not tell the guest", async () => {
    const guest = (await add(owner, "guest", { name: "Invited Person" })).body.item;
    expect(guest.invitedOn).toBe("");
    const url = `/api/wedding/${wid}/items/guest/${guest.id}`;
    expect((await owner.patch(url, { data: { invitedOn: "yesterday" } })).status).toBe(400);
    expect((await owner.patch(url, { data: { invitedOn: "2026-12-05" } })).body.item.invitedOn).toBe("2026-12-05");
    expect(JSON.stringify((await visitor().get(`/api/rsvp/${guest.rsvpToken}`)).body)).not.toContain("invitedOn");
  });
});

describe("wedding files", () => {
  const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF");
  const cookieOf = async (email) => {
    const r = await fetch(`${base}/api/auth/signin`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password: "planner-test-1" }) });
    return r.headers.get("set-cookie").split(";")[0];
  };
  const upload = (cookie, query, bytes = PDF, type = "application/pdf", extra = {}) =>
    fetch(`${base}/api/wedding/${wid}/documents?${new URLSearchParams(query)}`, { method: "POST", headers: { "content-type": type, ...(cookie ? { cookie } : {}), ...extra }, body: bytes });

  it("keeps only real files, shows them by role and serves them as downloads", async () => {
    const mine = await cookieOf("owner@example.test");
    const helperCookie = await cookieOf("cm-helper@example.test");
    expect((await upload("", { category: "other" })).status).toBe(401);
    expect((await upload(mine, { category: "other" }, PDF, "text/plain")).status).toBe(415);
    expect((await upload(mine, { category: "other" }, Buffer.from("<script>alert(1)</script>"))).status).toBe(415);
    expect((await upload(mine, { category: "secret" })).status).toBe(400);
    expect((await upload(mine, { category: "other" }, PDF, "application/pdf", { origin: "https://evil.example" })).status).toBe(403);
    expect((await upload(mine, { category: "other" }, Buffer.concat([PDF, Buffer.alloc(5 * 1024 * 1024)])).catch(() => ({ status: 413 }))).status).toBe(413);
    expect((await upload(helperCookie, { category: "receipt" })).status).toBe(403);
    expect((await upload(mine, { category: "other", itemId: "999999" })).status).toBe(400);

    const made = await upload(mine, { category: "quotation", name: "..\\..\\hall quote.exe" });
    expect(made.status).toBe(201);
    const { document } = await made.json();
    expect(document).toMatchObject({ filename: "hall quote.exe.pdf", mime: "application/pdf", canDelete: true });

    const task = (await items(owner, "task"))[0];
    const onTask = await (await upload(helperCookie, { category: "other", itemId: task.id, name: "list.pdf" })).json();
    const helper = visitor();
    await helper.post("/api/auth/signin", { email: "cm-helper@example.test", password: "planner-test-1" });
    const shown = (await helper.get(`/api/wedding?id=${wid}`)).body.documents.map((d) => d.filename);
    expect(shown).toEqual(["list.pdf"]);

    const url = `${base}/api/wedding/${wid}/documents/${document.id}`;
    const got = await fetch(url, { headers: { cookie: mine } });
    expect(got.status).toBe(200);
    expect(got.headers.get("content-disposition")).toMatch(/^attachment;/);
    expect(got.headers.get("x-content-type-options")).toBe("nosniff");
    expect(Buffer.from(await got.arrayBuffer()).equals(PDF)).toBe(true);
    expect((await fetch(url, { headers: { cookie: helperCookie } })).status).toBe(404);
    expect((await fetch(url, { headers: { cookie: await cookieOf("stranger@example.test") } })).status).toBe(404);

    expect((await owner.post(`/api/wedding/${wid}/documents/${document.id}/extract`, { consent: true })).body.error).toBe("ai_off");
    const quote = (await add(owner, "quotation", { vendor: "Hall Co" })).body.item;
    expect((await helper.patch(`/api/wedding/${wid}/documents/${document.id}`, { itemId: task.id })).status).toBe(404);
    expect((await owner.patch(`/api/wedding/${wid}/documents/${document.id}`, { itemId: "999999" })).status).toBe(400);
    expect((await owner.patch(`/api/wedding/${wid}/documents/${document.id}`, { itemId: quote.id })).status).toBe(200);
    expect((await owner.del(`/api/wedding/${wid}/items/task/${task.id}`)).status).toBe(200);
    expect((await owner.get(`/api/wedding?id=${wid}`)).body.documents.find((d) => d.id === onTask.document.id).itemId).toBe("");
    expect((await helper.get(`/api/wedding?id=${wid}`)).body.documents).toEqual([]);
    expect((await owner.del(`/api/wedding/${wid}/documents/${document.id}`)).status).toBe(200);
    expect((await fetch(url, { headers: { cookie: mine } })).status).toBe(404);
  });
});

describe("guest RSVP link", () => {
  it("shows a guest only their own invitation and records their reply", async () => {
    const guest = (await add(owner, "guest", { name: "Invited Family", phone: "9807654321", party: 4, notes: "private note" })).body.item;
    const anyone = visitor();
    const view = await anyone.get(`/api/rsvp/${guest.rsvpToken}`);
    expect(view.status).toBe(200);
    expect(view.body.wedding).toMatchObject({ brideName: "Test Bride", city: "pokhara" });
    const text = JSON.stringify(view.body);
    for (const secret of ["9807654321", "private note", "Ram Sharma", "budget"]) expect(text).not.toContain(secret);

    const reply = await anyone.put(`/api/rsvp/${guest.rsvpToken}`, { status: "attending", attending: 99, meal: "veg", name: "Changed", tableId: "1" });
    expect(reply.body.guest).toMatchObject({ status: "attending", attending: 4, meal: "veg", name: "Invited Family" });
    expect((await anyone.put(`/api/rsvp/${guest.rsvpToken}`, { status: "pending" })).status).toBe(400);
    expect((await anyone.get("/api/rsvp/not-a-token")).status).toBe(404);
  });
});

describe("the demonstration workspace", () => {
  it("is labelled a sample, totals Rs 14,00,000 of Rs 15,00,000 and claims no payment or booking", async () => {
    const r = (await (await demo("client")).get("/api/wedding")).body;
    expect(r.wedding.sample).toBe(true);
    expect(r.wedding.answers).toMatchObject({ brideName: "Anisha", groomName: "Aarav", guests: 300, budget: 150_000_000 });
    expect(r.items.expense.reduce((n, e) => n + e.estimated, 0)).toBe(140_000_000);
    expect(r.items.expense.every((e) => e.confirmed === null && e.vendor === "")).toBe(true);
    expect(r.items.payment).toEqual([]);
    expect(r.items.booking).toEqual([]);
  });
});

describe("venue details, price guide and research queue", () => {
  it("publishes a venue's stated facts, and nothing it did not state", async () => {
    const vendor = visitor();
    const made = await vendor.post("/api/auth/signup", { role: "vendor", email: "hall@example.test", password: "planner-test-1", name: "Hall Owner", phone: "9800000555", businessName: "Test Hall Butwal", category: "venues", city: "butwal", accept: true });
    expect(made.status).toBe(201);
    expect((await vendor.put("/api/vendor/venue", { capacity: -1 })).status).toBe(400);
    const saved = await vendor.put("/api/vendor/venue", { capacity: 500, per_plate_from: 150_000, per_plate_to: 200_000, facilities: { parking: true, ac: false }, types: ["party_palace"] });
    expect(saved.body.priceUpdatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const find = async () => (await visitor().get("/api/vendors")).body.vendors.find((v) => v.vendor.business_name_en === "Test Hall Butwal");
    expect(await find()).toBeUndefined(); // still waiting for approval

    const admin = await demo("admin");
    const userId = made.body.user.id;
    await admin.patch(`/api/admin/vendors/${userId}`, { status: "verified" });
    const { vendor: listed } = await find();
    expect(listed.attributes).toMatchObject({ capacity: 500, per_plate_from: 150_000, parking: true, ac: false, type_party_palace: true });
    expect(listed.attributes.generator).toBeUndefined();

    expect((await (await demo("vendor")).get("/api/vendor/venue")).status).toBe(409); // a photography listing
  });

  it("shows only checked, published, unexpired price records", async () => {
    const admin = await demo("admin");
    const record = { service: "venue_catering", title: "Test plate rate", city: "kathmandu", unit: "per_plate", min: 150_000 };
    expect((await visitor().post("/api/admin/price-records", record)).status).toBe(401);
    expect((await admin.post("/api/admin/price-records", { ...record, published: true, status: "research_pending" })).status).toBe(409);
    expect((await admin.post("/api/admin/price-records", { ...record, published: true, status: "published_source" })).status).toBe(409);
    const draft = (await admin.post("/api/admin/price-records", record)).body.record;
    expect((await visitor().get("/api/price-records")).body.records).toEqual([]);
    await admin.patch(`/api/admin/price-records/${draft.id}`, { status: "published_source", published: true, sourceName: "Test source", sourceUrl: "https://example.test/prices", min: 160_000, max: 160_000 });
    expect((await visitor().get("/api/price-records")).body.records).toHaveLength(1);
    const kept = (await admin.get("/api/admin/price-records")).body.records[0];
    expect(kept.history).toHaveLength(2);
    await admin.patch(`/api/admin/price-records/${draft.id}`, { validUntil: "2020-01-01" });
    expect((await visitor().get("/api/price-records")).body.records).toEqual([]);
  });

  it("imports research leads as unverified, without duplicates", async () => {
    const admin = await demo("admin");
    const rows = [
      { name: "Lead One", category: "venues", city: "kathmandu", status: "vendor_confirmed", sourceUrl: "https://example.test/one" },
      { name: "lead one", category: "venues", city: "Kathmandu" },
      { name: "Bad", category: "spaceships", city: "kathmandu" },
      { name: "Bad link", category: "venues", city: "kathmandu", website: "javascript:alert(1)" },
    ];
    const r = await admin.post("/api/admin/research/import", { rows });
    expect(r.body).toMatchObject({ added: 1, duplicates: 1 });
    expect(r.body.errors).toHaveLength(2);
    const [lead] = (await admin.get("/api/admin/research")).body.businesses;
    expect(lead.status).toBe("source_located");
    expect((await admin.patch(`/api/admin/research/${lead.id}`, { status: "vendor_confirmed" })).status).toBe(409);
    expect(JSON.stringify((await visitor().get("/api/vendors")).body)).not.toContain("Lead One");
  });
});

describe("a venue's package terms and spaces", () => {
  it("publishes stated terms in paisa, assumes no deposit, and keeps the price date on the server", async () => {
    const vendor = visitor();
    const made = await vendor.post("/api/auth/signup", { role: "vendor", email: "terms@example.test", password: "planner-test-1", name: "Terms Owner", phone: "9800000556", businessName: "Terms Hall Dharan", category: "venues", city: "dharan", accept: true });
    expect(made.status).toBe(201);
    await (await demo("admin")).patch(`/api/admin/vendors/${made.body.user.id}`, { status: "verified" });

    const terms = { per: "plate", minGuests: 150, hallRental: 40_000, taxStatus: "included", priceDate: "2001-01-01", seasons: [{ from: "2027-01-01", to: "2027-02-01", price: 1800 }] };
    expect((await vendor.put("/api/vendor/profile", { packages: [{ name: "Bad", price: 1, terms: { hallRental: -5 } }] })).status).toBe(400);
    const saved = await vendor.put("/api/vendor/profile", { packages: [{ name: "Silver", price: 1500, inclusions: ["Hall"], terms }, { name: "Plain", price: 90_000 }] });
    expect(saved.status).toBe(200);
    const kept = saved.body.profile.packages[0].terms;
    expect(kept.priceDate).toMatch(/^20[2-9]\d-\d{2}-\d{2}$/);
    expect(kept.priceDate).not.toBe("2001-01-01");
    await vendor.put("/api/vendor/venue", { capacity: 300, profile: { spaces: [{ name: "Main hall", seated: 300 }], landmark: "Bhanu Chowk" } });

    const listed = (await visitor().get("/api/vendors")).body.vendors.find((v) => v.vendor.business_name_en === "Terms Hall Dharan");
    const [silver, plain] = listed.packages;
    expect(silver).toMatchObject({ price: 150_000, price_type: "per_plate", min_guests: 150, advance_percent: null });
    expect(silver.terms).toMatchObject({ hallRental: 4_000_000, taxStatus: "included", seasons: [{ price: 180_000 }] });
    expect(plain.terms).toBeUndefined();
    expect(plain.advance_percent).toBeNull();
    expect(listed.vendor.venue_profile).toMatchObject({ spaces: [{ name: "Main hall", seated: 300 }], landmark: "Bhanu Chowk" });
    expect(listed.vendor.attributes.profile).toBeUndefined();
  });
});

describe("reports, moderation and vendor quotations", () => {
  let vendor;
  let vendorId;
  let slug;
  let admin;
  const listed = async () => (await visitor().get("/api/vendors")).body.vendors.find((v) => v.vendor.business_name_en === "Quote Hall Hetauda");

  beforeAll(async () => {
    vendor = visitor();
    const made = await vendor.post("/api/auth/signup", { role: "vendor", email: "quotes@example.test", password: "planner-test-1", name: "Quote Owner", phone: "9800000557", businessName: "Quote Hall Hetauda", category: "venues", city: "hetauda", accept: true });
    expect(made.status).toBe(201);
    vendorId = made.body.user.id;
    admin = await demo("admin");
    await admin.patch(`/api/admin/vendors/${vendorId}`, { status: "verified" });
    await vendor.put("/api/vendor/profile", { packages: [{ name: "Gold", price: 2000 }] });
    slug = (await listed()).vendor.slug;
  });

  it("takes a report about a public listing for the administrator only", async () => {
    expect((await visitor().post("/api/listings/report", { slug: "no-such-place", reason: "price" })).status).toBe(404);
    expect((await visitor().post("/api/listings/report", { slug, reason: "because" })).status).toBe(400);
    expect((await visitor().post("/api/listings/report", { slug, reason: "price", detail: "Quoted double on the phone" })).status).toBe(201);
    expect((await owner.get("/api/admin/reports")).status).toBe(403);
    const [report] = (await admin.get("/api/admin/reports")).body.reports;
    expect(report).toMatchObject({ slug, reason: "price", status: "open" });
    expect((await admin.patch(`/api/admin/reports/${report.id}`, { status: "resolved", resolution: "Checked with the vendor" })).status).toBe(200);
  });

  it("takes a package off the site while held, and a rename does not bring it back", async () => {
    expect((await admin.put("/api/admin/packages/hold", { userId: vendorId, name: "Gold", hold: true })).status).toBe(400);
    expect((await admin.put("/api/admin/packages/hold", { userId: vendorId, name: "Gold", hold: true, note: "Price does not match" })).status).toBe(200);
    expect((await listed()).packages).toEqual([]);
    const saved = await vendor.put("/api/vendor/profile", { packages: [{ name: "Golden", price: 2000 }] });
    expect(saved.body.profile.held.map((h) => h.name).sort()).toEqual(["Gold", "Golden"]);
    expect((await listed()).packages).toEqual([]);
    for (const name of ["Gold", "Golden"]) await admin.put("/api/admin/packages/hold", { userId: vendorId, name, hold: false });
    expect((await listed()).packages.map((p) => p.name_en)).toEqual(["Golden"]);
  });

  it("sends a quotation to the person who asked, and to no one else", async () => {
    expect((await owner.post("/api/enquiries", { vendorSlug: slug, name: "Owner", phone: "9800000558", message: "Quote for 200 please" })).status).toBe(201);
    const enquiry = (await vendor.get("/api/vendor/enquiries")).body.enquiries[0];
    const url = `/api/vendor/enquiries/${enquiry.id}/quote`;
    expect((await vendor.post(url, { data: { items: [] } })).status).toBe(400);
    expect((await (await demo("vendor")).post(url, { data: { items: [{ name: "x", qty: 1, unitPrice: 1 }] } })).status).toBe(404);
    const sent = await vendor.post(url, { data: { vendor: "Someone else", items: [{ name: "Plate", qty: 200, unitPrice: 150_000 }], deposit: 100_000 } });
    expect(sent.status).toBe(201);
    expect(sent.body).toMatchObject({ visibleToClient: true, quote: { quotation: { vendor: "Quote Hall Hetauda", vendorSlug: slug } } });
    expect((await owner.get("/api/client/quotes")).body.quotes).toHaveLength(1);
    expect((await stranger.get("/api/client/quotes")).body.quotes).toEqual([]);
    expect((await vendor.get("/api/vendor/enquiries")).body.enquiries[0].status).toBe("replied");
    await vendor.del(`/api/vendor/quotes/${sent.body.quote.id}`);
    expect((await owner.get("/api/client/quotes")).body.quotes[0].status).toBe("withdrawn");

    // draft, numbered issue, revision and acceptance
    const items = [{ name: "Hall", qty: 1, unitPrice: 5_000_000, unit: "event" }];
    const made = (await vendor.post(`/api/vendor/enquiries/${enquiry.id}/quotations`, { data: { items, taxMode: "pending" } })).body.quote;
    expect(made).toMatchObject({ status: "draft", ref: "", version: 0 });
    expect((await owner.get("/api/client/quotes")).body.quotes.map((q) => q.id)).not.toContain(made.id);
    expect((await owner.get(`/api/quotes/${made.id}`)).status).toBe(404);
    const first = (await vendor.post(`/api/vendor/quotes/${made.id}/issue`)).body.quote;
    expect(first.ref).toMatch(/^LAG-QTN-\d{4}-\d{6}$/);
    expect(first.ref).not.toBe(sent.body.quote.ref);
    expect((await stranger.get(`/api/quotes/${made.id}`)).status).toBe(404);
    const preview = (await owner.get(`/api/quotes/${made.id}/html`)).body.html;
    expect(preview).toContain(first.ref);
    expect(preview).toContain("tax treatment not confirmed");
    await vendor.put(`/api/vendor/quotes/${made.id}`, { data: { items: [{ ...items[0], name: "<img src=x onerror=alert(1)>" }], taxMode: "none" } });
    const second = (await vendor.post(`/api/vendor/quotes/${made.id}/issue`)).body.quote;
    expect(second).toMatchObject({ ref: first.ref, version: 2 });
    const page = (await owner.get(`/api/quotes/${made.id}/html`)).body.html;
    expect(page).not.toContain("<img");
    expect((await owner.get(`/api/quotes/${made.id}/html?version=1`)).body.html).toContain("SUPERSEDED");
    expect((await owner.post(`/api/client/quotes/${made.id}/respond`, { action: "accept", version: 1, confirm: true })).status).toBe(409);
    expect((await owner.post(`/api/client/quotes/${made.id}/respond`, { action: "accept", version: 2, confirm: true })).body.quote.status).toBe("accepted");
    expect((await vendor.put(`/api/vendor/quotes/${made.id}`, { data: { items } })).status).toBe(409);
    expect((await vendor.del(`/api/vendor/quotes/${made.id}`)).status).toBe(409);
    const checked = (await visitor().get(`/api/quotation-verification/${second.verifyToken}`)).body;
    expect(Object.keys(checked).sort()).toEqual(["issuedAt", "reference", "status", "type", "validUntil", "vendor", "version"]);
    expect((await vendor.post(`/api/vendor/enquiries/${enquiry.id}/quote`, { data: { items, subject: "[insert subject]" } })).status).toBe(400);

    expect((await vendor.post("/api/vendor/payments", { amount: -1, method: "cash", date: "2026-12-05" })).status).toBe(400);
    expect((await vendor.post("/api/vendor/payments", { amount: 500_000, method: "cash", date: "2026-12-05", enquiryId: enquiry.id })).status).toBe(201);
    expect((await vendor.get("/api/vendor/payments")).body.payments).toHaveLength(1);
    expect((await (await demo("vendor")).get("/api/vendor/payments")).body.payments).toEqual([]);
  });

  it("gives the administrator counts and gaps without the couples' details", async () => {
    const stats = (await admin.get("/api/admin/inquiry-stats")).body;
    expect(stats.byStatus.length).toBeGreaterThan(0);
    expect(JSON.stringify(stats)).not.toContain("9800000558");
    const quality = (await admin.get("/api/admin/data-quality")).body;
    expect(quality.listings.find((l) => l.name === "Quote Hall Hetauda").problems).toEqual(expect.arrayContaining(["description", "capacity", "facilities"]));
    expect((await visitor().get("/api/admin/data-quality")).status).toBe(401);
  });
});

describe("assistant without an AI provider", () => {
  it("says so, answers from site data and keeps the history private", async () => {
    expect((await visitor().get("/api/ai/status")).body).toEqual({ configured: false, model: "" });
    expect((await visitor().post("/api/ai/chat", { message: "hello there" })).status).toBe(401);
    const r = await owner.post("/api/ai/chat", { message: "party palaces in Kathmandu for 300 guests", lang: "en" });
    expect(r.status).toBe(200);
    expect(r.body.message.mode).toBe("basic");
    expect(r.body.message.blocks[0].type).toBe("venues");
    const id = r.body.conversationId;
    expect((await owner.get(`/api/ai/conversations/${id}`)).body.messages).toHaveLength(2);
    expect((await stranger.get(`/api/ai/conversations/${id}`)).status).toBe(404);
    expect((await stranger.post("/api/ai/chat", { message: "continue", conversationId: id })).status).toBe(404);
    expect((await stranger.del(`/api/ai/conversations/${id}`)).status).toBe(404);
    expect((await owner.post("/api/ai/chat", { message: "x".repeat(2000) })).status).toBe(400);
  });

  it("logged no server errors", () => {
    expect(stderr).not.toMatch(/TypeError|ReferenceError|SyntaxError|SQLITE|Unhandled/);
  });
});

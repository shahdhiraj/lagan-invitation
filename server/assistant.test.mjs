// @vitest-environment node
/** The assistant's tools, tool loop and basic mode, with a scripted stand-in for the model. No network, no database. */
import { describe, expect, it } from "vitest";
import { askModel, basicAnswer, extractQuotation, quotationRequest, requestFor, RUN, validInput } from "./assistant.mjs";
import { cleanAnswers, clean } from "../src/planner/schema.ts";
import { venueFacts } from "../src/planner/venues.ts";
import { vendors as seed } from "../src/data/seed.ts";

const item = (kind, id, data) => ({ ...clean(kind, data), id: String(id) });

function context(over = {}) {
  return {
    lang: "en",
    today: "2026-12-04",
    wedding: { id: 1, sample: false, allocation: {}, answers: cleanAnswers({ brideName: "Secret Bride", groomName: "Secret Groom", city: "kathmandu", guests: 300, budget: 150_000_000, dateMode: "exact", date: "2027-02-19" }) },
    items: {
      event: [item("event", 1, { key: "wedding", name: "Wedding ceremony", date: "2027-02-19" })],
      expense: [item("expense", 2, { title: "Hall", category: "venue_catering", estimated: 40_000_000, confirmed: 45_000_000, deadline: "2027-01-10" })],
      payment: [item("payment", 3, { expenseId: "2", amount: 10_000_000, status: "successful" })],
      task: [item("task", 4, { title: "Book the hall", due: "2026-12-06" })],
      guest: [item("guest", 5, { name: "Private Guest", phone: "9811111111", party: 2 })],
      quotation: [],
    },
    canSeeFinance: true,
    priceRecords: [],
    venues: seed.filter((v) => v.category_slugs[0] === "venues").map((v) => venueFacts(v, true)),
    vendors: seed.map((v) => ({ slug: v.slug, name: v.business_name_en, nameNe: v.business_name_ne, category: v.category_slugs[0], city: v.city_slug, serviceCities: v.service_area_city_slugs, priceFrom: v.price_from, priceType: v.price_type, sample: true, verified: false })),
    blocked: new Set(),
    packagesOf: () => [],
    ...over,
  };
}

/** a client that answers with the scripted responses in order and records each request */
function scripted(...responses) {
  const requests = [];
  return {
    requests,
    beta: {
      messages: {
        stream: (request) => {
          requests.push(structuredClone({ ...request, tools: undefined }));
          const next = responses.shift();
          return { finalMessage: async () => { if (next instanceof Error) throw next; return next; } };
        },
      },
    },
  };
}
const use = (name, input, id = "t1") => ({ type: "tool_use", id, name, input });
const turn = (content, stop_reason = "tool_use") => ({ content, stop_reason, model: "claude-opus-5-5", usage: { input_tokens: 10, output_tokens: 5 } });
const say = (t) => turn([{ type: "text", text: t }], "end_turn");
const ask = (client, ctx = context()) => askModel({ client, model: "claude-opus-5-5", history: [], message: "venues please", ctx });

describe("assistant tools", () => {
  it("never gives the model guest names, contacts or the couple's names", () => {
    const text = JSON.stringify(RUN.get_wedding({}, context()).model);
    for (const secret of ["Private Guest", "9811111111", "Secret Bride", "Secret Groom"]) expect(text).not.toContain(secret);
  });

  it("keeps money from a member whose role does not include it", () => {
    const ctx = context({ canSeeFinance: false });
    expect(RUN.get_wedding({}, ctx).model.money).toMatch(/does not include/);
    expect(RUN.budget_savings({}, ctx).model.error).toBeTruthy();
    expect(JSON.stringify(RUN.estimate_cost({ guests: 100 }, ctx).model)).not.toContain("budget_rs");
  });

  it("reports sample listings as fictional and unknown facts as unavailable", () => {
    const out = RUN.search_venues({ city: "kathmandu", guests: 300 }, context());
    expect(out.count).toBeGreaterThan(0);
    expect(out.model.venues[0].listing).toMatch(/FICTIONAL/);
    expect(out.model.venues[0].availability).toBe("Availability not confirmed");
    expect(out.model.venues[0].per_plate_rs).toBe("Price on request");
  });

  it("proposals cannot mark things done or agreed, and cannot invent a vendor", () => {
    const out = RUN.propose_changes(
      {
        items: [
          { kind: "task", data: { title: "Call the pandit", status: "done" } },
          { kind: "expense", data: { title: "Flowers", category: "decoration", estimated_rs: 5000, confirmed: 999 } },
          { kind: "shortlist", data: { vendorSlug: "made-up-palace" } },
          { kind: "payment", data: { amount: 100 } },
        ],
      },
      context(),
    );
    const items = out.blocks[0].items;
    expect(items.map((i) => i.kind)).toEqual(["task", "expense"]);
    expect(items[0].data.status).toBe("todo");
    expect(items[1].data).toMatchObject({ estimated: 500_000, confirmed: null });
    expect(out.model.rejected).toHaveLength(2);
  });

  it("checks tool inputs before running them", () => {
    expect(validInput("get_venue", { slug: "x" })).toBe(true);
    expect(validInput("get_venue", {})).toBe(false);
    expect(validInput("search_venues", { guests: "many" })).toBe(false);
    expect(validInput("no_such_tool", {})).toBe(false);
  });
});

describe("assistant tool loop", () => {
  it("runs the tool, sends one user turn of results and builds cards from site data", async () => {
    const client = scripted(turn([use("search_venues", { city: "kathmandu" }, "a"), use("estimate_cost", { guests: 200 }, "b")]), say("Here are some."));
    const out = await ask(client);
    expect(out.text).toBe("Here are some.");
    expect(out.blocks.map((b) => b.type)).toEqual(["venues", "estimate"]);
    expect(out.usage).toMatchObject({ input: 20, output: 10 });
    const results = client.requests[1].messages.at(-1);
    expect(results.role).toBe("user");
    expect(results.content.map((c) => c.tool_use_id)).toEqual(["a", "b"]);
  });

  it("answers a bad tool input with an error result instead of running it", async () => {
    const client = scripted(turn([use("get_venue", {})]), say("Sorry."));
    await ask(client);
    expect(client.requests[1].messages.at(-1).content[0].is_error).toBe(true);
  });

  it("never runs tools from a refused or cut-off turn", async () => {
    await expect(ask(scripted(turn([use("search_venues", {})], "refusal")))).rejects.toMatchObject({ code: "refused" });
    await expect(ask(scripted(turn([use("search_venues", {})], "max_tokens")))).rejects.toMatchObject({ code: "too_long" });
  });

  it("stops after a fixed number of steps", async () => {
    const client = scripted(...Array.from({ length: 10 }, () => turn([use("get_wedding", {})])));
    await expect(ask(client)).rejects.toMatchObject({ code: "too_many_steps" });
    expect(client.requests).toHaveLength(6);
  });

  it("drops the declined attempt's tool call after a model fallback", async () => {
    const content = [use("search_venues", {}, "old"), { type: "fallback", from: {}, to: {} }, use("get_wedding", {}, "new")];
    const client = scripted(turn(content), say("Done."));
    await ask(client);
    expect(client.requests[1].messages.at(-1).content.map((c) => c.tool_use_id)).toEqual(["new"]);
    expect(client.requests[1].messages.at(-2).content.map((c) => c.type)).toEqual(["fallback", "tool_use"]);
  });

  it("asks for fallbacks and effort only on models that take them", () => {
    expect(requestFor("claude-opus-5-5", context(), [])).toMatchObject({ fallbacks: "default", betas: ["server-side-fallback-2026-07-01"], output_config: { effort: "medium" } });
    const other = requestFor("claude-haiku-4-5", context(), []);
    expect(other.fallbacks).toBeUndefined();
    expect(other.output_config).toBeUndefined();
    expect(other.thinking).toBeUndefined();
  });
});

describe("basic mode (no AI provider)", () => {
  it("finds venues for a plain request", () => {
    const out = basicAnswer("party palaces in Kathmandu for 300 guests", context());
    expect(out.blocks[0].type).toBe("venues");
    expect(out.text).toMatch(/Availability is not confirmed/);
    expect(out.text).toMatch(/fictional/i);
  });

  it("estimates and compares with a stated budget, in Nepali", () => {
    const out = basicAnswer("काठमाडौंमा ३०० पाहुनाको खर्च, बजेट १५ लाख", context({ lang: "ne" }));
    expect(out.blocks[0]).toMatchObject({ type: "estimate", guests: 300, budget: 150_000_000 });
    expect(out.text).toContain("रु.");
  });

  it("lists outstanding payments and this week's tasks from the saved wedding", () => {
    expect(basicAnswer("what payments are pending?", context()).blocks[0]).toMatchObject({ type: "payments", items: [{ title: "Hall", outstanding: 35_000_000 }] });
    expect(basicAnswer("what should I do this week?", context()).blocks[0]).toMatchObject({ type: "tasks", items: [{ title: "Book the hall" }] });
  });

  it("asks for a saved wedding when there is none", () => {
    expect(basicAnswer("how can I reduce my budget?", context({ wedding: null, items: null })).text).toMatch(/Save your wedding plan/);
  });
});

describe("reading a quotation file", () => {
  const reply = (body, extra = {}) => ({ stop_reason: "end_turn", model: "claude-opus-5-5", usage: { input_tokens: 10, output_tokens: 5 }, content: [{ type: "text", text: typeof body === "string" ? body : JSON.stringify(body) }], ...extra });
  const read = (response) => {
    const client = scripted(response);
    return extractQuotation({ client, model: "claude-opus-5-5", mime: "application/pdf", data: "JVBERg==" }).then((out) => ({ out, client }));
  };

  it("sends the file as data, with no tools", () => {
    const pdf = quotationRequest("claude-opus-5-5", "application/pdf", "AAAA");
    expect(pdf.messages[0].content[0]).toEqual({ type: "document", source: { type: "base64", media_type: "application/pdf", data: "AAAA" } });
    expect(pdf.tools).toBeUndefined();
    expect(pdf.output_config.format.type).toBe("json_schema");
    expect(quotationRequest("claude-opus-5-5", "image/png", "AAAA").messages[0].content[0].type).toBe("image");
  });

  it("turns rupees into paisa itself and bounds what the model copied", async () => {
    const { out } = await read(reply({
      vendor: "Hall Co", service: "Venue", date: "2083-01-01 BS", validUntil: "2027-01-31", guests: -4,
      items: [{ name: "Plate", qty: 200.4, unitPrice: 1500.5, included: false }, { name: "", qty: 1, unitPrice: 1, included: false }],
      discount: -100, serviceChargePct: 500, taxPct: 13, deposit: 50000, statedTotal: 339113, terms: "", cancellation: "", unread: "Date is in BS",
    }));
    expect(out.quotation).toMatchObject({ vendor: "Hall Co", status: "review", date: "", validUntil: "2027-01-31", guests: 0, items: [{ name: "Plate", qty: 200, unitPrice: 150_050 }], discount: 0, serviceChargePct: 0, taxPct: 13, deposit: 5_000_000 });
    expect(out.statedTotal).toBe(33_911_300);
    expect(out.unread).toBe("Date is in BS");
    expect(out.usage).toMatchObject({ input: 10, output: 5 });
  });

  it("gives nothing when the model declines, is cut off or answers with anything but the form", async () => {
    await expect(read(reply("{}", { stop_reason: "refusal" }))).rejects.toMatchObject({ code: "refused" });
    await expect(read(reply("{", { stop_reason: "max_tokens" }))).rejects.toMatchObject({ code: "too_long" });
    await expect(read(reply("Here is your quotation"))).rejects.toMatchObject({ code: "unreadable" });
  });
});

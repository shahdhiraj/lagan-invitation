import { describe, expect, it } from "vitest";
import { calendarEntries } from "./calendar.ts";
import { clean } from "./schema.ts";
import type { Collections } from "./types.ts";
import { KINDS } from "./types.ts";

const empty = () => Object.fromEntries(KINDS.map((k) => [k, []])) as unknown as Collections;

describe("plan calendar", () => {
  it("lists only dated, still-open things, and payments only when asked", () => {
    const items = empty();
    items.event = [{ id: "1", ...clean("event", { name: "Wedding", date: "2027-02-10", start: "11:00" }) }, { id: "2", ...clean("event", { name: "Undated" }) }] as Collections["event"];
    items.task = [{ id: "3", ...clean("task", { title: "Book band", due: "2027-02-01" }) }, { id: "4", ...clean("task", { title: "Done", due: "2027-02-02", status: "done" }) }] as Collections["task"];
    items.expense = [
      { id: "5", ...clean("expense", { title: "Hall", category: "venue_catering", confirmed: 100_000, deadline: "2027-02-05" }) },
      { id: "6", ...clean("expense", { title: "Paid off", category: "venue_catering", confirmed: 100_000, deadline: "2027-02-06" }) },
    ] as Collections["expense"];
    items.payment = [{ id: "7", ...clean("payment", { expenseId: "6", amount: 100_000, status: "successful" }) }] as Collections["payment"];
    expect(calendarEntries(items, true).map((e) => `${e.date} ${e.title}`)).toEqual(["2027-02-01 Book band", "2027-02-05 Hall", "2027-02-10 Wedding"]);
    expect(calendarEntries(items, false).map((e) => e.title)).toEqual(["Book band", "Wedding"]);
  });
});

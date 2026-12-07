/** The dated things in a wedding plan, for the calendar view. Only dates the family entered; none are suggested. */
import { budgetSummary } from "./finance.ts";
import type { Collections } from "./types.ts";

export type CalendarEntry = { date: string; kind: "event" | "task" | "payment"; id: string; title: string; time: string };

export function calendarEntries(items: Collections, includePayments: boolean): CalendarEntry[] {
  const out: CalendarEntry[] = [
    ...items.event.filter((e) => e.date).map((e): CalendarEntry => ({ date: e.date, kind: "event", id: e.id, title: e.name, time: e.start })),
    ...items.task.filter((x) => x.due && x.status !== "done").map((x): CalendarEntry => ({ date: x.due, kind: "task", id: x.id, title: x.title, time: "" })),
    // what is still owed, by the same arithmetic as the budget screens
    ...(includePayments
      ? budgetSummary(0, items.expense, items.payment, {}).upcoming.map((u): CalendarEntry => ({ date: u.expense.deadline, kind: "payment", id: u.expense.id, title: u.expense.title, time: "" }))
      : []),
  ];
  const order = { event: 0, payment: 1, task: 2 };
  return out.filter((x) => x.date).sort((a, b) => a.date.localeCompare(b.date) || order[a.kind] - order[b.kind] || a.time.localeCompare(b.time));
}

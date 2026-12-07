/** The planner's records as spreadsheet rows, and the guest head-counts. */
import { stayCost } from "@/planner/finance";
import type { Guest, MenuDish, SeatingTable, Stay, Task, Trip, WeddingEventItem } from "@/planner/types";

export const byDue = (a: Task, b: Task) => (a.due || "9999").localeCompare(b.due || "9999");
export const byWhen = (a: WeddingEventItem, b: WeddingEventItem) => (a.date || "9999").localeCompare(b.date || "9999") || (a.start || "99").localeCompare(b.start || "99");

/** people counted, not rows: one invitation can be a family of five */
export function guestCounts(guests: Guest[]) {
  const people = (list: Guest[], get: (g: Guest) => number) => list.reduce((s, g) => s + get(g), 0);
  return {
    invited: people(guests, (g) => g.party),
    attending: people(guests.filter((g) => g.status === "attending"), (g) => g.attending || g.party),
    pending: people(guests.filter((g) => g.status === "pending"), (g) => g.party),
    stay: people(guests.filter((g) => g.accommodation && g.status !== "declined"), (g) => (g.status === "attending" && g.attending) || g.party),
    ride: people(guests.filter((g) => g.transport && g.status !== "declined"), (g) => (g.status === "attending" && g.attending) || g.party),
  };
}

export const guestRows = (guests: Guest[], tables: SeatingTable[]) => [
  ["name", "phone", "email", "family", "side", "party", "status", "attending", "meal", "accommodation", "transport", "table", "vip", "accessible", "notes", "invitation sent"],
  ...guests.map((g) => [g.name, g.phone, g.email, g.group, g.side, g.party, g.status, g.attending, g.meal, g.accommodation ? "yes" : "", g.transport ? "yes" : "", tables.find((x) => x.id === g.tableId)?.name ?? "", g.vip ? "yes" : "", g.accessible ? "yes" : "", g.notes, g.invitedOn ?? ""]),
];

export const taskRows = (tasks: Task[]) => [["title", "stage", "due", "assignee", "priority", "status", "notes"], ...[...tasks].sort(byDue).map((x) => [x.title, x.stage, x.due, x.assignee, x.priority, x.status, x.notes])];

export const eventRows = (events: WeddingEventItem[]) => [
  ["date", "start", "end", "ceremony", "venue", "guests", "coordinator", "vendors and arrivals", "equipment", "catering", "notes"],
  ...[...events].sort(byWhen).map((e) => [e.date, e.start, e.end, e.name, e.venue, e.guests, e.coordinator, e.vendors, e.equipment, e.catering, e.notes]),
];

export const menuRows = (menu: MenuDish[], eventName: (id: string) => string) => [
  ["ceremony", "course", "dish", "diet", "allergens", "price per plate (NPR)", "approved", "notes"],
  ...menu.map((m) => [eventName(m.eventId), m.course, m.name, m.diet, m.allergens, m.perPlate / 100 || "", m.approved ? "yes" : "", m.notes]),
];

export const stayRows = (stays: Stay[]) => [
  ["name", "type", "status", "rooms", "room type", "people per room", "check-in", "check-out", "per room per night (NPR)", "total (NPR)", "meals", "who stays", "notes"],
  ...stays.map((s) => [s.name, s.type, s.status, s.rooms, s.roomType, s.capacity, s.checkIn, s.checkOut, s.nightly / 100 || "", stayCost(s) / 100 || "", s.meals ? "yes" : "", s.allocation, s.notes]),
];

export const tripRows = (trips: Trip[]) => [
  ["type", "status", "vendor", "seats", "passengers", "driver", "driver phone", "pick-up", "drop-off", "leaves", "price (NPR)", "notes"],
  ...trips.map((x) => [x.type, x.status, x.vendor, x.capacity, x.passengers, x.driver, x.driverPhone, x.pickup, x.destination, x.departAt.replace("T", " "), x.price / 100 || "", x.notes]),
];

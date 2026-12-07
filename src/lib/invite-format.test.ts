import { describe, expect, it } from "vitest";
import { calendarUrl, cleanGuestName, formatTime, nepalTimeToEpoch, nepalToday, weekdayLong } from "./invite-format";

describe("formatTime", () => {
  it("uses AM/PM in English", () => {
    expect(formatTime("09:00", "en")).toBe("9:00 AM");
    expect(formatTime("12:30", "en")).toBe("12:30 PM");
    expect(formatTime("00:15", "en")).toBe("12:15 AM");
    expect(formatTime("18:00", "en")).toBe("6:00 PM");
  });
  it("names the part of the day in Nepali and Hindi", () => {
    expect(formatTime("09:00", "ne")).toBe("बिहान ९:००");
    expect(formatTime("15:00", "ne")).toBe("दिउँसो ३:००");
    expect(formatTime("18:00", "ne")).toBe("साँझ ६:००");
    expect(formatTime("20:30", "ne")).toBe("बेलुका ८:३०");
    expect(formatTime("09:00", "hi")).toBe("सुबह ९:००");
    expect(formatTime("15:00", "hi")).toBe("दोपहर ३:००");
    expect(formatTime("18:00", "hi")).toBe("शाम ६:००");
  });
  it("passes bad input through", () => {
    expect(formatTime("25:00", "en")).toBe("25:00");
  });
});

describe("weekdayLong", () => {
  it("names the weekday in all languages", () => {
    expect(weekdayLong("2027-02-19", "en")).toBe("Friday");
    expect(weekdayLong("2027-02-19", "ne")).toBe("शुक्रबार");
    expect(weekdayLong("2027-02-19", "hi")).toBe("शुक्रवार");
  });
});

describe("Nepal time", () => {
  it("converts Nepal time to UTC (+05:45)", () => {
    expect(new Date(nepalTimeToEpoch("2027-02-19", "11:00")).toISOString()).toBe("2027-02-19T05:15:00.000Z");
  });
  it("works out today's date in Nepal", () => {
    // 19:00 UTC is 00:45 the next day in Kathmandu
    expect(nepalToday(Date.parse("2027-02-07T19:00:00Z"))).toBe("2027-02-08");
    expect(nepalToday(Date.parse("2027-02-07T18:00:00Z"))).toBe("2027-02-07");
  });
});

describe("calendarUrl", () => {
  it("builds a Google Calendar link in UTC", () => {
    const u = new URL(calendarUrl({ title: "Wedding", iso: "2027-02-19", time: "11:00", location: "Lalitpur" }));
    expect(u.searchParams.get("dates")).toBe("20270219T051500Z/20270219T081500Z");
    expect(u.searchParams.get("text")).toBe("Wedding");
    expect(u.searchParams.get("location")).toBe("Lalitpur");
  });
});

describe("cleanGuestName", () => {
  it("trims, collapses spaces, strips markup characters and caps length", () => {
    expect(cleanGuestName("  Ram   mama <b> ")).toBe("Ram mama b");
    expect(cleanGuestName(null)).toBe("");
    expect(cleanGuestName("x".repeat(80))).toHaveLength(60);
  });
});

import { beforeEach, describe, expect, it } from "vitest";
import { accountText, fill } from "@/i18n/account";
import { DEFAULT_PREFS, deleteAllData, exportAllData, getAccount, initialsOf, markNotificationsSeen, profileCompleteness, signIn, signOut, updateAccount, updatePrefs } from "./account";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
  } as Storage;
});

describe("the local account", () => {
  it("starts signed out, signs in, and signs out without touching other data", () => {
    expect(getAccount()).toBeNull();
    store.set("lagan.wedding.v1", "{}");
    const a = signIn({ name: "Sita Sharma", phone: "9841234567" });
    expect(a.name).toBe("Sita Sharma");
    expect(a.role).toBe("client");
    expect(a.prefs).toEqual(DEFAULT_PREFS);
    expect(getAccount()?.phone).toBe("9841234567");
    signOut();
    expect(getAccount()).toBeNull();
    expect(store.get("lagan.wedding.v1")).toBe("{}");
  });

  it("signing in again keeps the profile and merges only what is given", () => {
    signIn({ name: "Sita Sharma", email: "s@example.com" });
    updateAccount({ city: "Lalitpur" });
    const again = signIn({ phone: "9800000000" });
    expect(again.name).toBe("Sita Sharma");
    expect(again.city).toBe("Lalitpur");
    expect(again.phone).toBe("9800000000");
    expect(signIn({ name: "" }).name).toBe("Sita Sharma");
  });

  it("validates what it stores: a bad date, tone or language falls back", () => {
    signIn({ name: "A" });
    updateAccount({ weddingDate: "05/12/2026", tone: 99 });
    const a = getAccount()!;
    expect(a.weddingDate).toBe("");
    expect(a.tone).toBe(0);
    updateAccount({ weddingDate: "2026-12-05", tone: 3 });
    expect(getAccount()).toMatchObject({ weddingDate: "2026-12-05", tone: 3 });
    updatePrefs({ language: "ne", notifyProduct: true });
    expect(getAccount()?.prefs).toMatchObject({ language: "ne", notifyProduct: true, notifyReplies: true });
    store.set("lagan.account.v1", JSON.stringify({ name: "X", prefs: { language: "xx", compact: "yes" } }));
    expect(getAccount()?.prefs).toMatchObject({ language: "en", compact: false });
    store.set("lagan.account.v1", "not json");
    expect(getAccount()).toBeNull();
  });

  it("does nothing when nobody is signed in", () => {
    expect(updateAccount({ name: "X" })).toBeNull();
    expect(updatePrefs({ compact: true })).toBeNull();
    markNotificationsSeen();
    expect(getAccount()).toBeNull();
  });

  it("marks the bell as read", () => {
    signIn({ name: "A" });
    const before = getAccount()!.seenAt;
    markNotificationsSeen();
    expect(getAccount()!.seenAt >= before).toBe(true);
  });

  it("exports everything Lagan keeps and deletes it on request", () => {
    signIn({ name: "Sita" });
    store.set("lagan.wedding.v1", JSON.stringify({ heading: "x" }));
    store.set("lagan-local-rsvps", JSON.stringify([1, 2]));
    store.set("someone-elses-key", "keep");
    const out = JSON.parse(exportAllData());
    expect(Object.keys(out.data).sort()).toEqual(["lagan-local-rsvps", "lagan.account.v1", "lagan.wedding.v1"]);
    expect(out.data["lagan-local-rsvps"]).toEqual([1, 2]);
    deleteAllData();
    expect(getAccount()).toBeNull();
    expect(store.has("lagan.wedding.v1")).toBe(false);
    expect(store.has("lagan-local-rsvps")).toBe(false);
    expect(store.get("someone-elses-key")).toBe("keep");
  });
});

describe("profile helpers and texts", () => {
  it("makes initials and measures completeness", () => {
    expect(initialsOf("Sita Kumari Sharma")).toBe("SS");
    expect(initialsOf("  sita ")).toBe("S");
    expect(initialsOf("")).toBe("");
    const a = signIn({ name: "Sita", phone: "9841234567" });
    expect(profileCompleteness(a)).toEqual({ percent: 40, missing: ["email", "city", "weddingDate"] });
  });

  it("has every word in all three languages", () => {
    const en = Object.keys(accountText("en")).sort();
    expect(Object.keys(accountText("ne")).sort()).toEqual(en);
    expect(Object.keys(accountText("hi")).sort()).toEqual(en);
    expect(fill(accountText("en").completeness, { p: 60 })).toBe("Profile 60% complete");
    for (const k of en) {
      expect(accountText("ne")[k as keyof ReturnType<typeof accountText>].length, k).toBeGreaterThan(0);
    }
  });
});

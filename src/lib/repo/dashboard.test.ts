import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invitations } from "@/data/invitations";
import { INVITE_DESIGNS } from "@/lib/types";
import {
  addDashboardRsvp,
  deleteDashboardRsvp,
  getDemoRole,
  listAdminReviews,
  listAdminVendors,
  listChecklist,
  listDashboardInvitations,
  listDashboardRsvps,
  listShortlist,
  removeAdminReview,
  resetAllDemoData,
  saveChecklist,
  saveCustomInvitation,
  setDemoRole,
  toggleShortlist,
  updateAdminVendor,
} from "./dashboard";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe("dashboard repository", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMemoryStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("exposes every template demo through listDashboardInvitations", () => {
    const all = listDashboardInvitations();
    expect(all.length).toBe(INVITE_DESIGNS.length);
    const envelopeDemo = all.find((i) => i.design === "envelope");
    expect(envelopeDemo?.slug).toBe("nisha-rohan");
    expect(envelopeDemo?.ceremonies.length).toBeGreaterThanOrEqual(3);
  });

  it("merges invitation section toggles and custom fields and restores on reset", () => {
    const slug = invitations[0].slug;
    const updated = saveCustomInvitation(slug, {
      design: "durbar",
      hashtag: "#TestHashtag",
      sections: { showStory: false, showSaptapadi: false },
    });

    expect(updated?.design).toBe("durbar");
    expect(updated?.hashtag).toBe("#TestHashtag");
    expect(updated?.sections?.showStory).toBe(false);
    expect(updated?.sections?.showSaptapadi).toBe(false);
    expect(listDashboardInvitations().find((i) => i.slug === slug)?.design).toBe("durbar");
    expect(saveCustomInvitation("non-existent-slug", { hashtag: "#None" })).toBeNull();

    resetAllDemoData();
    const restored = listDashboardInvitations().find((i) => i.slug === slug);
    expect(restored?.design).toBe(invitations[0].design);
  });

  it("seeds demo RSVPs, supports add and delete, and preserves empty state cleanly", () => {
    const slug = invitations[0].slug;
    const seeded = listDashboardRsvps(slug);
    expect(seeded.length).toBeGreaterThanOrEqual(5);

    const afterAdd = addDashboardRsvp(slug, {
      guest_name: "Anil & Kavita",
      phone: "+977 9801112233",
      attending: true,
      guests: 2,
      ceremonies: ["wedding"],
      message: "Blessings!",
    });
    const created = afterAdd.find((r) => r.guest_name === "Anil & Kavita");
    expect(created).toBeDefined();
    expect(afterAdd.length).toBe(seeded.length + 1);

    const afterDelete = deleteDashboardRsvp(created!.id, slug);
    expect(afterDelete.find((r) => r.id === created!.id)).toBeUndefined();
    expect(afterDelete.length).toBe(seeded.length);
  });

  it("persists checklist, shortlist, and demo role toggles", () => {
    setDemoRole("admin");
    expect(getDemoRole()).toBe("admin");

    const tasks = listChecklist();
    const nextTasks = saveChecklist([...tasks, { id: "chk-new", title: "Book photographer", category: "Photo", done: false }]);
    expect(nextTasks.some((t) => t.id === "chk-new")).toBe(true);
    expect(listChecklist().some((t) => t.id === "chk-new")).toBe(true);

    const initialShortlist = listShortlist();
    const firstSlug = initialShortlist[0];
    const toggledOff = toggleShortlist(firstSlug);
    expect(toggledOff.includes(firstSlug)).toBe(false);
    const toggledBack = toggleShortlist(firstSlug);
    expect(toggledBack.includes(firstSlug)).toBe(true);
  });

  it("applies admin vendor overrides and moderates reviews", () => {
    const vendors = listAdminVendors();
    const target = vendors[0];
    const updated = updateAdminVendor(target.id, {
      verification_status: "verified",
      tier: "featured",
    });
    const modified = updated.find((v) => v.id === target.id);
    expect(modified?.verification_status).toBe("verified");
    expect(modified?.tier).toBe("featured");

    const reviews = listAdminReviews();
    expect(reviews.length).toBeGreaterThan(0);
    const firstReviewId = reviews[0].id;
    const afterRemove = removeAdminReview(firstReviewId);
    expect(afterRemove.find((r) => r.id === firstReviewId)).toBeUndefined();
  });

  it("does not throw when localStorage is unavailable in Node", () => {
    vi.unstubAllGlobals();
    // Ensure global localStorage is undefined (Node test environment default)
    expect(() => listDashboardInvitations()).not.toThrow();
    expect(() => listAdminVendors()).not.toThrow();
    expect(() => resetAllDemoData()).not.toThrow();
  });
});

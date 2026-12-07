import { describe, expect, it } from "vitest";
import { passwordLevel } from "@/pages/SignUpPage";
import { safeNext } from "@/pages/SignInPage";
import { listingCompleteness, type VendorProfile } from "@/lib/vendorApi";

describe("safeNext (where to go after sign-in)", () => {
  it("returns to the page the visitor came from", () => {
    expect(safeNext("/en/v/some-vendor", "en", "client")).toBe("/en/v/some-vendor");
  });
  it("never leaves the site or the language", () => {
    expect(safeNext("//evil.example", "en", "client")).toBe("/en/dashboard/client");
    expect(safeNext("https://evil.example", "en", "client")).toBe("/en/dashboard/client");
    expect(safeNext("/ne/search", "en", "client")).toBe("/en/dashboard/client");
  });
  it("sends each role to its own dashboard, not another role's", () => {
    expect(safeNext("/en/dashboard/admin", "en", "vendor")).toBe("/en/dashboard/vendor");
    expect(safeNext("/en/dashboard/client?tab=guests", "en", "client")).toBe("/en/dashboard/client?tab=guests");
    expect(safeNext(null, "en", "admin")).toBe("/en/dashboard/admin");
  });
});

describe("passwordLevel", () => {
  it("is 0 under 8 characters", () => {
    expect(passwordLevel("")).toBe(0);
    expect(passwordLevel("abc123")).toBe(0);
  });
  it("rises with length and variety, capped at 4", () => {
    expect(passwordLevel("abcdefgh")).toBe(1);
    expect(passwordLevel("correct horse battery")).toBeGreaterThanOrEqual(2);
    expect(passwordLevel("Correct-Horse-9-Battery!")).toBe(4);
    expect(passwordLevel("a".repeat(80))).toBeLessThanOrEqual(4);
  });
});

const profile = (over: Partial<VendorProfile> = {}): VendorProfile => ({
  slug: "x", businessName: "X", companyType: "individual", category: "photographers", city: "kathmandu", address: "", descriptionEn: "", descriptionNe: "",
  phone: "", whatsapp: "", website: "", priceFrom: 0, priceTo: 0, priceType: "from", services: [], languages: [], packages: [],
  status: "pending", tier: "free", reviewNote: "", updatedAt: "", ...over,
});

describe("listingCompleteness", () => {
  it("lists exactly what is missing", () => {
    const r = listingCompleteness(profile());
    expect(r.percent).toBe(0);
    expect(r.missing).toEqual(["description", "address", "phone", "price", "services", "packages"]);
  });
  it("reaches 100 when everything is filled in", () => {
    const r = listingCompleteness(
      profile({ descriptionEn: "Two photographers, same-week previews, and an album for every wedding.", address: "Lazimpat", phone: "9841112233", priceFrom: 45000, services: ["Photo"], packages: [{ name: "Basic", price: 1, inclusions: [] }] }),
    );
    expect(r).toEqual({ percent: 100, missing: [] });
  });
});

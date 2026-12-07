/** The browser's side of the marketplace routes: listing reports, moderation, figures and vendor payment notes. Quotations are in quoteApi.ts. */
import type { Problem, Duplicate } from "@/planner/quality";
import { api } from "./api";

export const REPORT_REASONS = ["wrong_info", "not_exist", "price", "offensive", "other"] as const;

export type ListingReport = { id: number; slug: string; reason: string; detail: string; contact: string; status: "open" | "resolved" | "dismissed"; resolution: string; createdAt: string };
export type ModeratedPackage = { userId: number; business: string; category: string; name: string; price: number; inclusions: string[]; priceDate: string; held: boolean; note: string };
export type InquiryStats = {
  byStatus: { status: string; n: number }[];
  byMonth: { month: string; n: number; booked: number }[];
  byCategory: { category: string; n: number }[];
  waiting: { business: string; n: number; oldest: string }[];
  undelivered: number;
};
export type DataQuality = {
  listings: { id: string; name: string; category: string; status: string; problems: Problem[] }[];
  total: number;
  duplicates: Duplicate[];
  expiredPrices: { id: number; title: string; validUntil: string }[];
};
export type VendorPayment = { id: number; enquiryId: number | null; amount: number; method: string; date: string; note: string; createdAt: string };

export const marketApi = {
  report: (body: { slug: string; reason: string; detail: string; contact: string; website: string }) => api("/api/listings/report", { body }),

  reports: () => api<{ reports: ListingReport[] }>("/api/admin/reports").then((r) => r.reports),
  reviewReport: (id: number, status: ListingReport["status"], resolution: string) => api(`/api/admin/reports/${id}`, { method: "PATCH", body: { status, resolution } }),
  packages: () => api<{ packages: ModeratedPackage[] }>("/api/admin/packages").then((r) => r.packages),
  holdPackage: (userId: number, name: string, hold: boolean, note = "") => api("/api/admin/packages/hold", { method: "PUT", body: { userId, name, hold, note } }),
  inquiryStats: () => api<InquiryStats>("/api/admin/inquiry-stats"),
  dataQuality: () => api<DataQuality>("/api/admin/data-quality"),

  vendorPayments: () => api<{ payments: VendorPayment[] }>("/api/vendor/payments").then((r) => r.payments),
  addPayment: (body: { enquiryId?: number; amount: number; method: string; date: string; note: string }) => api("/api/vendor/payments", { body }),
  removePayment: (id: number) => api(`/api/vendor/payments/${id}`, { method: "DELETE" }),
};

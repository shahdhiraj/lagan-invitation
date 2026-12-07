import { api } from "./api";
import type { PackageTerms } from "@/planner/packages";

export type Enquiry = { id: number; name: string; phone: string; email: string; event_date: string; guests: number; message: string; status: "new" | "replied" | "booked" | "closed"; note: string; created_at: string };

export type Pkg = { name: string; price: number; inclusions: string[]; terms?: PackageTerms };

export type VendorProfile = {
  slug: string;
  businessName: string;
  companyType: string;
  category: string;
  city: string;
  address: string;
  descriptionEn: string;
  descriptionNe: string;
  phone: string;
  whatsapp: string;
  website: string;
  priceFrom: number;
  priceTo: number;
  priceType: "fixed" | "from" | "per_plate" | "per_hour";
  services: string[];
  languages: string[];
  packages: Pkg[];
  status: "pending" | "verified" | "rejected";
  tier: "free" | "verified" | "featured";
  reviewNote: string;
  updatedAt: string;
  /** packages taken down for review, with why */
  held?: { name: string; note: string }[];
};

export type Block = { date: string; status: "booked" | "blocked"; note: string };

export const vendorApi = {
  profile: () => api<{ profile: VendorProfile }>("/api/vendor/profile").then((r) => r.profile),
  saveProfile: (p: Partial<VendorProfile>) => api<{ profile: VendorProfile }>("/api/vendor/profile", { method: "PUT", body: p }).then((r) => r.profile),
  enquiries: () => api<{ enquiries: Enquiry[] }>("/api/vendor/enquiries").then((r) => r.enquiries),
  updateEnquiry: (id: number, patch: Partial<Pick<Enquiry, "status" | "note">>) => api<{ enquiry: Enquiry }>(`/api/vendor/enquiries/${id}`, { method: "PATCH", body: patch }).then((r) => r.enquiry),
  blocks: () => api<{ blocks: Block[] }>("/api/vendor/availability").then((r) => r.blocks),
  setBlock: (date: string, status: "free" | "booked" | "blocked", note = "") => api<{ blocks: Block[] }>("/api/vendor/availability", { method: "PUT", body: { date, status, note } }).then((r) => r.blocks),
};

/** how complete a listing is, 0-100, and what is still missing (each missing item names the field to fill in) */
export function listingCompleteness(p: VendorProfile): { percent: number; missing: string[] } {
  const checks: [string, boolean][] = [
    ["description", p.descriptionEn.trim().length >= 40],
    ["address", p.address.trim().length > 3],
    ["phone", p.phone.trim().length > 6],
    ["price", p.priceFrom > 0],
    ["services", p.services.length > 0],
    ["packages", p.packages.length > 0],
  ];
  const missing = checks.filter(([, ok]) => !ok).map(([k]) => k);
  return { percent: Math.round(((checks.length - missing.length) / checks.length) * 100), missing };
}

export type AdminOverview = {
  users: { total: number; client: number; vendor: number; admin: number; suspended: number; last7: number };
  vendors: { total: number; pending: number; verified: number; rejected: number; featured: number; byCategory: Record<string, number>; byCity: Record<string, number> };
  enquiries: { total: number; new: number; booked: number; last7: number };
  invitations: { saved: number };
  sessions: number;
};
export type AdminUser = { id: number; email: string; role: "client" | "vendor" | "admin"; name: string; phone: string; city: string; status: "active" | "suspended"; isDemo: boolean; createdAt: string; lastLoginAt: string | null };
export type AdminVendor = {
  userId: number;
  slug: string;
  businessName: string;
  companyType: string;
  category: string;
  city: string;
  phone: string;
  status: "pending" | "verified" | "rejected";
  tier: "free" | "verified" | "featured";
  reviewNote: string;
  ownerEmail: string;
  ownerName: string;
  description: string;
  priceFrom: number;
  enquiries: number;
  createdAt: string;
  updatedAt: string;
};
/** an account's saved invitation, as the admin registry lists it */
export type AdminInvitation = {
  userId: number;
  ownerName: string;
  ownerEmail: string;
  role: "client" | "vendor" | "admin";
  isDemo: boolean;
  template: string;
  hasDetails: boolean;
  groom: string;
  bride: string;
  date: string;
  dateLabel: string;
  events: number;
  updatedAt: string;
};

export const adminApi = {
  overview: () => api<AdminOverview>("/api/admin/overview"),
  users: (q = "", role = "") => api<{ users: AdminUser[] }>(`/api/admin/users?q=${encodeURIComponent(q)}${role ? `&role=${role}` : ""}`).then((r) => r.users),
  setUserStatus: (id: number, status: "active" | "suspended") => api(`/api/admin/users/${id}`, { method: "PATCH", body: { status } }),
  deleteUser: (id: number) => api(`/api/admin/users/${id}`, { method: "DELETE" }),
  vendors: () => api<{ vendors: AdminVendor[] }>("/api/admin/vendors").then((r) => r.vendors),
  reviewVendor: (userId: number, patch: { status?: AdminVendor["status"]; tier?: AdminVendor["tier"]; reviewNote?: string }) => api(`/api/admin/vendors/${userId}`, { method: "PATCH", body: patch }),
  invitations: () => api<{ invitations: AdminInvitation[] }>("/api/admin/invitations").then((r) => r.invitations),
  invitation: (userId: number) => api<{ invitation: { template: string; wedding: unknown } }>(`/api/admin/invitations/${userId}`).then((r) => r.invitation),
};

export const clientApi = {
  enquiries: () => api<{ enquiries: { id: number; vendor_slug: string; event_date: string; guests: number; message: string; status: string; created_at: string }[] }>("/api/client/enquiries").then((r) => r.enquiries),
};

export const publicApi = {
  sendEnquiry: (body: { vendorSlug: string; name: string; phone?: string; email?: string; eventDate?: string; guests?: number; message: string; website?: string }) => api<{ ok: true; id: number; delivered: boolean }>("/api/enquiries", { body }),
};

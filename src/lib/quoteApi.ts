/** The browser's side of the quotation routes. */
import type { Locale } from "@/lib/types";
import type { PaymentStep, Quotation } from "@/planner/types";
import { api } from "./api";

export type QuoteData = Omit<Quotation, "id">;
export type QuoteStatus = "draft" | "sent" | "viewed" | "revision_requested" | "accepted" | "declined" | "expired" | "withdrawn";
export const OPEN_STATUSES: QuoteStatus[] = ["sent", "viewed", "revision_requested"];

export type VendorQuote = {
  id: number;
  enquiryId: number;
  ref: string;
  version: number;
  status: QuoteStatus;
  createdAt: string;
  updatedAt: string;
  validUntil: string;
  quotation: QuoteData;
  total: number;
  /** what the customer wrote when asking for changes or declining */
  note: string;
  verifyToken: string;
  /** the vendor only */
  draft?: QuoteData | null;
  customer?: { name: string; phone: string; email: string; eventDate: string; guests: number };
};
export type QuoteDetail = { quote: VendorQuote; versions: { version: number; issuedAt: string; total: number }[]; events: { action: string; version: number; note: string; at: string }[] };

export type DocSettings = {
  intro?: string; phone?: string; email?: string; address?: string; validityDays?: number;
  terms?: string; cancellation?: string; inclusions?: string; exclusions?: string; paymentSteps?: PaymentStep[];
  taxMode?: string; taxPct?: number; taxLabel?: string; representative?: string; representativeRole?: string;
};
export type Identity = { legalName?: string; pan?: string; vat?: string };
export type VendorDocSettings = { settings: DocSettings; identity: Identity; pending: Identity | null };
export type PlatformSettings = Record<"brandName" | "tagline" | "motto" | "legalName" | "phone" | "phone2" | "email" | "website" | "address" | "pan" | "vat" | "footerNote" | "disclaimer", string>;
export type PlatformAdmin = { settings: Partial<PlatformSettings>; missing: string[]; history: { id: number; at: string; by: string | null }[]; pending: { userId: number; business: string; current: Identity; wanted: Identity }[] };
export type Verification = { reference: string; vendor: string; issuedAt: string; version: number; validUntil: string; status: QuoteStatus; type: string };

export const quoteApi = {
  vendorList: () => api<{ quotes: VendorQuote[] }>("/api/vendor/quotes").then((r) => r.quotes),
  clientList: () => api<{ quotes: VendorQuote[] }>("/api/client/quotes").then((r) => r.quotes),
  detail: (id: number) => api<QuoteDetail>(`/api/quotes/${id}`),
  create: (enquiryId: number, data: QuoteData) => api<{ quote: VendorQuote }>(`/api/vendor/enquiries/${enquiryId}/quotations`, { body: { data } }).then((r) => r.quote),
  save: (id: number, data: QuoteData) => api<{ quote: VendorQuote }>(`/api/vendor/quotes/${id}`, { method: "PUT", body: { data } }).then((r) => r.quote),
  issue: (id: number) => api<{ quote: VendorQuote; visibleToClient: boolean }>(`/api/vendor/quotes/${id}/issue`, { body: {} }),
  duplicate: (id: number, enquiryId?: number) => api<{ quote: VendorQuote }>(`/api/vendor/quotes/${id}/duplicate`, { body: { enquiryId } }).then((r) => r.quote),
  withdraw: (id: number) => api(`/api/vendor/quotes/${id}`, { method: "DELETE" }),
  discardDraft: (id: number) => api(`/api/vendor/quotes/${id}/draft`, { method: "DELETE" }),
  renewLink: (id: number) => api(`/api/vendor/quotes/${id}/link`, { body: {} }),
  viewed: (id: number) => api(`/api/client/quotes/${id}/view`, { body: {} }),
  respond: (id: number, body: { action: "accept" | "decline" | "changes"; version: number; note?: string; confirm?: boolean }) => api<{ quote: VendorQuote }>(`/api/client/quotes/${id}/respond`, { body }),

  previewDraft: (enquiryId: number, data: QuoteData, lang: Locale) => api<{ html: string }>("/api/vendor/quotation-preview", { body: { enquiryId, data, lang } }).then((r) => r.html),
  html: (id: number, lang: Locale, version?: number) => api<{ html: string }>(`/api/quotes/${id}/html?lang=${lang}${version === undefined ? "" : `&version=${version}`}`).then((r) => r.html),
  pdfPath: (id: number, lang: Locale, version?: number) => `/api/quotes/${id}/pdf?lang=${lang}${version === undefined ? "" : `&version=${version}`}`,
  verify: (token: string) => api<Verification>(`/api/quotation-verification/${encodeURIComponent(token)}`),

  vendorSettings: () => api<VendorDocSettings>("/api/vendor/document-settings"),
  saveVendorSettings: (body: DocSettings & Identity) => api<VendorDocSettings>("/api/vendor/document-settings", { method: "PUT", body }),
  platform: () => api<PlatformAdmin>("/api/admin/document-settings"),
  savePlatform: (body: Partial<PlatformSettings>) => api<{ settings: PlatformSettings; missing: string[] }>("/api/admin/document-settings", { method: "PUT", body }),
  reviewIdentity: (userId: number, approve: boolean) => api(`/api/admin/document-identity/${userId}`, { body: { approve } }),
};

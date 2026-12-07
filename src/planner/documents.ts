/** Rules for the files kept with a wedding. The server enforces them; the upload form reads them to say so first. */
import type { Kind } from "./types.ts";

export const DOCUMENT_CATEGORIES = ["quotation", "receipt", "contract", "other"] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];
/** these carry amounts, so only family with finance access sees them */
export const MONEY_DOCUMENTS: string[] = ["quotation", "receipt", "contract"];
/** the records a file can be attached to */
export const ATTACHABLE: Kind[] = ["expense", "payment", "quotation", "booking", "task", "event"];
export const DOCUMENT_LIMITS = { fileBytes: 5 * 1024 * 1024, totalBytes: 50 * 1024 * 1024, count: 30 };
export const DOCUMENT_ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";

export type WeddingDocument = { id: string; itemId: string; category: DocumentCategory; filename: string; mime: string; size: number; createdAt: string; canDelete: boolean };

const starts = (bytes: Uint8Array, signature: number[], at = 0) => signature.every((b, i) => bytes[at + i] === b);

/** the type the first bytes show, or "" for anything else */
export function sniffType(bytes: Uint8Array): "" | "application/pdf" | "image/jpeg" | "image/png" | "image/webp" {
  if (starts(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf";
  if (starts(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (starts(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (starts(bytes, [0x52, 0x49, 0x46, 0x46]) && starts(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return "";
}

const EXTENSION: Record<string, string[]> = { "application/pdf": ["pdf"], "image/jpeg": ["jpg", "jpeg"], "image/png": ["png"], "image/webp": ["webp"] };

/** a file name with no path or control characters, ending in an extension that matches what the file is */
export function safeName(name: unknown, mime: string): string {
  const base = String(name ?? "")
    .split(/[/\\]/)
    .pop()!
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f<>:"|?*\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/^\.+/, "")
    .trim()
    .slice(-100);
  const ok = EXTENSION[mime] ?? ["bin"];
  const stem = base || "file";
  return ok.some((e) => stem.toLowerCase().endsWith(`.${e}`)) ? stem : `${stem}.${ok[0]}`;
}

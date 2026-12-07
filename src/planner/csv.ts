/** CSV out (Excel and Google Sheets open it) and CSV in (guest and business imports). */

/** one cell: quoted, and a value a spreadsheet would run as a formula is kept as text */
function cell(v: unknown): string {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s) && !/^\+?[\d\s-]{7,}$/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export const toCsv = (rows: unknown[][]) => rows.map((r) => r.map(cell).join(",")).join("\r\n");

export function parseCsv(input: string): string[][] {
  // spreadsheets often start a CSV with a byte-order mark
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          value += '"';
          i++;
        } else quoted = false;
      } else value += c;
    } else if (c === '"' && value === "") quoted = true;
    else if (c === "," || c === "\t") {
      row.push(value);
      value = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(value);
      rows.push(row);
      row = [];
      value = "";
    } else value += c;
  }
  if (value !== "" || row.length) {
    row.push(value);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim() !== ""));
}

/** rows as records keyed by the header row; header names are matched without case, spaces or punctuation */
export function records(input: string, columns: Record<string, string[]>): { rows: Record<string, string>[]; unknown: string[] } {
  const [header, ...body] = parseCsv(input);
  if (!header) return { rows: [], unknown: [] };
  const key = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const map = header.map((h) => Object.entries(columns).find(([field, names]) => [field, ...names].some((n) => key(n) === key(h)))?.[0]);
  return {
    unknown: header.filter((_, i) => !map[i]),
    rows: body.map((r) => Object.fromEntries(map.flatMap((field, i) => (field ? [[field, (r[i] ?? "").trim().replace(/^'(?=[=+\-@])/, "")]] : [])))),
  };
}

export const GUEST_COLUMNS: Record<string, string[]> = {
  name: ["guest", "guest name", "full name", "नाम"],
  phone: ["mobile", "phone number", "contact", "फोन"],
  email: ["email address"],
  group: ["family", "family group", "परिवार"],
  side: ["bride or groom", "पक्ष"],
  party: ["number invited", "invited", "people", "count", "संख्या"],
  meal: ["meal preference", "diet"],
  notes: ["note", "remarks"],
};

export const BUSINESS_COLUMNS: Record<string, string[]> = {
  name: ["business name"], category: [], province: [], district: [], city: [], address: [], capacity: [], phone: [], email: [], website: [],
  priceMin: ["price min"], priceMax: ["price max"], unit: [], sourceUrl: ["source url"], status: ["verification status"],
};

/** the same guest: same phone number, or (with no phone) the same name and family group */
export function guestKey(g: { name: string; phone?: string; group?: string }): string {
  const phone = (g.phone ?? "").replace(/\D/g, "").replace(/^977(?=\d{10}$)/, "");
  return phone.length >= 7 ? `p:${phone}` : `n:${g.name.trim().toLowerCase().replace(/\s+/g, " ")}|${(g.group ?? "").trim().toLowerCase()}`;
}

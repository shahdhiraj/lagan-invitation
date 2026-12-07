/**
 * Money written out for documents, from integer paisa. Deterministic: no model and no floating point.
 * Nepali grouping: 5,20,000 is five lakh twenty thousand.
 */

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

const belowHundred = (n: number) => (n < 20 ? ONES[n] : [TENS[Math.floor(n / 10)], ONES[n % 10]].filter(Boolean).join(" "));

function whole(n: number): string {
  if (n < 100) return belowHundred(n);
  const units: [number, string][] = [[10_000_000, "Crore"], [100_000, "Lakh"], [1000, "Thousand"], [100, "Hundred"]];
  const [size, name] = units.find(([s]) => n >= s)!;
  return [whole(Math.floor(n / size)), name, whole(n % size)].filter(Boolean).join(" ");
}

/** "Nepalese Rupees Five Lakh Twenty Thousand Only" */
export function rupeesInWords(paisa: number): string {
  if (!Number.isSafeInteger(paisa) || paisa < 0) throw new RangeError("amount must be a whole, non-negative number of paisa");
  const rupees = Math.floor(paisa / 100);
  const rest = paisa % 100;
  return `Nepalese Rupees ${rupees ? whole(rupees) : "Zero"}${rest ? ` and ${belowHundred(rest)} Paisa` : ""} Only`;
}

/** "5,20,000.00" */
export function groupedRupees(paisa: number): string {
  const sign = paisa < 0 ? "-" : "";
  const abs = Math.abs(Math.trunc(paisa));
  const digits = String(Math.floor(abs / 100));
  const head = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${sign}${head ? `${head},` : ""}${digits.slice(-3)}.${String(abs % 100).padStart(2, "0")}`;
}

/** "Rs. 5,20,000.00" */
export const rupees = (paisa: number) => `Rs. ${groupedRupees(paisa)}`;

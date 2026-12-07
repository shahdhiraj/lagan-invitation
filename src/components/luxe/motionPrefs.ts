/** Network Information API, where the browser has it (Chromium on Android does; Safari does not). */
type Connection = { saveData?: boolean; effectiveType?: string };

/**
 * Lite mode: the visitor asked to save data, or the connection is slow. The 3D door becomes a 2D slide-apart and the
 * particles are dropped; everything else stays.
 */
export function isLiteMode(): boolean {
  if (typeof navigator === "undefined") return false;
  const c = (navigator as Navigator & { connection?: Connection }).connection;
  if (!c) return false;
  return Boolean(c.saveData) || /(^|-)(2g|3g)$/.test(c.effectiveType ?? "");
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

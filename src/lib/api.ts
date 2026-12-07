/** A thin fetch wrapper for the Lagan API (same origin: Vite proxies /api in development, the server serves both in production). */
export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
  /** the server could not be reached at all */
  get offline() {
    return this.status === 0;
  }
}

export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: init.method ?? (init.body !== undefined ? "POST" : "GET"),
      headers: init.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      credentials: "same-origin",
    });
  } catch {
    throw new ApiError(0, "offline", "The Lagan server could not be reached.");
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // not JSON: the dev server answering for a missing API (the site's index page) means the API is not running
    if (res.ok || res.status === 404 || res.status === 502 || res.status === 500) throw new ApiError(0, "offline", "The Lagan server could not be reached.");
  }
  if (!res.ok) {
    const e = (data ?? {}) as { error?: string; message?: string };
    // the dev proxy answers 500 with an empty body when nothing listens on the API port
    if (!e.error && (res.status === 500 || res.status === 502 || res.status === 503 || res.status === 504)) throw new ApiError(0, "offline", "The Lagan server could not be reached.");
    throw new ApiError(res.status, e.error ?? "error", e.message ?? "Something went wrong.");
  }
  return data as T;
}

/** is the API there? (cached for a minute) */
let health: { at: number; value: { demo: boolean; adminSignup: boolean } | null } | null = null;
export async function apiHealth(force = false): Promise<{ demo: boolean; adminSignup: boolean } | null> {
  if (!force && health && Date.now() - health.at < 60_000) return health.value;
  try {
    const h = await api<{ demo: boolean; adminSignup: boolean }>("/api/health");
    health = { at: Date.now(), value: h };
  } catch {
    health = { at: Date.now(), value: null };
  }
  return health.value;
}

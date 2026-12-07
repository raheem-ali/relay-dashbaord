import { ApiError } from "./errors";
export { ApiError };

/** The Laravel API origin. Set NEXT_PUBLIC_API_URL in .env.local. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");
let token: string | null = null;
export const setToken = (t: string | null) => { token = t; };

/** Every call to the Laravel API goes through here. Errors come back as ApiError with the API's message. */
export async function api<T>(path: string, opts: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method: opts.method ?? "GET",
      headers: { Accept: "application/json", ...(opts.form ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
    });
  } catch {
    throw new ApiError(0, `Cannot reach the Relay API at ${API_URL}. Is it running?`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error || "Something went wrong");
  return data as T;
}

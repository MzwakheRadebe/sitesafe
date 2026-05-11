/**
 * Thin fetch wrapper. Uses the BFF route in Next.js for cookie-bound auth in
 * production; for local dev hits the Django API directly with a JWT in
 * localStorage. Centralised here so swap is one change.
 */
const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

function token() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("ss_access");
}

export async function api<T = unknown>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(init.headers ?? {}),
  };
  const t = token();
  if (t) (headers as Record<string, string>).Authorization = `Bearer ${t}`;

  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  if (res.status === 401 && typeof window !== "undefined") {
    localStorage.removeItem("ss_access");
    localStorage.removeItem("ss_refresh");
    window.location.href = "/login";
    throw new ApiError("Session expired", 401, {});
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(body?.error?.message ?? res.statusText, res.status, body);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public body: any) {
    super(message);
  }
}

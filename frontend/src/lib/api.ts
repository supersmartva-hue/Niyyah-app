import { DEV_AUTH_BYPASS, auth } from "@/lib/firebase";

// Use Vite's /api proxy in development so localhost and 127.0.0.1 behave the same.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

async function buildHeaders(): Promise<HeadersInit> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };

  if (DEV_AUTH_BYPASS) {
    headers["x-dev-uid"] = "dev-user";
    headers["x-dev-email"] = "dev@example.com";
    return headers;
  }

  await auth.authStateReady();
  const token = await auth.currentUser?.getIdToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = await buildHeaders();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { ...headers, ...options.headers },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "DELETE", body: body ? JSON.stringify(body) : undefined }),
};

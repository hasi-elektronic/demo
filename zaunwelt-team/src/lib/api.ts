// Schmaler fetch-Wrapper für die /api-Endpunkte des Workers.
const TOKEN_KEY = "zw_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T = any>(
  path: string,
  opts: { method?: string; body?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers["authorization"] = `Bearer ${token}`;
  if (opts.body !== undefined) headers["content-type"] = "application/json";

  const res = await fetch(`/api${path}`, {
    method: opts.method || "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new ApiError(data?.error || `Fehler ${res.status}`, res.status);
  }
  return data as T;
}

// ---- Typen ----
export type User = { id: string; name: string; color: string };

export type EventItem = {
  id: string;
  title: string;
  description: string;
  start_ts: number;
  end_ts: number;
  all_day: number;
  color: string;
  created_by_name: string | null;
};

export type Note = {
  id: string;
  title: string;
  body: string;
  color: string;
  pinned: number;
  updated_at: number;
  updated_by_name: string | null;
};

export type Task = {
  id: string;
  title: string;
  description: string;
  status: "open" | "done";
  priority: "low" | "normal" | "high";
  due_ts: number | null;
  assigned_to: string | null;
  assigned_name: string | null;
  assigned_color: string | null;
  created_name: string | null;
  created_at: number;
  done_at: number | null;
};

export type Message = {
  id: string;
  body: string;
  created_at: number;
  user_id: string;
  user_name: string;
  user_color: string;
};

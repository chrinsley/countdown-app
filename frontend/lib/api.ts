import type { Countdown, CountdownInput } from "./types";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"
).replace(/\/api\/?$/, "");

const BASE = `${API_URL}/api`;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

// DRF returns errors as { field: ["message"] } or { detail: "message" }.
function messageFrom(body: unknown, fallback: string): string {
  if (body && typeof body === "object") {
    const values = Object.values(body as Record<string, unknown>).flat();
    const first = values.find((v) => typeof v === "string");
    if (typeof first === "string") return first;
  }
  return fallback;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Can't reach the server. Check that the API is running.", 0);
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(messageFrom(body, `Request failed (${res.status}).`), res.status);
  }
  return body as T;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const api = {
  list: () => request<Countdown[]>("/countdowns/"),
  get: (id: string) => request<Countdown>(`/countdowns/${id}/`),
  create: (input: CountdownInput) =>
    request<Countdown>("/countdowns/", { method: "POST", body: JSON.stringify(input) }),
  remove: (id: string) => request<void>(`/countdowns/${id}/`, { method: "DELETE" }),
  complete: (id: string) =>
    request<Countdown>(`/countdowns/${id}/complete/`, { method: "POST" }),

  // The server clock is the authority, so if the browser is a hair early the
  // server answers 409. Retry for a few seconds.
  async completeWithRetry(id: string): Promise<Countdown | null> {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await api.complete(id);
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) {
          await sleep(1000);
          continue;
        }
        console.error(e);
        return null;
      }
    }
    return null;
  },
};

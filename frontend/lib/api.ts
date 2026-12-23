import axios, { AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { tokens } from "./tokens";
import type { Countdown, CountdownInput } from "./types";

declare module "axios" {
  interface AxiosRequestConfig {
    /** Auth endpoints: don't attach the token and don't try to refresh on 401. */
    skipRefresh?: boolean;
    _retry?: boolean;
  }
}

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

export interface User {
  id: number;
  username: string;
  email: string;
}
interface TokenPair {
  access: string;
  refresh: string;
}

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
    const messages = Object.values(body as Record<string, unknown>)
      .flat()
      .filter((v): v is string => typeof v === "string");
    if (messages.length) return messages.join(" ");
  }
  return fallback;
}

function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e;
  if (axios.isAxiosError(e)) {
    if (!e.response) return new ApiError("Can't reach the server. Check that the API is running.", 0);
    return new ApiError(
      messageFrom(e.response.data, `Request failed (${e.response.status}).`),
      e.response.status,
    );
  }
  return new ApiError(e instanceof Error ? e.message : "Something went wrong.", 0);
}

// ---------------------------------------------------------------------------
// axios instance: attaches the access token and silently refreshes it.
// ---------------------------------------------------------------------------
export const http = axios.create({
  baseURL: BASE,
  headers: { "Content-Type": "application/json" },
});

// The AuthContext registers a callback so the UI logs out when the session dies.
let onSessionExpired: (() => void) | null = null;
export function setSessionExpiredHandler(fn: (() => void) | null) {
  onSessionExpired = fn;
}

http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const access = tokens.getAccess();
  if (access && !config.skipRefresh && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${access}`;
  }
  return config;
});

// One refresh at a time: with rotating refresh tokens, two parallel refreshes
// would make the second one fail.
let refreshing: Promise<string | null> | null = null;

async function refreshAccess(): Promise<string | null> {
  const refresh = tokens.getRefresh();
  if (!refresh) return null;
  try {
    const { data } = await axios.post<Partial<TokenPair> & { access: string }>(
      `${BASE}/auth/refresh/`,
      { refresh },
    );
    tokens.set(data.access, data.refresh ?? refresh);
    return data.access;
  } catch {
    tokens.clear();
    return null;
  }
}

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config as InternalAxiosRequestConfig | undefined;
    if (error.response?.status === 401 && original && !original._retry && !original.skipRefresh) {
      original._retry = true;
      refreshing ??= refreshAccess().finally(() => {
        refreshing = null;
      });
      const access = await refreshing;
      if (access) {
        original.headers.Authorization = `Bearer ${access}`;
        return http(original);
      }
      // Session is over. Public endpoints (viewing a shared countdown) still
      // work without a token, so retry once as an anonymous visitor.
      onSessionExpired?.();
      original.headers.delete("Authorization");
      return http(original);
    }
    return Promise.reject(error);
  },
);

async function call<T>(request: Promise<AxiosResponse<T>>): Promise<T> {
  try {
    return (await request).data;
  } catch (e) {
    throw toApiError(e);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const api = {
  // --- countdowns ---
  list: () => call(http.get<Countdown[]>("/countdowns/")),
  get: (id: string) => call(http.get<Countdown>(`/countdowns/${id}/`)),
  create: (input: CountdownInput) => call(http.post<Countdown>("/countdowns/", input)),
  remove: (id: string) => call(http.delete<void>(`/countdowns/${id}/`)),
  complete: (id: string) => call(http.post<Countdown>(`/countdowns/${id}/complete/`)),
  subscribeToPush: (subscription: PushSubscriptionJSON) =>
    call(http.post<void>("/push/subscribe/", subscription)),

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

  // --- auth ---
  async login(username: string, password: string): Promise<void> {
    const data = await call(
      http.post<TokenPair>("/auth/login/", { username, password }, { skipRefresh: true }),
    );
    tokens.set(data.access, data.refresh);
  },
  register: (username: string, email: string, password: string) =>
    call(http.post<User>("/auth/register/", { username, email, password }, { skipRefresh: true })),
  me: () => call(http.get<User>("/auth/me/")),

  async logout(): Promise<void> {
    const refresh = tokens.getRefresh();
    tokens.clear(); // log out locally first, even if the network call fails
    if (!refresh) return;
    try {
      await call(http.post("/auth/logout/", { refresh }, { skipRefresh: true }));
    } catch {
      /* the token will expire by itself */
    }
  },
};

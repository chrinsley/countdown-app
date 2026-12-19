import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";
import type { AuthUser, Countdown, CountdownInput } from "./types";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"
).replace(/\/api\/?$/, "");

const BASE = `${API_URL}/api`;
const client = axios.create({
  baseURL: BASE,
  withCredentials: true,
  headers: { Accept: "application/json" },
});
const refreshClient = axios.create({ baseURL: BASE, withCredentials: true });

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface AuthResponse {
  access: string;
  user: AuthUser;
}

let accessToken: string | null = null;
let refreshRequest: Promise<AuthResponse> | null = null;

function messageFrom(body: unknown, fallback: string): string {
  if (typeof body === "string") return body;
  if (Array.isArray(body)) {
    for (const value of body) {
      const message = messageFrom(value, "");
      if (message) return message;
    }
  } else if (body && typeof body === "object") {
    const values = Object.values(body as Record<string, unknown>);
    for (const value of values) {
      const message = messageFrom(value, "");
      if (message) return message;
    }
  }
  return fallback;
}

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!axios.isAxiosError(error)) {
    return new ApiError("Something went wrong.", 0);
  }
  if (!error.response) {
    return new ApiError(
      "Can't reach the server. Check that the API is running.",
      0,
    );
  }
  return new ApiError(
    messageFrom(error.response.data, `Request failed (${error.response.status}).`),
    error.response.status,
  );
}

function clearAccessToken() {
  accessToken = null;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth:expired"));
  }
}

function refreshSession(): Promise<AuthResponse> {
  if (!refreshRequest) {
    refreshRequest = refreshClient
      .post<AuthResponse>("/auth/refresh/")
      .then(({ data }) => {
        accessToken = data.access;
        return data;
      })
      .finally(() => {
        refreshRequest = null;
      });
  }
  return refreshRequest;
}

client.interceptors.request.use((config) => {
  if (accessToken) config.headers.set("Authorization", `Bearer ${accessToken}`);
  return config;
});

client.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;
    const isAuthRequest = original?.url?.startsWith("/auth/");

    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !isAuthRequest
    ) {
      original._retry = true;
      try {
        const session = await refreshSession();
        original.headers.set("Authorization", `Bearer ${session.access}`);
        return client(original);
      } catch {
        clearAccessToken();
      }
    }
    return Promise.reject(toApiError(error));
  },
);

async function authenticate(path: "/auth/signin/" | "/auth/signup/", email: string, password: string) {
  try {
    const { data } = await client.post<AuthResponse>(path, { email, password });
    accessToken = data.access;
    return data.user;
  } catch (error) {
    throw toApiError(error);
  }
}

export const auth = {
  signIn: (email: string, password: string) =>
    authenticate("/auth/signin/", email, password),
  signUp: (email: string, password: string) =>
    authenticate("/auth/signup/", email, password),
  async refresh() {
    try {
      return await refreshSession();
    } catch (error) {
      throw toApiError(error);
    }
  },
  async signOut() {
    try {
      await refreshClient.post("/auth/logout/");
    } catch (error) {
      throw toApiError(error);
    } finally {
      accessToken = null;
    }
  },
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const api = {
  async list() {
    return (await client.get<Countdown[]>("/countdowns/")).data;
  },
  async get(id: string) {
    return (await client.get<Countdown>(`/countdowns/${id}/`)).data;
  },
  async create(input: CountdownInput) {
    return (await client.post<Countdown>("/countdowns/", input)).data;
  },
  async remove(id: string) {
    await client.delete(`/countdowns/${id}/`);
  },
  async complete(id: string) {
    return (await client.post<Countdown>(`/countdowns/${id}/complete/`)).data;
  },

  async completeWithRetry(id: string): Promise<Countdown | null> {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await api.complete(id);
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          await sleep(1000);
          continue;
        }
        console.error(error);
        return null;
      }
    }
    return null;
  },
};

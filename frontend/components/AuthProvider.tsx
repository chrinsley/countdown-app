"use client";

import {
  createContext,
  FormEvent,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ApiError, auth } from "@/lib/api";
import type { AuthUser } from "@/lib/types";

interface AuthContextValue {
  user: AuthUser | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const expire = () => setUser(null);
    window.addEventListener("auth:expired", expire);
    auth
      .refresh()
      .then(({ user: currentUser }) => {
        if (active) setUser(currentUser);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      window.removeEventListener("auth:expired", expire);
    };
  }, []);

  async function signIn(email: string, password: string) {
    setUser(await auth.signIn(email, password));
  }

  async function signUp(email: string, password: string) {
    setUser(await auth.signUp(email, password));
  }

  async function signOut() {
    try {
      await auth.signOut();
    } finally {
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, signIn, signUp, signOut }}>
      <AuthGate loading={loading}>{children}</AuthGate>
    </AuthContext.Provider>
  );
}

function AuthGate({ loading, children }: { loading: boolean; children: ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const isAuthPage = pathname.startsWith("/auth/");

  if (loading) {
    return <main className="auth-page"><p className="muted">Checking your session…</p></main>;
  }
  if (user || isAuthPage) return children;
  return <AuthForm mode="signin" />;
}

export function AuthForm({ mode: initialMode }: { mode: "signin" | "signup" }) {
  const { signIn, signUp } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "signin") await signIn(email, password);
      else await signUp(email, password);
      router.replace("/");
    } catch (reason) {
      setError(
        reason instanceof ApiError || reason instanceof Error
          ? reason.message
          : "Something went wrong.",
      );
    } finally {
      setBusy(false);
    }
  }

  const signingUp = mode === "signup";

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={onSubmit}>
        <p className="auth-card__eyebrow">COUNTDOWN</p>
        <h1>{signingUp ? "Create your account" : "Welcome back"}</h1>
        <p className="muted">
          {signingUp
            ? "Sign up to create and manage your countdowns."
            : "Sign in to see your countdowns."}
        </p>

        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            autoComplete={signingUp ? "new-password" : "current-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={signingUp ? 8 : undefined}
            required
          />
        </label>

        {error && <p className="form__error" role="alert">{error}</p>}

        <button type="submit" disabled={busy}>
          {busy ? "Please wait…" : signingUp ? "Create account" : "Sign in"}
        </button>

        <p className="auth-card__switch">
          {signingUp ? "Already have an account?" : "New here?"}{" "}
          <Link href={signingUp ? "/auth/signin" : "/auth/signup"}>
            {signingUp ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </form>
    </main>
  );
}

export function AuthControls() {
  const { user, signOut } = useAuth();
  const [error, setError] = useState<string | null>(null);

  async function onSignOut() {
    setError(null);
    try {
      await signOut();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign out.");
    }
  }

  return (
    <div className="auth-controls">
      <span>{user?.email}</span>
      <button type="button" onClick={onSignOut}>Sign out</button>
      {error && <span className="form__error" role="alert">{error}</span>}
    </div>
  );
}
